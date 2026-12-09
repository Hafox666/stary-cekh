/* bonuses.js — бонусы: BONUSES, баффы, иммунитет, спрайт HAT_SVG (нужен shop.js раньше) */

/* БОНУСЫ: события-награды, противоположные опасностям. Добавить новый: запись в BONUSES + функция в BONUS_RUN с тем же ключом.
   Награда масштабируется от текущего дохода (bonusUnit ≈ 3 секунды добычи). Бонусы не пересекаются с опасностями. */
const BONUSES = {
  rain:   {title:"Шестерёночный дождь!", msg:"Лови шестерёнки!", color:"#0e7490"},
  golden: {title:"Золотая смена!", msg:"Нажми на золотую шестерню!", color:"#a16207"},
  case:   {title:"Премия!", msg:"Лови портфель, пока он не улетел!", color:"#166534"},
  crew:   {title:"Ремонтная бригада!", msg:"Нажми на каску!", color:"#1d4ed8"}
};
const GOLD_MULT = 3, GOLD_MS = 20000, CREW_MS = 120000;
let bn = null, nextBonusAt = performance.now() + rnd(EVT.first), buff = {until: 0, mult: 1}, immuneUntil = 0;
const bnGame = document.getElementById("bngame"), bnBar = document.getElementById("bnbar"), buffEl = document.getElementById("buff");
function buffMult() { return performance.now() < buff.until ? buff.mult : 1; }
function bonusUnit() { return Math.max(15, Math.ceil((perSec() + perClick() * 2) * 3)); }
function award(n) { S.gems = Math.min(MAXN, S.gems + n); S.total = Math.min(MAXN, S.total + n); }
const fmtT = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const mkB = (cls, css, html) => { const e = document.createElement("div"); e.className = cls; Object.assign(e.style, css); e.innerHTML = html || ""; bnGame.appendChild(e); return e; };
const gearSvg = c => '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><g fill="' + c + '" stroke="#00000055" stroke-width="2">' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<rect x="42" y="6" width="16" height="22" rx="3" transform="rotate(' + i * 45 + ' 50 50)"/>').join("") + '<circle cx="50" cy="50" r="31"/></g><circle cx="50" cy="50" r="12" fill="#00000066"/></svg>';
const CASE_SVG = '<svg viewBox="0 0 100 80" width="100%" height="100%" aria-hidden="true"><rect x="8" y="22" width="84" height="52" rx="8" fill="#7a4a1e" stroke="#4a2a0e" stroke-width="4"/><path d="M34 22V12a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v10" fill="none" stroke="#4a2a0e" stroke-width="5"/><path d="M8 42H92" stroke="#4a2a0e" stroke-width="3"/><rect x="42" y="36" width="16" height="14" rx="2" fill="#f2c230"/></svg>';
const HAT_SVG = '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><path d="M14 66a36 36 0 0 1 72 0z" fill="#f2c230" stroke="#8a6a00" stroke-width="4"/><rect x="8" y="64" width="84" height="12" rx="6" fill="#e0a800" stroke="#8a6a00" stroke-width="4"/><rect x="44" y="20" width="12" height="30" fill="#e0a800"/><path d="M36 86h28" stroke="#1d4ed8" stroke-width="7" stroke-linecap="round"/></svg>';
const BONUS_RUN = {
  rain(b) { // дождь: 40 шестерёнок за 12 сек, золотые дают в 3 раза больше
    const unit = bonusUnit(); let spawned = 0, caught = 0, sum = 0;
    const finish = () => { showToast("Поймано шестерёнок: " + caught + " · +" + fmt(sum) + " деталей", 4000); clearBonus(); };
    const iv = every(300, () => {
      if (++spawned > 40) { stopEvery(iv); b.timers.push(setTimeout(finish, 4200)); return; }
      const gold = Math.random() < .2;
      const g = mkB("bgear", {left: 4 + Math.random() * 82 + "%", animationDuration: 2.4 + Math.random() * 1.4 + "s"}, gearSvg(gold ? "#ffd24a" : "#c7ced6"));
      g.addEventListener("animationend", () => g.remove());
      g.onpointerdown = e => { e.preventDefault(); // касание считается сразу, пока цель не уехала из-под пальца
        if (g.got) return;
        g.got = true; const v = gold ? unit * 3 : unit, r = g.getBoundingClientRect();
        award(v); caught++; sum += v; render();
        const p = mkB("bpop", {left: r.x + "px", top: r.y + "px"}, "+" + fmt(v));
        setTimeout(() => p.remove(), 800);
        g.classList.add("got"); setTimeout(() => g.remove(), 200);
      };
    });
    b.timers.push(iv);
  },
  golden(b) { // золотая смена: ×3 к добыче на 20 секунд; шестерня исчезает через 10 сек
    const o = mkB("borb", {left: 10 + Math.random() * 55 + "%", top: 24 + Math.random() * 36 + "%"}, gearSvg("#ffd24a"));
    o.onpointerdown = e => { e.preventDefault();
      buff = {mult: GOLD_MULT, until: performance.now() + GOLD_MS};
      showToast("Золотая смена: ×" + GOLD_MULT + " к добыче на " + GOLD_MS / 1000 + " сек", 3500);
      clearBonus();
    };
    b.timers.push(setTimeout(clearBonus, 10000));
  },
  case(b) { // премия: портфель пролетает через экран, внутри ≈ 90 секунд добычи
    const c = mkB("bcase", {top: 24 + Math.random() * 40 + "%", animationDuration: "4.2s"}, CASE_SVG);
    c.addEventListener("animationend", clearBonus);
    c.onpointerdown = e => { e.preventDefault();
      const prize = bonusUnit() * 30; award(prize);
      showToast("Премия: +" + fmt(prize) + " деталей", 3500);
      clearBonus();
    };
  },
  crew(b) { // бригада: снимает текущую опасность и даёт иммунитет на 2 минуты
    const o = mkB("borb", {left: 10 + Math.random() * 55 + "%", top: 24 + Math.random() * 36 + "%", filter: "drop-shadow(0 0 12px #60a5fa)"}, HAT_SVG);
    o.onpointerdown = e => { e.preventDefault();
      if (hz) clearHaz();
      if (hr) clearHorror();
      immuneUntil = performance.now() + CREW_MS;
      showToast("Бригада на смене: опасностей не будет " + CREW_MS / 60000 + " мин", 3500);
      clearBonus();
    };
    b.timers.push(setTimeout(clearBonus, 10000));
  }
};
/* Бонус «готов» показаться: опасности и хоррор в этот момент чаще уступают место, чтобы награды не «голодали» */
function bonusDue() { return !bn && S.total >= 300 && performance.now() >= nextBonusAt; }
function spawnBonus(type) {
  if (bn) return;
  const keys = Object.keys(BONUSES);
  type = type || keys[Math.floor(Math.random() * keys.length)];
  const B = BONUSES[type];
  bn = {type, timers: []};
  dlog("BON", "старт: " + type);
  bnBar.textContent = B.title + " " + B.msg; bnBar.style.background = B.color; bnBar.hidden = false;
  BONUS_RUN[type](bn);
  render();
}
function clearBonus() {
  if (!bn) return;
  dlog("BON", "конец: " + bn.type);
  bn.timers.forEach(t => { if (t && t.fn) stopEvery(t); else clearTimeout(t); }); // every-таймеры и обычные таймауты
  bn = null; bnGame.innerHTML = ""; bnBar.hidden = true;
  nextBonusAt = performance.now() + rnd(EVT.bonus); eventDone();
  render();
}
every(500, () => {
  if (!bn && !hz && !hr && !S.over && !DLG.active && S.total >= 300 && document.visibilityState === "visible" && performance.now() >= quietUntil && performance.now() >= nextBonusAt) spawnBonus();
  const now = performance.now(), parts = [];
  if (now < buff.until) parts.push("Золотая смена ×" + buff.mult + " · " + fmtT((buff.until - now) / 1000));
  if (now < immuneUntil) parts.push("Бригада на смене · " + fmtT((immuneUntil - now) / 1000));
  if (now < skillBoost.until) parts.push("Сменный приказ ×" + skillBoost.mult.toFixed(1) + " · " + fmtT((skillBoost.until - now) / 1000));
  if (S.basement) {
    if (now < pulseUntil) parts.push("Пульс сердца ×2 · " + fmtT((pulseUntil - now) / 1000));
    if (now < arhUntil) parts.push("Аритмия ×0,5 · " + fmtT((arhUntil - now) / 1000));
    parts.push("Тьма: " + Math.round(S.dark || 0) + "%");
  }
  buffEl.hidden = !parts.length; setText(buffEl, parts.join("  |  "));
});