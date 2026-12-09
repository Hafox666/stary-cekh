/* petrovich.js — диалоги: DIALOGS, движок, приветствие */

/* ДИАЛОГИ. Данные — в DIALOGS, движок ниже. Запуск: startDialog("id"). Игра на паузе, пока диалог открыт.
   Узел: {who, text, choices:[{text, next, if, do}], next, do}. Нет choices и next — диалог заканчивается.
   do: {gems, flag, unflag, lives, toast, open:"id", run:fn} — эффекты (на узле — при показе, на ответе — при выборе).
   if: функция(S) или имя флага (S.flags). После закрытия ставится флаг seen_<id>. */
const DIALOGS = {
  intro: { start: "n1", nodes: {
    n1: {who: "Мастер Гриша", text: "Эй, новенький! Завод стоит давно, но станки ещё живы. Готов взяться за работу?",
         choices: [{text: "Конечно, показывайте!", next: "n2a"}, {text: "А платить будут?", next: "n2b"}]},
    n2a: {text: "Так держать! Вот тебе аванс на инструмент.", do: {gems: 100, flag: "intro_eager"}, next: "n3"},
    n2b: {text: "Будут… если завод выживет. Вот тебе немного на первое время.", do: {gems: 50, flag: "intro_asked"}, next: "n3"},
    n3: {text: "Запомни: раз в пять минут придёт квота. Не выплатишь — завод потеряет жизнь. Удачи!", do: {toast: "Диалог завершён"}}
  }}
};
/* ПРИВЕТСТВЕННЫЙ ДИАЛОГ — показывается при первом запуске (нет флага seen_welcome и почти нет прогресса). Говорит Петрович.
   Запустить вручную можно из Debug («диалог: welcome»). */
DIALOGS.welcome = { start: "n1", nodes: {
  n1: {who: "Петрович", text: "Здорово, новенький! Я Петрович, тридцать лет на заводе. Цех мне как родной, станки как дети. Ты, значит, к нам работать?",
      choices: [{text: "Да, показывайте, что тут делать!", next: "n2a"}, {text: "А вы вообще кто?", next: "n2b"}]},
  n2a: {text: "Во, наш человек! Сразу видно: не из тех, что с утра на перекур ныкаются. Эт самое, держи пару гаек на разгон.", do: {gems: 15, flag: "welcome_eager"}, next: "n3"},
  n2b: {text: "Как это — кто? Петрович я! Меня тут даже станки по походке узнают. Ладно, слышь, держи немного на первое время, сынок.", do: {gems: 10, flag: "welcome_asked"}, next: "n3"},
  n3: {text: "Дело нехитрое. Видишь шестерню? Крути её — тыкай, значит, пальцем. Тык — и деталь пошла. Чем больше тыкаешь, тем больше деталей. В науке это называется «производство».",
      choices: [{text: "А если я устану?", next: "n4a"}, {text: "Звучит слишком просто…", next: "n4b"}]},
  n4a: {text: "Устанешь — купишь себе улучшение, оно за тебя повкалывать будет. Железо, оно не устаёт и в профсоюз не жалуется.", next: "n5"},
  n4b: {text: "Ха! Простое, пока квоту не вкатили. Раз в пять минут начальство приходит и деталей требует. Не отдаёшь — завод жизнь теряет. Три жизни у нас, на всех одни.", next: "n5"},
  n5: {text: "И ещё: в цеху всякое бывает — то трубу прорвёт, то искра полетит. Ты не паникуй, тыкай просто, где светится. А сейчас иди работай. Если чё — я в капёрке, чай пью. Не торопись, но и не стой! С богом!", do: {toast: "Смена началась!"}}
}};
/* ПОДВАЛ: диалог при открытии и диалог о первой подаче сердца. Запуск через очередь dlgQueue (queueDlg). */
DIALOGS.basement = { start: "n1", nodes: {
  n1: {who: "Петрович", text: "Ты чего это вниз полез?! А… открылось, значит. Слушай сюда, сынок, и слушай внимательно.",
      choices: [{text: "Что там, внизу?", next: "n2a"}, {text: "Вы знали об этом?!", next: "n2b"}]},
  n2a: {text: "Сердце завода. Старая штука, ещё дед мой про неё рассказывал. Оно помогает, да… но за всё надо платить.", next: "n3"},
  n2b: {text: "Знал, молчал. А что толку? Пока оно спит — завод жив. Только вот спит оно всё хуже.", next: "n3"},
  n3: {text: "Корми его — цех закрутится вдвое быстрее. Только тьма от этого растёт, а когда тьма дойдёт до конца… лучше не доводи, а? Даже я, дурак старый, знаю: жадность — это когда думаешь, что успеешь остановиться.", do: {toast: "Подвал открыт. Сердце ждёт…"}}
}};
DIALOGS.heart = { start: "n1", nodes: {
  n1: {who: "Петрович", text: "Ты чего натворил?! Кормил её?! Я же говорил — лучше не доводи…",
      choices: [{text: "Уже поздно.", next: "n2a"}, {text: "Она же помогает!", next: "n2b"}]},
  n2a: {text: "Поздно, говоришь… Эх. Тогда слушай: следи за тьмой. Сто процентов — и она проснётся. А проснётся — весь завод тряхнёт.", next: "n3"},
  n2b: {text: "Помогает… Помогает оно, пока спит. А когда просыпается — я отсюда когда-то бегал, молодой ещё был. Думал, гайки крутить — это навсегда.", next: "n3"},
  n3: {text: "Ладно. Живой пока — и ладно. Работай, только глаз с неё не спускай.", do: {toast: "Петрович ушёл пить чай"}}
}};
function firstRun() { // только для новой игры и только вне Debug (в комнате «Цех»): у тех, кто уже играл, окно не всплывает
  if (DEBUG_ON || flagOn("seen_welcome") || S.total >= 50 || S.q || S.over || DLG.active) return;
  startDialog("welcome");
}
setTimeout(firstRun, 700);
const DLG = {active: false, typing: false, then: null};
if (!S.flags || typeof S.flags !== "object") S.flags = {};
const dlgEl = document.getElementById("dlg"), dlgBox = document.getElementById("dlgbox"), dlgWho = document.getElementById("dlgwho"), dlgText = document.getElementById("dlgtext"), dlgCh = document.getElementById("dlgch"), dlgNext = document.getElementById("dlgnext");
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
  dlgWho.textContent = DLG.who; dlgCh.innerHTML = ""; dlgNext.hidden = true;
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