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
   но поднимает Тьму на HEART_DARK %. Тьма: ускоряет хорроры (horGap), усиливает штраф «глаз», а на 100% — ПРОБУЖДЕНИЕ:
   −20% деталей и аритмия ×0,5 на 60 секунд (S.dark сбрасывается до HEART_DARK после пробуждения).
   Когда сердце не кормят, Тьма медленно угасает (HEART_DECAY % раз в 10 секунд). */
const HEART_DARK = 18, HEART_PULSE_MS = 60000, HEART_DECAY = 2;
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
  parts.push(S.dark >= 100 ? "Сердце бьётся слишком быстро…" : "Тьма: " + Math.round(S.dark || 0) + "%");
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
  dlog("HOR", "СЕРДЦЕ ПРОСНУЛОСЬ: −" + fmt(loss) + " деталей, аритмия 60с");
  showToast("Сердце проснулось! −" + fmt(loss) + " деталей, производство −50% на минуту", 6000, "#a3202e");
}
every(10000, () => { // Тьма угасает, пока сердце не кормят
  if (S.basement && !S.over && (S.dark || 0) > 0 && performance.now() > pulseUntil) {
    S.dark = Math.max(0, S.dark - HEART_DECAY);
    heartUI();
  }
});
every(1000, () => { // очередь отложенных диалогов (открытие подвала, первая подача)
  if (S.flags && S.flags.dlgQueue && !DLG.active && !hz && !hr && !bn && !S.over && document.visibilityState === "visible") {
    const id = S.flags.dlgQueue;
    delete S.flags.dlgQueue; save();
    startDialog(id);
  }
});