// Автотест 0.0.17+0.0.18 — каптёрка/портреты + ночная смена и стадии Тьмы.
// Загружает файлы в vm с заглушками DOM/игры и проверяет:
//  1. у каждого говорящего в DIALOGS есть PERSONAS и портрет в FACES;
//  2. TALKS целостны (диалоги существуют, палитры есть);
//  3. ротация разговоров 1→2→3→_none→сброс счётчика;
//  4. drawKapt собирает карточки строго по порогам присутствия;
//  5. портрет над диалогом;
//  6. таблица DARK_STAGES и границы darkStage();
//  7. isNight/nightMult при dayT внутри и вне ночного окна (с учётом модulo);
//  8. nightMult в perClick/perSec (×1,25 ночью, ×1 днём);
//  9. тик Тьмы: рост ночью, затухание днём, кап 100 → пробуждение, пульс блокирует;
// 10. тикер времени суток: индикатор и класс body.night;
// 11. commitShift сбрасывает dayT (и shift), начисляет рубли;
// 12. DIALOGS.night существует и говорит Петрович.
// 13. артефакты 0.0.19: таблица, комплекты, дроп, продажа, покупатель.
// 14. ворота и концовки 0.0.20: wakes, выбор по sold, титры, newRun, мета.
const fs = require("fs"), vm = require("vm"), path = require("path");
const DIR = __dirname;

let pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; console.log("  ok  " + name); } else { fail++; console.log("FAIL  " + name); } }

// ---- заглушки DOM ----
function elemStub(id) {
  const e = {
    id, children: [], style: { setProperty() {}, borderColor: "", color: "" },
    hidden: false, innerHTML: "", textContent: "", onclick: null, src: "", alt: "",
    appendChild(c) { this.children.push(c); return c; },
  };
  Object.defineProperty(e, "innerHTML", {
    get() { return this._html || ""; },
    set(v) { this._html = v; if (v === "") this.children = []; },
  });
  return e;
}
const elems = {};
const documentStub = {
  visibilityState: "visible",
  body: { classList: { _s: new Set(), toggle(c, f) { if (f === undefined) f = !this._s.has(c); f ? this._s.add(c) : this._s.delete(c); return f; } } },
  getElementById(id) { return elems[id] || (elems[id] = elemStub(id)); },
  createElement() { return elemStub("anon"); },
};
// ---- заглушки игры ----
const everyFns = [];
const sandbox = {
  console, document: documentStub, performance: { now: () => Date.now() },
  noMotion: true, MAXN: 1e12,
  S: { total: 0, gems: 0, over: false, flags: {}, own: {},
       q: { streak: 0, lives: 3, quota: 100, left: 300 },
       rub: 0, perm: {}, skillCh: {}, skillCd: {}, basement: false,
       dayT: 0, shift: 0, dark: 0, heartFeeds: 0, hOff: false,
       meta: { runs: 0, ends: [false, false, false], kapt: {} } },
  Q: { LIVES: 3 },
  dlog() {}, render() {}, save() {}, showToast() {}, note() {},
  setTimeout() { return 0; }, clearTimeout() {},
  every(ms, fn) { everyFns.push(fn); return everyFns.length; },
  stopEvery() {}, rnd(a, b) { return a; }, buff() {},
  // fmt-заглушки (config.js не грузим)
  fmt: n => String(n), fmtD: n => String(n), fmtT: s => s + "с",
  setText(el, t) { if (el && el.textContent !== t) el.textContent = t; },
  // системы, которых нет в песочнице (horror/bonuses/hazards/navigation/shop)
  scare() {}, clearHorror() {}, clearBonus() {}, clearHaz() {},
  refreshRooms() {}, fade() {}, hrTog() {},
  immuneUntil: 0, quietUntil: 0, nextHrAt: 0, frenzy: false,
  hz: null, hr: null, bn: null,
  hzMults: () => true, hzClick: () => 1, hzAuto: () => 1, buffMult: () => 1,
  UPS: [], MULT: 2, RUB_PER_10MIN: 100,
  // el — копия реализации из config.js (через createElement нашего стаба)
  el(tag, cls, txt) {
    const d = documentStub.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = txt;
    return d;
  },
  flagOn(k) { return !!(sandbox.S.flags && sandbox.S.flags[k]); },
};
vm.createContext(sandbox);

for (const f of ["js/data/faces.js", "js/data/artifacts.js", "js/data/upgrades.js", "js/data/dialogs.js", // data — строго до потребителей
                 "js/systems/petrovich.js", "js/systems/basement.js", "js/systems/shifts.js", "js/systems/economy.js",
                 "js/systems/artifacts.js", "js/systems/endings.js"])
  vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sandbox, { filename: f });

