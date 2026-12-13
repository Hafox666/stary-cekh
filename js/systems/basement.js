/* basement.js — подвал: условие открытия, пульс/аритмия сердца, тьма, кормление, очередь диалогов */

/* ПУЛЬС И АРИТМИЯ СЕРДЦА (подвал). Как и золотая смена — быстрые множители, в кэш не входят.
   pulseUntil: пока пульс — ×2 ко всей добыче; arhUntil: после пробуждения — ×0,5. Метки от performance.now(). */
let pulseUntil = 0, arhUntil = 0;
const pulseMult = () => performance.now() < pulseUntil ? 2 : 1;
const arhMult = () => performance.now() < arhUntil ? 0.5 : 1;
/* ПОДВАЛ И ХОРРОР. Хоррор начинается только после открытия подвала (S.basement). */
/* Открытие подвала: суммарно накопить BSM_AT деталей. Если захочешь другой триггер —
   меняй именно эту константу, логика остальная не изменится. */
const BSM_AT = 25000;
const basementCondition = () => S.total >= BSM_AT;
function openBasement() {
  dlog("SYS", "подвал открыт");
  S.basement = true; save();
  (S.flags = S.flags || {}).dlgQueue = "basement"; // Петрович потянет за рукав, как только появится свободная минута
  refreshRooms(); fade(); hrTog();
  showToast("Внизу что-то скрипнуло… Открылся подвал", 6000);
  nextHrAt = performance.now() + rnd(EVT.first);
}
function afterReset() { invalidateCache(); overEl.hidden = true; clearBonus(); buff.until = 0; immuneUntil = 0; clearHorror(); refreshRooms(); fade();
  skillBoost.until = 0; skillCd = {}; // навыки (0.0.13): активный эффект и кулдауны не переживают сброс
  hrTog(); qUpdate(); }
every(1000, () => {
  if (!S.basement && !S.over && basementCondition()) openBasement();
  if (!S.basement || S.hOff || S.over || DLG.active || hr || hz || bn || performance.now() < immuneUntil || performance.now() < quietUntil || document.visibilityState !== "visible" || performance.now() < nextHrAt || (bonusDue() && Math.random() < .6)) return;
  if (Math.random() < .45) { scare(); nextHrAt = performance.now() + horGap(); eventDone(); } else spawnHorror();
});
/* ═══ СЕРДЦЕ ЗАВОДА — содержимое подвала.
   Кормление (кнопка в комнате «Подвал») даёт пульс ×2 ко всей добыче на 60 секунд (продлевается повторной подачей),
   но поднимает Тьму на HEART_DARK %. Тьма живёт стадиями (DARK_STAGES: «Тихо» → «Бездна»): ускоряет хорроры
   (horGap), усиливает штраф «глаз», на стадии «Бездна» — редкий стук в трубах; на 100% — ПРОБУЖДЕНИЕ:
   −20% деталей и аритмия ×0,5 на 60 секунд (S.dark сбрасывается до HEART_DARK после пробуждения).
   Днём, когда сердце не кормят, Тьма медленно угасает (HEART_DECAY % раз в 10 секунд);
   ночью затухание не выполняется — вместо него Тьма растёт сама (см. NIGHT_* ниже). */
const HEART_DARK = 18, HEART_PULSE_MS = 60000, HEART_DECAY = 2;
/* СТАДИИ ТЬМЫ (0.0.18): именованные ступени S.dark. horMult — множитель паузы между хоррорами
   (меньше = чаще), eyesMult — усиление штрафа «глаз», stuk — редкий стук в трубах вне событий.
   Ступенчатые скачки на границах — осознанно, сглаживание не нужно. Стадия «Тихо» = поведение до 0.0.18. */
const DARK_STAGES = [
  {max: 20,  name: "Тихо",       horMult: 1,   eyesMult: 1},
  {max: 50,  name: "Неспокойно", horMult: 0.9, eyesMult: 1},
  {max: 80,  name: "Тревога",    horMult: 0.8, eyesMult: 1.25},
  {max: 100, name: "Бездна",     horMult: 0.7, eyesMult: 1.5, stuk: true}
];
const darkStage = () => DARK_STAGES.find(s => (S.dark || 0) < s.max) || DARK_STAGES[DARK_STAGES.length - 1];
/* НОЧНАЯ СМЕНА (0.0.18): сутки DAY_CYCLE с, из них последние NIGHT_LEN с — ночь.
   Ночью: добыча ×NIGHT_MULT, хорроры чаще (horGap ×NIGHT_HOR), Тьма растёт сама (+NIGHT_DARK % раз в 10 с),
   а тик затухания (−HEART_DECAY %) НЕ выполняется. dayT крутится в главном тике (game.js), как S.shift. */
