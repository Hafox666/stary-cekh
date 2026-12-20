/* endings.js — ворота подвала и три концовки (0.0.20).
   5-е пробуждение Тьмы (S.wakes ≥ 5, считает awaken в basement.js) открывает врата: endRun()
   останавливает забег (S.over) и показывает титры. Концовка выбирается тайным счётом продаж S.sold:
   0–1 → «Безымянный», 2–4 → «Счёт Валеры», 5+ → «Шестой гудок».
   Мета-прогрессия S.meta = {runs, ends[3], kapt{}} живёт в том же сейве (ключ не меняется) и
   переживает newRun(): владение навыками, коллекция артефактов, разблокированные лица каптёрки,
   счётчики тайн и забегов. Повторная концовка того же типа счётчик тайн не растит. */

const ENDINGS = {
  noname: {name: "Безымянный", text: [
    "За вратами — комната дежурного. Стол, лампа, журнал смен. Ты листаешь: годы, десятилетия. Все записи — одним почерком.",
    "Твоим.",
    "Цех не держал тебя. Ты держал цех. Покупатель покупал не артефакты — он покупал твой сон, по частям, по честной цене. Продавшие спали крепче. Ты не продавал почти ничего. И стал первым за очень долгое время, кто проснулся.",
    "Жаль, что проснулся именно ты.",
    "Кто-то должен держать смену, пока остальные спят. Ты садишься за стол, открываешь журнал и пишешь первую строку — ровно так, как писал её уже тысячу раз."
  ]},
  valera: {name: "Счёт Валеры", text: [
    "За вратами — не тьма, а кладовая. Стеллажи, ящик с инструментом, каска на гвозде. И табель: «Валера. Ночная смена».",
    "Его перевели без предупреждения. На другой участок, в другую смену. В документах — он здесь. Здесь его ждали: ему хранили ящик, ему не забирали стружку. Здесь до сих пор никто не закрасил царапину.",
    "Он работает до сих пор. Ночная смена никому не достаётся — её просто никто не хочет. Валера остался в ней. Может быть, потому что кроме ночи ему некуда.",
    "Ты закрываешь ворота. И впервые за пять пробуждений Тьма стихает — будто услышала, что где-то за стеной кто-то ещё держит свою смену."
  ]},
  gudok: {name: "Шестой гудок", text: [
    "Шестой гудок. Опять сверхурочные.",
    "За воротами кто-то есть. Оно знает твой табельный номер. Оно, кажется, ждало именно тебя — пять смен подряд собирало из твоих продаж свой ключ.",
    "Ты смотришь на тьму. Тьма смотрит на тебя.",
    "— За сверхурочную не заплатят, — говоришь ты ей. И идёшь домой.",
    "Ворота закрываются сами. Впервые за всё время — с той стороны никто не постучал."
  ]}
};
const END_ORDER = ["noname", "valera", "gudok"]; // индексы совпадают с meta.ends[i]
if (S.ended && !ENDINGS[S.ended]) S.ended = 0; // битый ключ концовки — роняем при загрузке
const endType = () => (S.sold || 0) >= 5 ? "gudok" : (S.sold || 0) >= 2 ? "valera" : "noname";
function endRun() { // финал забега: титры + мета; повторная тайна счётчик не растит
  S.over = true;
  S.ended = endType();
  const i = END_ORDER.indexOf(S.ended);
  if (!S.meta.ends[i]) S.meta.ends[i] = true;
  S.meta.runs++;
  dlog("SYS", "ВРАТА: концовка «" + ENDINGS[S.ended].name + "» (забег №" + S.meta.runs + ")");
  save();
  drawEnd();
}
function drawEnd() { // экран титров (#ends, по образцу #over)
  const e = ENDINGS[S.ended];
  document.getElementById("endtitle").textContent = e.name;
  const box = document.getElementById("endtext");
  box.textContent = "";
  e.text.forEach(t => box.appendChild(el("p", "", t)));
  const n = S.meta.ends.filter(Boolean).length;
  setText(document.getElementById("endcount"), "Раскрыто тайн: " + n + "/3");
  document.getElementById("ends").hidden = false;
}
document.getElementById("endbtn").onclick = () => newRun();
function newRun() { // «Новый забег»: цикл сброшен, мета-прогрессия сохраняется
  const keepFlags = {}; // seen_* и q_* (сюжет уже слышали) — остаются; talk_*, dlgQueue, art_quota3 — сбрасываются
  for (const k in (S.flags || {})) if (/^(seen_|q_)/.test(k)) keepFlags[k] = S.flags[k];
  const keep = {meta: S.meta, perm: S.perm || {}, art: S.art || {}, hOff: S.hOff, fps: S.fps, flags: keepFlags,
                buyerAt: 0, skillCd: {}, playT: S.playT || 0}; // buyerAt 0 — покупатель придёт в новом забеге скоро; playT — общее время игры переживает newRun (0.0.35)
  S = Object.assign({gems: 0, total: 0, own: {}, shopOpen: false, over: false, ended: 0,
                     rub: 0, sold: 0, wakes: 0, shift: 0, dayT: 0, dark: 0, heartFeeds: 0}, keep);
  skillCd = {}; skillBoost.until = 0; // владение навыками осталось — силы свежие
  S.skillCh = {};
  PERMS.forEach(p => { const l = permLvl(p.id); if (p.charges && l) S.skillCh[p.id] = p.charges(l); });
  dlog("SYS", "новый забег №" + S.meta.runs);
  save(); clearHaz(); afterReset(); render(); qUpdate();
  showToast("Новый забег. Цех помнит тебя.", 3000);
}
function memoryToast() { // при загрузке: цех помнит раскрытые тайны
  const n = S.meta && S.meta.ends ? S.meta.ends.filter(Boolean).length : 0;
  if (n > 0) showToast("Цех помнит тебя. Тайн раскрыто: " + n + "/3", 5000);
}