const get = (expr) => vm.runInContext(expr, sandbox);

// ---- 1. покрытие портретами ----
console.log("\n[1] Портреты: каждый говорящий покрыт PERSONAS/FACES");
const whoList = get(`(() => { const s = new Set();
  for (const [id, d] of Object.entries(DIALOGS))
    for (const [k, n] of Object.entries(d.nodes)) if (n.who) s.add(n.who);
  return [...s]; })()`);
console.log("  говорящие: " + whoList.join(", "));
let covered = true;
for (const who of whoList) {
  const p = get(`PERSONAS[${JSON.stringify(who)}]`);
  const face = p && get(`FACES[${JSON.stringify(p.face)}]`);
  const good = !!(p && typeof face === "string" && face.startsWith("<svg") && face.includes("</svg>"));
  if (!good) covered = false;
  ok(good, `${who} → PERSONAS + FACES (SVG)`);
}
ok(covered, "все говорящие покрыты");

// ---- 2. целостность TALKS ----
console.log("\n[2] TALKS: диалоги существуют, палитры на месте");
const talkIds = get("Object.keys(TALKS)");
ok(talkIds.join(",") === "petr,sem,len,zhen", "состав NPC: petr, sem, len, zhen");
for (const id of talkIds) {
  const t = get(`TALKS[${JSON.stringify(id)}]`);
  const p = get(`PERSONAS[${JSON.stringify(t.name)}]`);
  ok(!!p, `${t.name}: PERSONAS есть`);
  ok(!!(p && get(`FACES[${JSON.stringify(p.face)}]`)), `${t.name}: портрет в FACES есть`);
  ok(t.dlg.length >= 3, `${t.name}: темы разговоров (${t.dlg.length})`);
  let allExist = true, startOk = true;
  for (const dlgId of t.dlg.concat(["talk_" + id + "_none"])) {
    const d = get(`DIALOGS[${JSON.stringify(dlgId)}]`);
    if (!d) allExist = false;
    else if (!d.nodes[d.start]) startOk = false;
  }
  ok(allExist, `${t.name}: talk_* и talk_*_none есть в DIALOGS`);
  ok(startOk, `${t.name}: у всех диалогов есть стартовый узел`);
}

// ---- 3. ротация разговоров ----
console.log("\n[3] Ротация: 1 → 2 → 3 → «новостей нет» → сброс");
sandbox.S.flags = {}; // чистые флаги
get(`endDialog()`); // гасим активный диалог, если остался
const run = get("startTalk");
const dlgId = () => get("DLG.id");
const counter = (id) => sandbox.S.flags["talk_" + id] | 0;
const expect = (id, wantDlg, wantCnt, label) => {
  run(id);
  ok(dlgId() === wantDlg && counter(id) === wantCnt, `${label}: ${dlgId()} (счётчик ${counter(id)})`);
  get("endDialog()");
};
expect("petr", "talk_petr_1", 1, "первый разговор");
expect("petr", "talk_petr_2", 2, "второй разговор");
expect("petr", "talk_petr_3", 3, "третий разговор");
expect("petr", "talk_petr_none", 0, "четвёртый — «новостей нет», счётчик сброшен");
expect("petr", "talk_petr_1", 1, "пятый — круг пошёл заново");

// разговор не стартует, если диалог уже активен
run("petr"); // счётчик станет 2
const dlgDuring = dlgId(), cntDuring = counter("petr");
run("petr"); // попытка во время активного
ok(dlgId() === dlgDuring && counter("petr") === cntDuring, "повторный startTalk во время диалога — игнор");
get("endDialog()");

// ---- 4. пороги присутствия в каптёрке ----
console.log("\n[4] drawKapt: состав карточек по прогрессу");
const kapt = elems["kapt"];
const setProgress = (total, streak) => { sandbox.S.total = total; sandbox.S.q.streak = streak; };
const drawCount = () => { get("drawKapt()"); return kapt.children.length; };
ok(kapt, "элемент #kapt найден");
setProgress(0, 0);    ok(drawCount() === 1, "0 деталей, 0 серии → 1 карточка (Петрович)");
setProgress(0, 1);    ok(drawCount() === 2, "первая выплаченная квота → +Семёныч (2)");
setProgress(10000, 1); ok(drawCount() === 3, "10 000 суммарных → +Лёня (3)");
setProgress(50000, 1); ok(drawCount() === 4, "50 000 суммарных → +Женя (4)");
// 0.0.20: встреченное лицо остаётся в мете — после сброса прогресса Женя не исчезает
setProgress(10000, 1); ok(drawCount() === 4, "сброс прогресса → Женя осталась (мета каптёрки)");
// палитра на карточке = акцент персоны
const firstCard = kapt.children[0];
ok(firstCard.style.borderColor && firstCard.children.length === 3, "карточка: рамка в цвете персоны + 3 элемента (фото/инфо/кнопка)");

