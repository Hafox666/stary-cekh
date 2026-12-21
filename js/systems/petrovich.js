/* petrovich.js (systems) — движок диалогов и каптёрка: DLG, startDialog/showNode/endDialog,
   приветствие, сюжетные триггеры LORE_TRIGGERS, разблокировки лиц KAPT_AT, разговоры TALKS/startTalk,
   карточки drawKapt, сплетни. ДАННЫЕ (все DIALOGS и GOSSIP) — в js/data/dialogs.js,
   грузится раньше, в слое data; debug.js читает DIALOGS при загрузке — data раньше ui. */

/* ДИАЛОГИ. Данные — в DIALOGS (js/data/dialogs.js), движок ниже. Запуск: startDialog("id"). Игра на паузе, пока диалог открыт.
   Узел: {who, text, choices:[{text, next, if, do}], next, do}. Нет choices и next — диалог заканчивается.
   do: {gems, flag, unflag, lives, toast, open:"id", run:fn} — эффекты (на узле — при показе, на ответе — при выборе).
   if: функция(S) или имя флага (S.flags). После закрытия ставится флаг seen_<id>. */
function firstRun() { // только для новой игры и только вне Debug (в комнате «Цех»): у тех, кто уже играл, окно не всплывает
  if (DEBUG_ON || flagOn("seen_welcome") || S.total >= 50 || S.q || S.over || DLG.active) return;
  startDialog("welcome");
}
setTimeout(() => { if (!INIT_ERRORS.length) safeStep("приветствие", "firstRun()"); }, 700); // при сбое init диалог не открываем поверх экрана ошибки (0.0.42)
const DLG = {active: false, typing: false, then: null};
if (!S.flags || typeof S.flags !== "object") S.flags = {};
const dlgEl = document.getElementById("dlg"), dlgBox = document.getElementById("dlgbox"), dlgWho = document.getElementById("dlgwho"), dlgText = document.getElementById("dlgtext"), dlgCh = document.getElementById("dlgch"), dlgNext = document.getElementById("dlgnext"), dlgFace = document.getElementById("dlgface");
let dlgTimer = null;
const flagOn = k => !!(S.flags && S.flags[k]);
function setFlag(k, v) { (S.flags = S.flags || {})[k] = v; }
function applyDo(d) {
  if (!d) return;
  if (d.gems) S.gems = Math.max(0, Math.min(MAXN, S.gems + d.gems));
  [].concat(d.flag || []).forEach(k => setFlag(k, true));
  [].concat(d.unflag || []).forEach(k => setFlag(k, false));
  if (d.lives && S.q) S.q.lives = Math.max(1, Math.min(Q.LIVES, S.q.lives + d.lives));
  if (d.toast) showToast(d.toast, 3000);
  if (d.open) DLG.then = d.open;
  if (d.run) d.run();
}
function startDialog(id, key) {
  const d = DIALOGS[id];
  if (!d || DLG.active) return;
  Object.assign(DLG, {active: true, id, then: null, who: ""});
  dlog("DLG", "старт: " + id);
  dlgEl.hidden = false;
  showNode(key || d.start);
}
function showNode(key) {
  const n = DIALOGS[DLG.id].nodes[key];
  if (!n) { endDialog(); return; }
  DLG.node = n; if (n.who) DLG.who = n.who;
  applyDo(n.do); render();
  /* ПОРТРЕТ ГОВОРЯЩЕГО (0.0.17): лицо и акцент имени из таблицы PERSONAS (faces.js).
     Неизвестый говорящий — портрет скрыт (для слоя 3 имя ставят «???»). */
  const p = PERSONAS[DLG.who];
  dlgWho.style.color = p ? p.accent : "";
  const fk = p && FACES[p.face];
  dlgFace.hidden = !fk;
  if (fk) dlgFace.innerHTML = fk; // SVG-строка из faces.js — вставляется напрямую
  dlgCh.innerHTML = ""; dlgNext.hidden = true;
  typeText(n.text || "");
}
function typeText(text) {
  stopEvery(dlgTimer);
  DLG.full = text; DLG.typing = true;
  if (noMotion) { typed(); return; }
  let i = 0; dlgText.textContent = "";
  dlgTimer = every(25, () => { dlgText.textContent = text.slice(0, ++i); if (i >= text.length) typed(); }, true);
}
function typed() {
  stopEvery(dlgTimer); DLG.typing = false;
  dlgText.textContent = DLG.full;
  const n = DLG.node, list = (n.choices || []).filter(c => !c.if || (typeof c.if === "function" ? c.if(S) : flagOn(c.if)));
  list.forEach(c => {
    const b = document.createElement("button");
    b.textContent = c.text;
    b.onclick = e => { e.stopPropagation(); dlog("DLG", "ответ: " + c.text); applyDo(c.do); if (c.next) showNode(c.next); else endDialog(); };
    dlgCh.appendChild(b);
  });
  if (!list.length) { dlgNext.textContent = n.next ? "▼" : "закрыть"; dlgNext.hidden = false; }
}
dlgBox.onclick = () => {
  if (!DLG.active) return;
  if (DLG.typing) { typed(); return; }
  if (dlgCh.children.length) return; // ждём выбор ответа
  if (DLG.node.next) showNode(DLG.node.next); else endDialog();
};
function endDialog() {
  dlog("DLG", "конец: " + DLG.id);
  stopEvery(dlgTimer); dlgEl.hidden = true; DLG.active = false; DLG.typing = false;
  setFlag("seen_" + DLG.id, true); save();
  const nx = DLG.then; DLG.then = null; render();
  if (nx) startDialog(nx);
}
/* СЮЖЕТНЫЕ ТРИГГЕРЫ «ТРЁХ СЛОЁВ» (0.0.16): диалоги встают в очередь по мере прогресса.
   Флаг q_* ставим ДО постановки в очередь — иначе тикер будет плодить дубликаты,
   пока диалог ждёт свободной минуты. seen_<id> ставит движок после показа. */
