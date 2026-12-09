/* petrovich.js — диалоги: DIALOGS, движок, приветствие, сюжетные триггеры и сплетни (0.0.16) */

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
/* ЛОР «ТРИ СЛОЯ» (0.0.16), слой 1 — сатира и цеховой юмор; задел слоя 2 — «gudok».
   Запуск — сюжетные триггеры внизу файла. Что дальше: 0.0.17 — ночная смена и стадии Тьмы,
   0.0.18 — артефакты и «Безымянный покупатель», 0.0.19 — врата и три концовки. */
DIALOGS.owner = { start: "n1", nodes: {
  n1: {who: "Петрович", text: "Слышь, новенький. Приходила бумага — завод опять продали. Вчера. Пока мы квоту гоняли, он уже у третьего хозяина за год.",
      choices: [{text: "А кто теперь хозяин?", next: "n2a"}, {text: "И что нам теперь?", next: "n2b"}]},
  n2a: {text: "А хрен его знает. Фирма какая-то на бумажке, концы за границей. Владелец у нас теперь — как погода: на него все ругаются, а сам он ничего не решает.", next: "n3"},
  n2b: {text: "А что-что. Работать. Квота не спросит, кто владелец. Квота вообще ничего не спрашивает — она бумажка, а бумажки у нас главнее людей.", next: "n3"},
  n3: {text: "Только ты не думай, что это плохо. Пока хозяева меняются — цех живой. Вот когда владелец один и доволен… это, сынок, хуже всего. Всё, отваливай, квоту опять принесут.", do: {toast: "Квота никого не интересует. Квота — святое."}}
}};
DIALOGS.valera = { start: "n1", nodes: {
  n1: {who: "Петрович", text: "Видел царапины на стене в капёрке? Это Валера. Токарь был, первый разряд. Спал в ящике со стружкой — говорил, там тепло, и станок по ночам дышит ровнее.",
      choices: [{text: "Где он теперь?", next: "n2a"}, {text: "Почему царапины?", next: "n2b"}]},
  n2a: {text: "А ушёл. Сказал — станок стал дышить НЕровно. Взял инструмент, вышел за проходную, дверь нашёл… а вот обратно, говорят, не смог. Смешной, да? Все смеялись. Все, кроме Семёныча.", next: "n3"},
  n2b: {text: "Валера считал. Каждую ночь считал часы до гудка и накарябавывал на стене. Навыкатил тридцать лет — и вдруг перестал. Сказал: гудок сам знает, когда. Так и ушёл.", next: "n3"},
  n3: {text: "Если увидишь его в цехе — не здоровайся первым. Он обидчивый. А ещё он… ладно, сам всё увидишь. Иди работай.", do: {toast: "Сплетня про Валеру запомнилась"}}
}};
DIALOGS.zina = { start: "n1", nodes: {
  n1: {who: "Петрович", text: "Зина из капёрки передавала: чайник твой новый, со склада, — а старый она себе забрала. Справедливо, говорит, — кто пьёт, тот и платит.",
      choices: [{text: "А кто платит?", next: "n2a"}, {text: "У нас что, платный чай?!", next: "n2b"}]},
  n2a: {text: "Все платят, сынок. Кто деньгами, кто тишиной. Зина просто первой взяла. Она у нас вместо кассы: у кого Зина в долг не брала — тот тут не работал.", next: "n3"},
  n2b: {text: "А то. Социализм был — чай бесплатный. Потом приватизация — чай стал мотивационным. Пей и не спрашивай, а то мотивируют.", next: "n3"},
  n3: {text: "Кстати. Зина мимоходом сказала: не корми внизу два раза подряд, дай остыть. Откуда Зина знает про внизу — не спрашивай. Я не спрашиваю уже лет двадцать.", do: {toast: "Баба Зина где-то довольно хмыкает"}}
}};
DIALOGS.gudok = { start: "n1", nodes: {
  n1: {who: "Петрович", text: "Ты гудок слышал? Нет? А я слышал. У нас гудок такой — пять коротких. Всю жизнь пять. А вчера было шесть.",
      choices: [{text: "А что было?", next: "n2a"}, {text: "Петрович, ты устал.", next: "n2b"}]},
  n2a: {text: "Шесть. И шестой был длинный. Я тут тридцать лет, я знаю наш гудок. Тот гудок — не наш. Не спрашивай чей. Не хочу знать.", next: "n3"},
  n2b: {text: "Устал я, сынок. Все устают. Только усталость — это когда домой хочется. А мне вчера домой не хотелось. Хотелось, чтобы шестой кончался. А он не кончался. Я просто перестал слушать.", next: "n3"},
  n3: {text: "Слушай старика. Если услышишь шестой — не отзывайся. Не смотри в трубы. Крути свою шестерню и думай про квоту. Квота хотя бы честная: сколько взяла, столько и взяла.", do: {toast: "Стало тихо. Даже станки притихли"}}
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
/* СЮЖЕТНЫЕ ТРИГГЕРЫ «ТРЁХ СЛОЁВ» (0.0.16): диалоги встают в очередь по мере прогресса.
   Флаг q_* ставим ДО постановки в очередь — иначе тикер будет плодить дубликаты,
   пока диалог ждёт свободной минуты. seen_<id> ставит движок после показа. */
const LORE_TRIGGERS = [
  {flag: "q_owner",  dlg: "owner",  when: () => (S.q && S.q.streak >= 3) || S.total >= 4000},
  {flag: "q_valera", dlg: "valera", when: () => S.total >= 3000},
  {flag: "q_zina",   dlg: "zina",   when: () => S.total >= 6000},
  {flag: "q_gudok",  dlg: "gudok",  when: () => S.total >= 12000}
];
every(1000, () => {
  if (S.over || DLG.active || hz || hr || document.visibilityState !== "visible") return;
  for (const t of LORE_TRIGGERS) if (!flagOn(t.flag) && t.when()) { setFlag(t.flag, true); queueDlg(t.dlg); break; }
});
/* СПЛЕТНИ КАПЁРКИ (0.0.16): редкие тосты-«разговоры у чайника» — чистый вкус, но пара штук
   «верных»: дают +5% к добыче на 60 с (как слабая золотая смена). buff — глобал из bonuses.js,
   он уже существует к моменту первого тика. Не идут во время диалогов, опасностей и хорроров. */
const GOSSIP = [
  {t: "Валера-токарь далеко? — Далеко. — А вернётся? — А кто его знает."},
  {t: "Семёныч на проходной считает не людей, а смены. Говорит: люди приходят-уходят, а смены остаются."},
  {t: "Новый владелец прислал плакат «Завод — это семья». Семья посмотрела и пошла в ночную."},
  {t: "Обходчик вчера снова обошёл подвал стороной. Счёт уже не ведёт."},
  {t: "Баба Зина: кто не допил чай — тот не человек. Кто не долил — тот не Зинин.", buff: 1.05},
  {t: "Говорят, у Лёни-инженера ИИ-диспетчер сам попросился в ночную. Лёня пока думает.", buff: 1.05}
];
let nextGossipAt = performance.now() + rnd([90000, 150000]);
every(10000, () => {
  if (performance.now() < nextGossipAt || DLG.active || hz || hr || S.over || document.visibilityState !== "visible" || S.total < 500) return;
  nextGossipAt = performance.now() + rnd([120000, 240000]);
  const g = GOSSIP[Math.floor(Math.random() * GOSSIP.length)];
  dlog("DLG", "сплетня: " + g.t);
  showToast("Капёрка: " + g.t, 5000);
  if (g.buff) { buff = {mult: g.buff, until: performance.now() + 60000}; note("Сплетня верная: добыча ×" + g.buff + " на 60 с"); }
});