// ---- 5. портрет в диалоговом окне ----
console.log("\n[5] Портрет над диалогом");
run("petr");
const faceBox = elems["dlgface"];
ok(faceBox.hidden === false && (faceBox._html || "").startsWith("<svg"),
   "у Петровича портрет показан и это SVG");
ok(elems["dlgwho"].style.color === get(`PERSONAS["Петрович"].accent`), "имя окрашено в акцент персоны");
get("endDialog()");
// неизвестный говорящий слоя 3: узел с who "???" получает силуэт shadow.
// Сюжетных диалогов с «???» пока нет — добавляем тестовый узел в песочнице.
get(`DIALOGS.__t_shadow = {start:"a", nodes:{a:{who:"???", text:"…", next:"b"}, b:{text:"(голос без лица)"}}}`);
get(`startDialog("__t_shadow")`);
const shadowFace = get(`FACES[PERSONAS["???"].face]`);
const shadowMark = shadowFace.slice(60, 110); // фрагмент разметки капюшона — однозначная метка
ok(faceBox.hidden === false && (faceBox._html || "").includes(shadowMark),
   "«???» показывает силуэт shadow");
ok(elems["dlgwho"].style.color === get(`PERSONAS["???"].accent`), "имя «???» окрашено в его акцент");
// узел без who не меняет говорящего (лицо прежнего персонажа)
get(`showNode("b")`);
ok((faceBox._html || "").includes(shadowMark), "узел без who — портрет прежнего говорящего");
get("endDialog()");

// ═══ 0.0.18: ночная смена и стадии Тьмы ═══
// Порядок важен: commitShift ([11]) пересоздаёт объект S — идёт в конце секций, зависимых от S.

// ---- 6. таблица DARK_STAGES и границы darkStage() ----
console.log("\n[6] DARK_STAGES: таблица и границы стадий");
ok(get("DARK_STAGES.length") === 4, "четыре стадии");
ok(get(`DARK_STAGES.map(s => s.name).join(",")`) === "Тихо,Неспокойно,Тревога,Бездна", "имена: Тихо/Неспокойно/Тревога/Бездна");
ok(get(`DARK_STAGES.map(s => s.max).join(",")`) === "20,50,80,100", "пороги max: 20/50/80/100");
ok(get(`DARK_STAGES.map(s => s.horMult).join(",")`) === "1,0.9,0.8,0.7", "horMult: 1/0.9/0.8/0.7");
ok(get(`DARK_STAGES.map(s => s.eyesMult).join(",")`) === "1,1,1.25,1.5", "eyesMult: 1/1/1.25/1.5");
ok(get(`DARK_STAGES.map(s => !!s.stuk).join(",")`) === "false,false,false,true", "stuk только у «Бездны»");
const stageAt = d => { sandbox.S.dark = d; return get("darkStage().name"); };
const stageCases = [[0,"Тихо"],[19,"Тихо"],[20,"Неспокойно"],[49,"Неспокойно"],[50,"Тревога"],[79,"Тревога"],[80,"Бездна"],[99,"Бездна"],[100,"Бездна"]];
let stagesOk = true;
for (const [d, want] of stageCases) if (stageAt(d) !== want) { stagesOk = false; ok(false, `dark=${d} → ${stageAt(d)}, ожидалось «${want}»`); }
ok(stagesOk, `границы darkStage(): ${stageCases.map(c => c[0] + "→" + c[1]).join(", ")}`);

// ---- 7. isNight/nightMult при dayT внутри и вне ночного окна ----
console.log("\n[7] Суточный цикл: isNight/nightMult");
// сутки 600 с, ночь — последние 240 с (dayT 360–599), модulo DAY_CYCLE
const cycleCases = [[0,false],[359,false],[360,true],[599,true],[600,false],[601,false],[959,false],[960,true],[1199,true],[1200,false]];
let cycleOk = true;
for (const [t, want] of cycleCases) {
  sandbox.S.dayT = t;
  const got = get("isNight()");
  const m = get("nightMult()");
  if (got !== want || m !== (want ? 1.25 : 1)) { cycleOk = false; ok(false, `dayT=${t} → isNight=${got}, nightMult=${m} (ожидалось ${want}/${want ? 1.25 : 1})`); }
}
ok(cycleOk, `isNight/nightMult: ${cycleCases.map(c => c[0] + "→" + (c[1] ? "ночь×1.25" : "день×1")).join(", ")}`);