const LORE_TRIGGERS = [
  {flag: "q_owner",  dlg: "owner",  when: () => (S.q && S.q.streak >= 3) || S.total >= 4000},
  {flag: "q_valera", dlg: "valera", when: () => S.total >= 3000},
  {flag: "q_zina",   dlg: "zina",   when: () => S.total >= 6000},
  {flag: "q_gudok",  dlg: "gudok",  when: () => S.total >= 12000},
  /* Главы-цепочки и находимые записки (0.0.39): новые сигналы — смены, Тьма ≥50/≥75, S.sold ≥ 3 и новые пороги S.total */
  {flag: "q_shift1",  dlg: "shift_one",   when: () => (S.shifts || 0) >= 1},
  {flag: "q_shift3",  dlg: "shift_three", when: () => (S.shifts || 0) >= 3},
  {flag: "q_dark50",  dlg: "dark_half",   when: () => (S.dark || 0) >= 50},
  {flag: "q_dark75",  dlg: "dark_deep",   when: () => (S.dark || 0) >= 75},
  {flag: "q_sold3",   dlg: "buyer_third", when: () => (S.sold || 0) >= 3},
  {flag: "q_note1",   dlg: "note_valera", when: () => S.total >= 25000},
  {flag: "q_note2",   dlg: "note_horn",   when: () => S.total >= 60000},
  {flag: "q_note3",   dlg: "note_buyer",  when: () => S.total >= 150000}
];
every(1000, () => {
  if (S.over || DLG.active || hz || hr || document.visibilityState !== "visible") return;
  for (const t of LORE_TRIGGERS) if (!flagOn(t.flag) && t.when()) { setFlag(t.flag, true); queueDlg(t.dlg); break; }
});
/* КАПТЁРКА (0.0.17): разговоры с обитателями. Петрович — всегда, остальные появляются постепенно
   (не слишком быстро). Разговор — обычный диалог talk_<npc>_<n>; ротация по счётчику в S.flags,
   после полного круга NPC выдаёт реплику «новостей нет» (talk_<npc>_none) и цикл начинается заново.
   Чистый лор: наград нет, баланс не тронут. */
