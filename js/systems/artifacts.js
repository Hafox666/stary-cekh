/* artifacts.js (systems) — артефакты 0.0.19: дроп, комплекты, продажа, Безымянный покупатель.
   Источники находок: снятие хоррора/опасности — 2%, ночью ×2 (вызывается из clearHaz/clearHorror;
   В ТОМ ЧИСЛЕ при «Аварийной бригады» и сбросе смены — осознанное решение 0.0.19, см. журнал [18]).
   Подвальные (gudok) падают только на стадии «Бездна». Один цеховой — гарантированно за серию квоты ×3
   (выдача в settle, флаг art_quota3, сброс флага — в startNewShift). Дубли не падают.
   Коллекция S.art и тайный счёт S.sold переживают смену (keep в commitShift). */

const ART_DROP = 0.02, BUYER_STAY_MS = 60000; // шанс дропа; сколько покупатель стоит в каптёрке
const hasArt = id => !!(S.art && S.art[id]);
const setComplete = setId => ARTIFACTS.filter(a => a.set === setId).every(a => hasArt(a.id));
/* Бонусы комплектов — быстрые множители ВНЕ кэша base() (как nightMult 0.0.18): меняются при продаже,
   поэтому читаются свежими при каждом вызове. С 0.0.39 — дата-дривен по ART_SETS: произведения по
   только ЗАВЕРШЁННЫМ комплектам (старые сеты дают те же 1,1 / 0,8 / 1; два growth-сета → ×0,8·0,9). */
const artifactMult = () => { let m = 1; for (const id of Object.keys(ART_SETS)) { const s = ART_SETS[id]; if (s.mult && setComplete(id)) m *= s.mult; } return m; };
const nightGrowthMult = () => { let m = 1; for (const id of Object.keys(ART_SETS)) { const s = ART_SETS[id]; if (s.growth && setComplete(id)) m *= s.growth; } return m; };
function grantArt(id) { // находка в коллекцию; false, если такой уже есть
  const a = ARTIFACTS.find(x => x.id === id);
  if (!a || hasArt(id)) return false;
  (S.art = S.art || {})[id] = true;
  dlog("SYS", "артефакт: " + a.name);
  note("Найден артефакт: " + a.name + (setComplete(a.set) ? " — комплект «" + ART_SETS[a.set].name + "» собран: " + ART_SETS[a.set].desc : ""));
  save(); drawArtshelf();
  return true;
}
function maybeDropArtifact(source) { // source: "цех" | "подвал"; ночью шанс ×2
  if (S.over) return false;
  if (source === "подвал" && !darkStage().stuk) return false; // подвальные — только на «Бездне»
  const pool = ARTIFACTS.filter(a => !hasArt(a.id) && (a.drop || (a.set === "gudok" ? "подвал" : "цех")) === source);
  if (!pool.length || Math.random() >= ART_DROP * (isNight() ? 2 : 1)) return false;
  return grantArt(pool[Math.floor(Math.random() * pool.length)].id);
}
/* БЕЗЫМЯННЫЙ ПОКУПАТЕЛЬ: визит в каптёрку раз в ~7 мин (случайно 5–10), стоит 60 с, уходит молча.
   Портрет — силуэт «???» из PERSONAS (faces.js). Молчит: единственные слова — записка BUYER_NOTE.
   «Продать» доступно всегда в визит — и во время хорроров, и во время диалогов (осознанно).
   Тайный счёт проданных — S.sold: нигде не показывается; один намёк — в talk_zhen_4. */
const buyerHere = (now) => { now = now === undefined ? Date.now() : now; return !!(S.buyerAt && now >= S.buyerAt && now <= S.buyerAt + BUYER_STAY_MS); };
function sellArtifact(id) {
  const a = ARTIFACTS.find(x => x.id === id);
  if (!a || !hasArt(id) || !buyerHere()) return;
  delete S.art[id];
  S.sold = (S.sold || 0) + 1;
  S.rub = (S.rub || 0) + a.price;
  dlog("BUY", "артефакт продан: " + a.name + " (+" + a.price + " ₽)");
  note("Продано: " + a.name + " — +" + a.price + " ₽", "#a16207");
  save(); drawArtshelf(); render();
}
const shelfEl = document.getElementById("artshelf");
let shelfHash = "";
function drawArtshelf() { // полка находок в каптёрке; карточки — по образцу .kcard (css/main.css, 0.0.17)
  if (!shelfEl) return;
  const owned = ARTIFACTS.filter(a => hasArt(a.id));
  const buyer = buyerHere();
  const hash = owned.map(a => a.id).join(",") + "|" + buyer;
  if (hash === shelfHash) return;
  shelfHash = hash;
  shelfEl.innerHTML = "";
  if (buyer) { // карточка покупателя: силуэт «???», записка вместо голоса
    const p = PERSONAS["???"];
    const card = el("div", "kcard");
    card.style.borderColor = p.accent;
    const face = el("span", "kface"); face.innerHTML = FACES[p.face];
    const info = el("div", "kinfo");
    const b = el("b", "", "???"); b.style.color = p.accent;
    info.append(b, el("i", "", BUYER_NOTE));
    card.append(face, info);
    shelfEl.appendChild(card);
  }
  for (const a of owned) {
    const card = el("div", "kcard");
    const info = el("div", "kinfo");
    info.append(el("b", "", a.name), el("i", "", a.desc));
    const btn = el("button", "kbtn", "продать — " + a.price + " ₽");
    btn.disabled = !buyer;
    if (!buyer) btn.title = "Безымянный покупатель приходит в каптёрку раз в несколько минут";
    btn.onclick = () => sellArtifact(a.id);
    card.append(info, btn);
    shelfEl.appendChild(card);
  }
}
every(1000, () => { // визиты покупателя + пересборка полки
  if (S.over) return;
  const now = Date.now();
  if (!S.buyerAt) { S.buyerAt = now + rnd([120, 300]) * 1000; save(); return; } // первый визит раньше
  if (now > S.buyerAt + BUYER_STAY_MS) {
    if (buyerHere()) dlog("SYS", "безымянный покупатель ушёл");
    S.buyerAt = now + rnd([300, 600]) * 1000; // следующий визит: через 5–10 мин
    save();
  }
  drawArtshelf();
});