// ---- 8. nightMult в perClick/perSec ----
console.log("\n[8] Добыча: nightMult в perClick/perSec");
// UPS — настоящий const из js/data/upgrades.js (0.0.27); финальные значения pick/drone задают
// таблицы WORKSHOP/AUTOMATION (0.86 за клик / 0.92 в секунду). Сравнение с погрешностью.
sandbox.S.own = { pick: 1, drone: 1 };
get("invalidateCache()");
const near = (a, b) => Math.abs(a - b) < 1e-9;
sandbox.S.dayT = 100; // день
ok(near(get("perClick()"), 1.86) && near(get("perSec()"), 0.92), "день: perClick 1.86, perSec 0.92 (без ночного множителя)");
sandbox.S.dayT = 500; // ночь
ok(near(get("perClick()"), 1.86 * 1.25) && near(get("perSec()"), 0.92 * 1.25), "ночь: perClick ×1.25, perSec ×1.25");

// ---- 9. тик Тьмы: рост/затухание/пробуждение/пульс ----
console.log("\n[9] Тик Тьмы (every 10 с): рост ночью, затухание днём, кап 100, пульс");
// находим тик Тьмы среди зарегистрированных таймеров: единственный, кто меняет S.dark
const findDarkTick = () => {
  for (const fn of everyFns) {
    const keep = { dark: sandbox.S.dark, dayT: sandbox.S.dayT, basement: sandbox.S.basement, over: sandbox.S.over, hOff: sandbox.S.hOff, total: sandbox.S.total };
    sandbox.S.dark = 50; sandbox.S.dayT = 500; sandbox.S.basement = true; sandbox.S.over = false; sandbox.S.hOff = true; sandbox.S.total = 0;
    delete sandbox.S.flags.dlgQueue;
    let changed = false;
    try { fn(); changed = sandbox.S.dark === 51; } catch (e) {}
    Object.assign(sandbox.S, keep);
    if (changed) return fn;
  }
  return null;
};
const darkTick = findDarkTick();
ok(!!darkTick, "тик Тьмы найден среди таймеров");
const runDark = (dark, dayT, basement) => {
  sandbox.S.dark = dark; sandbox.S.dayT = dayT; sandbox.S.basement = basement; sandbox.S.over = false;
  delete sandbox.S.flags.dlgQueue;
  darkTick();
  return sandbox.S.dark;
};
if (darkTick) {
  ok(runDark(50, 500, true) === 51, "ночь: +1% (50 → 51)");
  ok(runDark(50, 100, true) === 48, "день: −2% (50 → 48), затухание не подавлено");
  ok(runDark(50, 500, false) === 50, "без подвала: Тьма не меняется");
  sandbox.S.gems = 1000;
  ok(runDark(99, 500, true) === 18 && sandbox.S.gems === 800, "100%: пробуждение — Тьма сброшена до 18, −20% деталей (1000 → 800)");
  // пульс блокирует и рост, и затухание
  sandbox.S.basement = true; sandbox.S.over = false; sandbox.S.gems = 1e6; sandbox.S.heartFeeds = 0;
  sandbox.S.dark = 50; sandbox.S.dayT = 100;
  get("feedHeart()"); // пульс +60 с, Тьма +18
  delete sandbox.S.flags.dlgQueue;
  get("endDialog()"); // feedHeart ставил «heart» в очередь — гасим
  ok(sandbox.S.dark === 68, "кормление: Тьма 50 → 68 (+18), пульс активен");
  darkTick();
  ok(sandbox.S.dark === 68, "пока пульс — тик Тьмы не меняет её (68)");
}

// ---- 10. тикер времени суток: индикатор и body.night ----
console.log("\n[10] Индикатор #daynight и оверлей body.night");
const daynightFn = everyFns.find(fn => {
  try { sandbox.S.dayT = 100; sandbox.S.over = false; fn(); return (elems["daynight"].textContent || "").includes("День"); }
  catch (e) { return false; }
});
ok(!!daynightFn, "тикер времени суток найден");
if (daynightFn) {
  sandbox.S.flags.q_night = true; // nightFall не должен дёргать диалог в тесте
  sandbox.S.dayT = 100; daynightFn();
  ok((elems["daynight"].textContent || "").includes("День"), "день: индикатор «День…»");
  ok(!documentStub.body.classList._s.has("night"), "день: класс body.night снят");
  sandbox.S.dayT = 500; daynightFn();
  ok((elems["daynight"].textContent || "").includes("Ночь"), "ночь: индикатор «Ночь…»");
  ok(documentStub.body.classList._s.has("night"), "ночь: body.night включён (оверлей)");
}

