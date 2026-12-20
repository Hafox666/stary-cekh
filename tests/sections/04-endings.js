/* 04-endings.js — секция [14]: ворота подвала и три концовки (0.0.20):
   wakes, выбор концовки по sold, титры, newRun, мета, лица каптёрки;
   + песочница sandbox3 (sanitize меты, регрессия 0.0.23 «голый объект»). */

module.exports = function run(H) {
  const { fs, vm, path, DIR, get, ok, sandbox } = H;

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
  const sandbox3 = { console, localStorage: { getItem: () => null, setItem() {} }, KEY: "crystal-clicker-v1", MAXN: 1e12, GAME_VERSION: "test",
    every() {}, dlog() {}, save() {}, showToast() {}, note() {}, render() {}, setText() {},
    el() { return { textContent: "", appendChild() {} }; },
    document: { getElementById() { return { textContent: "", hidden: false, onclick: null, appendChild() {} }; } } };
  vm.createContext(sandbox3);
  for (const f of ["js/data/artifacts.js", "js/data/save.js", "js/core/state.js"])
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
};