const DAY_CYCLE = 600, NIGHT_LEN = 240, NIGHT_DARK = 1, NIGHT_MULT = 1.25, NIGHT_HOR = 0.9;
const isNight = () => (S.dayT || 0) % DAY_CYCLE >= DAY_CYCLE - NIGHT_LEN;
const nightMult = () => isNight() ? NIGHT_MULT : 1;
function nightSync() { // догнать диалог ночи: граница день→ночь могла пройти, пока игра была закрыта
  if (!isNight() || flagOn("q_night")) return;
  setFlag("q_night", true);
  queueDlg("night");
}
function nightFall() {
  dlog("SYS", "ночь наступила");
  showToast("Ночная смена: добыча ×1,25, но Тьма больше не угасает…", 6000);
  nightSync();
}
function dayBreak() {
  dlog("SYS", "рассвет");
  showToast("Рассвет. Цех выдохнул.", 4000);
}
let wasNight = isNight();
const daynightEl = document.getElementById("daynight");
every(0, () => { // граница день→ночь + индикатор времени суток
  if (S.over) return; // на титрах (0.0.20) суточный индикатор заморожен
  const night = isNight();
  if (night !== wasNight) { wasNight = night; if (night) nightFall(); else dayBreak(); }
  document.body.classList.toggle("night", night); // оверлей .nightfx включается классом (подхватывает и первый кадр после загрузки)
  const t = (S.dayT || 0) % DAY_CYCLE, left = night ? DAY_CYCLE - t : DAY_CYCLE - NIGHT_LEN - t;
  setText(daynightEl, (night ? "Ночь" : "День") + " · " + (night ? "рассвет" : "ночь") + " через " + fmtDur(Math.max(0, Math.ceil(left))));
});
function heartCost() { return Math.ceil(150 * Math.pow(2, S.heartFeeds || 0)); } // 150 → 300 → 600 → …
function heartUI() {
  const p = document.getElementById("heartPanel");
  if (!p) return;
  p.hidden = !S.basement;
  if (!S.basement) return;
  document.getElementById("darkFill").style.width = (S.dark || 0) + "%";
  const btn = document.getElementById("heartBtn"), now = performance.now(), c = heartCost();
  btn.disabled = S.over || S.gems < c;
  setText(btn, "Покормить — " + fmt(c));
  const parts = [];
  if (now < pulseUntil) parts.push("Пульс ×2 · " + fmtT((pulseUntil - now) / 1000));
  if (now < arhUntil) parts.push("Аритмия ×0,5 · " + fmtT((arhUntil - now) / 1000));
  parts.push(S.dark >= 100 ? "Сердце бьётся слишком быстро…" : darkStage().name + " · Тьма: " + Math.round(S.dark || 0) + "%");
  setText(document.getElementById("heartInfo"), parts.join(" · "));
}
document.getElementById("heartBtn").onclick = feedHeart;
function queueDlg(id) { // диалог поставить в очередь: если сейчас нельзя показать — дождёмся паузы между событиями
  if (DLG.active || hz || hr) { (S.flags = S.flags || {}).dlgQueue = id; save(); }
  else startDialog(id);
}
function feedHeart() {
  if (!S.basement || S.over) return;
  const c = heartCost();
  if (S.gems < c) return;
  S.gems -= c;
  S.heartFeeds++;
  pulseUntil = Math.max(pulseUntil, performance.now()) + HEART_PULSE_MS; // продлевает действующий пульс
  S.dark = Math.min(100, (S.dark || 0) + HEART_DARK * darkGainMult()); // «Сторож»: −20% прироста Тьмы за уровень
  dlog("BUY", "сердце покормлено (−" + fmt(c) + "), тьма " + S.dark + "%");
  if (S.heartFeeds === 1 && !flagOn("seen_heart")) queueDlg("heart"); // Петрович заметил первую подачу (один раз — флаг seen_heart)
  if (S.dark >= 100) awaken();
  render();
}
function awaken() { // Тьма 100%: сердце просыпается — дорого и страшно
  const loss = S.gems * 0.2;
  S.gems -= loss;
  S.dark = HEART_DARK;
  arhUntil = performance.now() + HEART_PULSE_MS;
  scare("face");
  S.wakes = (S.wakes || 0) + 1; // врата 0.0.20: пятое пробуждение открывает их
  dlog("HOR", "СЕРДЦЕ ПРОСНУЛОСЬ (№" + S.wakes + "): −" + fmt(loss) + " деталей, аритмия 60с");
  showToast("Сердце проснулось! −" + fmt(loss) + " деталей, производство −50% на минуту", 6000, "#a3202e");
  if (S.wakes >= 5) endRun(); // последняя строка: титры поверх эффектов пробуждения
}
every(10000, () => { // Тьма: ночью растёт сама (+NIGHT_DARK), днём угасает (−HEART_DECAY), пока сердце не кормят
  if (!S.basement || S.over || performance.now() <= pulseUntil) return;
  if (isNight()) {
    if ((S.dark || 0) >= 100) return;
    S.dark = Math.min(100, S.dark + NIGHT_DARK * nightGrowthMult()); // «Шестой гудок»: рост ×0.8
    dlog("HOR", "ночь: тьма +" + (NIGHT_DARK * nightGrowthMult()).toFixed(1) + "% → " + Math.round(S.dark) + "% (" + darkStage().name + ")");
    if (S.dark >= 100) awaken();
  } else {
    if (!(S.dark > 0)) return;
    S.dark = Math.max(0, S.dark - HEART_DECAY);
  }
  const st = darkStage(); // «Бездна»: редкий стук в трубах вне событий
  if (st.stuk && !hr && !DLG.active && Math.random() < .2) {
    sting();
    showToast("В трубах что-то глухо стучит…", 4000);
    dlog("HOR", "стук в трубах (стадия «" + st.name + "»)");
  }
  heartUI();
});
every(1000, () => { // очередь отложенных диалогов (открытие подвала, первая подача)
  if (S.flags && S.flags.dlgQueue && !DLG.active && !hz && !hr && !bn && !S.over && document.visibilityState === "visible") {
    const id = S.flags.dlgQueue;
    delete S.flags.dlgQueue; save();
    startDialog(id);
  }
});