// ---- 11. commitShift: сброс dayT/shift, начисление рублей ----
console.log("\n[11] commitShift: новая смена");
sandbox.afterReset = () => {}; // тяжёлые соседи не грузим
sandbox.openShift = () => {};
sandbox.S.dayT = 555; sandbox.S.shift = 600; sandbox.S.rub = 0;
sandbox.S.perm = {}; sandbox.S.skillCh = {}; sandbox.S.skillCd = {}; sandbox.S.flags = {};
sandbox.S.hOff = false; sandbox.S.over = false;
get("commitShift()");
ok(sandbox.S.dayT === 0, "dayT сброшен до 0 (суточный цикл начинается заново)");
ok(sandbox.S.shift === 0, "shift сброшен до 0");
ok(sandbox.S.rub === 100, "рубли начислены: 600 с → 100 ₽");

// ---- 12. DIALOGS.night ----
console.log("\n[12] Диалог «night»");
const nightDlg = get("DIALOGS.night");
ok(!!nightDlg && !!nightDlg.nodes[nightDlg.start], "DIALOGS.night существует, стартовый узел на месте");
ok(nightDlg && nightDlg.nodes.n1.who === "Петрович", "говорит Петрович");
ok(nightDlg && nightDlg.nodes.n1.choices.length === 2, "два варианта ответа");

// ═══ 0.0.19: артефакты и Безымянный покупатель ═══
console.log("\n[13] Артефакты: таблица, комплекты, дроп, продажа, покупатель");
const arts = get("ARTIFACTS");
ok(arts.length === 6, "шесть артефактов");
ok(get(`ARTIFACTS.filter(a => a.set === "valera").length`) === 3 && get(`ARTIFACTS.filter(a => a.set === "gudok").length`) === 3, "два комплекта по три");
ok(arts.every(a => a.price >= 30 && a.price <= 80), "цены в диапазоне 30–80 ₽");
sandbox.drawArtshelf = () => {}; // UI-отрисовку полки не грузим
// совместимость: в сейве до 0.0.19 полей нет — множители 1
delete sandbox.S.art;
ok(get("artifactMult()") === 1 && get("nightGrowthMult()") === 1, "без коллекции множители = 1 (сейв до 0.0.19)");
sandbox.S.art = {}; sandbox.S.sold = 0; sandbox.S.rub = 0;
// комплект «Счёт Валеры» → ×1.1, продаже любого из трёх бонус пропадает
get(`["gear","scratch","chips"].forEach(grantArt)`);
ok(get("artifactMult()") === 1.1, "полный «Счёт Валеры»: добыча ×1.1");
sandbox.S.buyerAt = Date.now() - 5000; // покупатель стоит в каптёрке
get(`sellArtifact("chips")`);
ok(get("artifactMult()") === 1, "продал часть комплекта — бонус пропал");
ok(sandbox.S.rub === 60 && sandbox.S.sold === 1, "продажа: +60 ₽, тайный счёт sold = 1");
// «Шестой гудок» → ночной рост Тьмы ×0.8
get(`["pipe","valve","token"].forEach(grantArt)`);
ok(get("nightGrowthMult()") === 0.8, "полный «Шестой гудок»: ночной рост ×0.8");
// дроп: подвальные только на стадии «Бездна», ночью ×2, дубли не падают
sandbox.S.art = {};
sandbox.S.dayT = 500; // ночь
sandbox.S.dark = 90;  // Бездна
for (let i = 0; i < 500; i++) get(`maybeDropArtifact("подвал")`);
const dropped = Object.keys(sandbox.S.art);
ok(dropped.length > 0 && dropped.length <= 3, "на «Бездне» подвальные падают (за 500 попыток)");
ok(dropped.every(id => get(`ARTIFACTS.find(a => a.id === ${JSON.stringify(id)}).set`) === "gudok"), "падают только «гудковские»");
sandbox.S.art = {}; sandbox.S.dark = 10; // Тихо
for (let i = 0; i < 300; i++) get(`maybeDropArtifact("подвал")`);
ok(Object.keys(sandbox.S.art).length === 0, "ниже «Бездны» подвальные не падают (300 попыток)");
get(`ARTIFACTS.forEach(a => S.art[a.id] = true)`); // полная коллекция
let anyNew = false;
for (let i = 0; i < 200; i++) if (get(`maybeDropArtifact("цех")`)) anyNew = true;
ok(!anyNew, "полная коллекция: дропа нет (дубли исключены)");
// покупатель: окно визита 60 с
const now = Date.now();
sandbox.S.buyerAt = now - 5000;
ok(get(`buyerHere(${now - 4000})`) === true, "визит активен в первые 60 с");
ok(get(`buyerHere(${now - 120000})`) === false, "после 60 с покупатель ушёл");
sandbox.S.buyerAt = now + 60000;
ok(get(`buyerHere(${now})`) === false, "до визита покупателя нет");
sandbox.S.buyerAt = 0;
ok(get("buyerHere()") === false, "без buyerAt покупателя нет");
// продажа без покупателя запрещена
get(`ARTIFACTS.forEach(a => delete S.art[a.id]); S.art["gear"] = true; S.rub = 0; S.sold = 0`);
sandbox.S.buyerAt = now + 600000; // он ещё не пришёл
get(`sellArtifact("gear")`);
ok(sandbox.S.rub === 0 && sandbox.S.sold === 0 && sandbox.S.art.gear === true, "продать без покупателя нельзя");
// диалоги 0.0.19
ok(!!get("DIALOGS.talk_sem_4") && !!get("DIALOGS.talk_zhen_4"), "разговоры Семёныча и Жени добавлены");
ok(get(`TALKS.sem.dlg.includes("talk_sem_4")`) && get(`TALKS.zhen.dlg.includes("talk_zhen_4")`), "включены в ротацию TALKS");
ok(get(`DIALOGS.talk_zhen_4.nodes.n1.text`).includes("продал"), "Женя намекает на проданное (тайный счёт)");