/* РАЗБЛОКИРОВКИ ЛИЦ КАПТЁРКИ (0.0.20): пороги — константы здесь; факт встречи пишется в S.meta.kapt
   (переживает newRun: после сброса прогресса персонажи не исчезают). TALKS.when читает ТОЛЬКО мету —
   её заполняет синхронизация в начале drawKapt. */
const KAPT_AT = {
  sem:  () => !!(S.q && S.q.streak >= 1),
  len:  () => S.total >= 10000,
  zhen: () => S.total >= 50000
};
const kaptSeen = id => !!(S.meta && S.meta.kapt && S.meta.kapt[id]);
const TALKS = {
  petr: {name: "Петрович", when: () => true, dlg: ["talk_petr_1", "talk_petr_2", "talk_petr_3"]},
  sem:  {name: "Семёныч",  when: () => kaptSeen("sem"), dlg: ["talk_sem_1", "talk_sem_2", "talk_sem_3", "talk_sem_4"]},
  len:  {name: "Лёня",     when: () => kaptSeen("len"), dlg: ["talk_len_1", "talk_len_2", "talk_len_3"]},
  zhen: {name: "Женя",     when: () => kaptSeen("zhen"), dlg: ["talk_zhen_1", "talk_zhen_2", "talk_zhen_3", "talk_zhen_4"]}
};
function startTalk(id) {
  const t = TALKS[id];
  if (!t || !t.when() || DLG.active) return;
  const n = t.dlg.length, done = S.flags["talk_" + id] | 0;
  startDialog(done >= n ? "talk_" + id + "_none" : t.dlg[done]);
  if (DLG.active) setFlag("talk_" + id, done >= n ? 0 : done + 1);
}
const kaptEl = document.getElementById("kapt");
let kaptHash = "";
function drawKapt() { // карточки присутствующих; пересборка только когда состав изменился
  if (!kaptEl) return;
  for (const [id, cond] of Object.entries(KAPT_AT)) // встреченный порог → в мету (один раз)
    if (!S.meta.kapt[id] && cond()) { S.meta.kapt[id] = true; save(); }
  const present = [];
  for (const [id, t] of Object.entries(TALKS)) if (t.when()) present.push(id);
  const hash = present.join(",");
  if (hash === kaptHash) return;
  kaptHash = hash;
  kaptEl.innerHTML = "";
  for (const id of present) {
    const t = TALKS[id], p = PERSONAS[t.name];
    const card = el("div", "kcard");
    card.style.borderColor = p.accent;
    const face = el("span", "kface"); face.innerHTML = FACES[p.face];
    const info = el("div", "kinfo");
    const b = el("b", "", t.name); b.style.color = p.accent;
    info.appendChild(b);
    info.appendChild(el("i", "", p.note));
    const btn = el("button", "kbtn", "поговорить");
    btn.onclick = () => startTalk(id);
    card.appendChild(face); card.appendChild(info); card.appendChild(btn);
    kaptEl.appendChild(card);
  }
}
every(1000, drawKapt); drawKapt();
/* СПЛЕТНИ КАПТЁРКИ (0.0.16): редкие тосты-«разговоры у чайника» — чистый вкус, но пара штук
   «верных»: дают +5% к добыче на 60 с (как слабая золотая смена). buff — глобал из bonuses.js,
   он уже существует к моменту первого тика. Не идут во время диалогов, опасностей и хорроров. */
let nextGossipAt = performance.now() + rnd([90000, 150000]);
every(10000, () => {
  if (performance.now() < nextGossipAt || DLG.active || hz || hr || S.over || document.visibilityState !== "visible" || S.total < 500) return;
  nextGossipAt = performance.now() + rnd([120000, 240000]);
  const g = GOSSIP[Math.floor(Math.random() * GOSSIP.length)];
  dlog("DLG", "сплетня: " + g.t);
  showToast("Каптёрка: " + g.t, 5000);
  if (g.buff) { buff = {mult: g.buff, until: performance.now() + 60000}; note("Сплетня верная: добыча ×" + g.buff + " на 60 с"); }
});