// РЕГРЕССИЯ 0.0.19: sanitize() чистил S.art по ключам массива ARTIFACTS (ARTIFACTS["gear"] — всегда
// undefined) и стирал ВСЮ коллекцию при загрузке. Фикс: some(a => a.id === k). Проверяем в отдельной
// песочнице: state.js объявляет S через let и перекрыл бы глобал основной песочницы.
console.log("  --- sanitize (отдельная песочница: state.js + data/artifacts.js)");
const sandbox2 = { console, localStorage: { getItem: () => null, setItem() {} }, KEY: "crystal-clicker-v1", MAXN: 1e12 };
vm.createContext(sandbox2);
for (const f of ["js/data/artifacts.js", "js/core/state.js"])
  vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sandbox2, { filename: f });
const get2 = expr => vm.runInContext(expr, sandbox2);
get2(`S.art = { gear: true, pipe: true, fake_rogue: true }; S.sold = 5; S.buyerAt = 123; sanitize();`);
ok(get2("JSON.stringify(S.art)") === JSON.stringify({ gear: true, pipe: true}),
   "S.art: остаются только настоящие id (gear, pipe), fake_rogue выкинут");
ok(get2("S.sold") === 5 && get2("S.buyerAt") === 123, "sold/buyerAt не тронуты");
get2(`S.art = null; S.sold = -3; S.buyerAt = NaN; sanitize();`);
ok(get2("JSON.stringify(S.art)") === "{}" && get2("S.sold") === 0 && get2("S.buyerAt") === 0,
   "битый сейв: art = {}, sold = 0, buyerAt = 0 (как раньше)");

// ═══ 0.0.20: ворота подвала и три концовки ═══
console.log("\n[14] Врата: wakes, концовки по sold, титры, newRun, мета");
sandbox.S.meta = {runs: 0, ends: [false, false, false], kapt: {}};
sandbox.clearHaz = () => {}; // newRun зовёт afterReset → clearHaz/clearHorror (hazards/horror не грузим)
sandbox.clearHorror = () => {};
// выбор концовки по тайному счёту продаж
const endCases = [[0, "noname"], [1, "noname"], [2, "valera"], [4, "valera"], [5, "gudok"], [9, "gudok"]];
let endOk = true;
for (const [sold, want] of endCases) { sandbox.S.sold = sold; if (get("endType()") !== want) { endOk = false; ok(false, `sold=${sold} → ${get("endType()")}, ожидалось ${want}`); } }
ok(endOk, `endType по sold: ${endCases.map(c => c[0] + "→" + c[1]).join(", ")}`);
// тексты титров: якорные фразы трёх тайн
ok(get(`ENDINGS.noname.text.join(" ").includes("Твоим.")`), "«Безымянный»: текст на месте («Твоим.»)");
ok(get(`ENDINGS.valera.text.join(" ").includes("Валера остался в ней")`), "«Счёт Валеры»: текст на месте");
ok(get(`ENDINGS.gudok.text.join(" ").includes("Тьма смотрит на тебя")`), "«Шестой гудок»: текст на месте");
// счётчик пробуждений растёт
sandbox.S.wakes = 1; sandbox.S.gems = 1000; sandbox.S.over = false;
get("awaken()");
ok(sandbox.S.wakes === 2 && sandbox.S.over === false, "awaken: wakes 1 → 2, забег продолжается");
// 5-е пробуждение открывает врата
sandbox.S.wakes = 4; sandbox.S.sold = 0; sandbox.S.gems = 1000;
get("awaken()");
ok(sandbox.S.wakes === 5 && sandbox.S.over === true && sandbox.S.ended === "noname", "5-е пробуждение: S.over, концовка «noname» (sold 0)");
ok(sandbox.S.meta.ends[0] === true && sandbox.S.meta.runs === 1, "мета: тайна записана, забег засчитан");
// повторная концовка того же типа счётчик тайн не растит
sandbox.S.meta.ends = [true, true, true];
const runsBefore = sandbox.S.meta.runs;
get("endRun()");
ok(get("S.meta.ends.filter(Boolean).length") === 3 && sandbox.S.meta.runs === runsBefore + 1, "повтор: тайн всё ещё 3/3, забег прибавился");
// newRun: цикл сброшен, мета сохранилась
sandbox.S.over = true; sandbox.S.ended = "gudok";
sandbox.S.gems = 777; sandbox.S.total = 888; sandbox.S.own = { t: 2 }; sandbox.S.q = {quota: 5, left: 5, lives: 3, t0: 0, streak: 2};
sandbox.S.dark = 40; sandbox.S.heartFeeds = 3; sandbox.S.basement = true;
sandbox.S.rub = 50; sandbox.S.sold = 3; sandbox.S.wakes = 4; sandbox.S.shift = 100; sandbox.S.dayT = 200;
sandbox.S.perm = { account: 1 }; sandbox.S.art = { gear: true };
sandbox.S.meta.kapt = { zhen: true }; sandbox.S.flags = { seen_welcome: true, q_night: true, talk_petr: 2, dlgQueue: "x", art_quota3: true };
get("newRun()");
const S2 = sandbox.S;
ok(S2.over === false && !S2.ended, "newRun: S.over === false, S.ended сброшен");
ok(S2.gems === 0 && S2.total === 0 && JSON.stringify(S2.own) === "{}" && !S2.q, "newRun: детали/улучшения/квота сброшены");
ok(!S2.dark && !S2.heartFeeds && !S2.basement, "newRun: Тьма, кормления, подвал сброшены");
ok(S2.rub === 0 && S2.sold === 0 && S2.wakes === 0 && !S2.shift && !S2.dayT, "newRun: рубли/sold/wakes/смена/сутки сброшены");
ok(S2.perm.account === 1 && S2.art.gear === true, "newRun: владение навыками и коллекция остались");
ok(S2.meta.ends[0] === true && S2.meta.kapt.zhen === true, "newRun: мета (тайны, лица каптёрки) сохранилась");
ok(S2.flags.seen_welcome === true && S2.flags.q_night === true && !S2.flags.talk_petr && !S2.flags.dlgQueue && !S2.flags.art_quota3,
   "newRun: seen_*/q_* перенесены, talk_*/dlgQueue/art_quota3 сброшены");
ok(S2.skillCh.account === 2, "newRun: заряды навыков пересчитаны по уровню (account: 2 заряда)");
// лица каптёрки после сброса: мета держит, синхронизация догоняет
ok(get("TALKS.zhen.when()") === true, "после newRun Женя на месте (meta.kapt.zhen)");
ok(get("TALKS.sem.when()") === false, "Семёныч не виден — порог ещё не встречен в этом забеге");
sandbox.S.total = 60000;
get("drawKapt()");
ok(sandbox.S.meta.kapt.len === true && sandbox.S.meta.kapt.zhen === true, "drawKapt: живой порог (total 60000) записан в мету");
sandbox.S.total = 0;
ok(get("TALKS.len.when()") === true, "после сброса total Лёня остаётся (мета)");

// sanitize меты и wakes — отдельная песочница (state.js нельзя грузить в основную)
console.log("  --- sanitize меты (отдельная песочница: artifacts → state → endings)");
const sandbox3 = { console, localStorage: { getItem: () => null, setItem() {} }, KEY: "crystal-clicker-v1", MAXN: 1e12,
  every() {}, dlog() {}, save() {}, showToast() {}, note() {}, render() {}, setText() {},
  el() { return { textContent: "", appendChild() {} }; },
  document: { getElementById() { return { textContent: "", hidden: false, onclick: null, appendChild() {} }; } } };
vm.createContext(sandbox3);
for (const f of ["js/data/artifacts.js", "js/core/state.js"])
  vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sandbox3, { filename: f });
const get3 = expr => vm.runInContext(expr, sandbox3);
ok(get3("S.wakes") === 0 && get3("JSON.stringify(S.meta.ends)") === "[false,false,false]" && get3("S.meta.runs") === 0,
   "сейв без полей 0.0.20: wakes 0, мета по умолчанию");
get3(`S.wakes = -2; S.meta = {runs: NaN, ends: "бито", kapt: null}; S.ended = 123; sanitize();`);
ok(get3("S.wakes") === 0 && get3("S.meta.runs") === 0 && get3("JSON.stringify(S.meta.ends)") === "[false,false,false]" && get3("JSON.stringify(S.meta.kapt)") === "{}",
   "битая мета/wakes → дефолты");
ok(get3("S.ended") === 0, "S.ended не строка → сброшен");
get3(`S.ended = "gudok"; sanitize();`);
ok(get3("S.ended") === "gudok", "валидный ключ концовки — сохраняется");
get3(`S.ended = "rogue";`);
vm.runInContext(fs.readFileSync(path.join(DIR, "js/systems/endings.js"), "utf8"), sandbox3, { filename: "js/systems/endings.js" });
ok(get3("S.ended") === 0, "неизвестный ключ концовки роняется при загрузке endings.js");
// РЕГРЕССИЯ 0.0.23: кнопка Debug «начать заново — стереть всё» заменяла S на голый объект
// без меты — падала пересборка карточек каптёрки (S.meta.kapt) и замирал игровой цикл.
// Фикс: sanitize() сразу после замены состояния. Голый объект + sanitize = мета и поля на месте.
get3("S = {gems: 100, total: 50, own: {}}; sanitize();");
ok(get3("!!S.meta && S.meta.ends.length === 3 && S.wakes === 0 && !!S.art && !!S.skillCh"),
   "голый объект + sanitize(): мета (ends[3]), wakes, art, заряды — на месте");

// ═══ 0.0.21: «Каптёрка» и ночные лампы ═══
console.log("\n[15] Каптёрка: переименование и ночное свечение");
const src = f => fs.readFileSync(path.join(DIR, f), "utf8");
for (const f of ["index.html", "js/data/rooms.js", "js/systems/petrovich.js", "README.md", "WORKFLOW.md"])
  ok(!/капёрк/i.test(src(f)), `${f}: «капёрк» не встречается`);
const html21 = src("index.html");
ok((html21.match(/class="lampglow/g) || []).length === 5, "index.html: ровно 5 кругов .lampglow");
const css21 = src("css/effects.css");
ok(css21.includes("body.night .lampglow") && css21.includes("@keyframes lampflick"), "effects.css: body.night для .lampglow + мерцание");
const bgBFrag = html21.slice(html21.indexOf('id="bgB"'), html21.indexOf('id="bgD"'));
ok(!bgBFrag.includes("lampglow"), "подвал (bgB): свечение отсутствует");

// ═══ 0.0.22: синтаксис всех JS ═══
// Профилактика бага 0.0.20–0.0.21: «seen_*/q_*» в комментарии-журнале закрыла блоковый
// комментарий раньше времени — main.js не выполнялся, а vm-песочницы test.js его не грузили.
// Теперь КАЖДЫЙ .js компилируется (без выполнения) — ложное закрытие комментария = красный тест.
console.log("\n[16] Синтаксис всех JS: компиляция каждого файла (без выполнения)");
function walkJs(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory() && e.name !== "node_modules" && e.name !== ".git") out.push(...walkJs(p));
    else if (e.isFile() && e.name.endsWith(".js")) out.push(p);
  }
  return out;
}
const jsFiles = walkJs(DIR).filter(p => !p.endsWith("test.js")); // test.js — сам тест, его гоняет node
for (const f of jsFiles) {
  let good = true;
  try { new vm.Script(fs.readFileSync(f, "utf8"), { filename: f }); } catch (e) { good = false; }
  ok(good, path.relative(DIR, f) + ": синтаксис чист");
}

// ═══ 0.0.24: страж версий ═══
// GAME_VERSION (js/data/config.js) — единственный источник истины. Секция читает его регуляркой
// и требует ту же версию в README, WORKFLOW.md и шапке index.html: забыл обновить документ при
// бампе — тест красный (было: README 0.0.17, WORKFLOW 0.0.20 при живой игре 0.0.23).
console.log("\n[17] Версии синхронизированы: GAME_VERSION — источник истины");
const ver = (src("js/data/config.js").match(/GAME_VERSION = "([0-9.]+)"/) || [])[1];
ok(!!ver, "GAME_VERSION прочитан из js/data/config.js: " + ver);
for (const f of ["README.md", "WORKFLOW.md", "index.html"])
  ok(src(f).includes(ver), `${f} содержит версию ${ver}`);

console.log(`\nИТОГ: ${pass} ok, ${fail} fail`);
process.exit(fail ? 1 : 0);
