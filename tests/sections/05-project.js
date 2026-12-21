/* 05-project.js — секции [15]–[17]: текстовые инварианты проекта:
   каптёрка и ночные лампы (0.0.21), синтаксис всех игровых JS (0.0.22),
   страж версий (0.0.24). */

module.exports = function run(H) {
  const { fs, vm, path, ok, src, walkJs, DIR } = H;

  // ═══ 0.0.21: «Каптёрка» и ночные лампы ═══
  console.log("\n[15] Каптёрка: переименование и ночное свечение");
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
  // Теперь КАЖДЫЙ игровой .js компилируется (без выполнения) — ложное закрытие = красный тест.
  console.log("\n[16] Синтаксис всех JS: компиляция каждого файла (без выполнения)");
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

  // ═══ 0.0.31: мобильная вёрстка — safe-area и зоны касания ═══
  console.log("\n[19] Мобильная вёрстка: safe-area и зоны касания");
  const mainCss = src("css/main.css");
  ok((mainCss.match(/env\(safe-area-inset-bottom/g) || []).length >= 3, "main.css: env(safe-area-inset-bottom) ≥ 3 раз");
  ok((mainCss.match(/env\(safe-area-inset-top/g) || []).length >= 1, "main.css: env(safe-area-inset-top) ≥ 1 раз");
  ok((mainCss.match(/touch-action:manipulation/g) || []).length >= 4, "main.css: touch-action:manipulation ≥ 4 раз");
  ok(src("index.html").includes("viewport-fit=cover"), "index.html: viewport-fit=cover");
  ok(src("css/effects.css").includes("touch-action:none"), "effects.css: touch-action:none (drag-зоны хазардов)");
  const fxNight = src("css/effects.css"), nfxRule = fxNight.slice(fxNight.indexOf(".nightfx{"), fxNight.indexOf("body.night .nightfx"));
  ok(nfxRule.includes("mask-image") && nfxRule.includes("-webkit-mask-image"), "effects.css: mask-image и -webkit-mask-image в правиле .nightfx");

  // ═══ 0.0.42: усиление инициализации ═══
  const mainSrc = src("js/main.js"), selfSrc = src("js/core/selfcheck.js");
  const loopIdx = mainSrc.indexOf('if (INIT_ERRORS.length === 0) safeStep("игровой цикл", "startGameLoop()")');
  ok(/^window\.__CEKH_INIT_OK = INIT_ERRORS\.length === 0;/m.test(mainSrc) && !/^window\.__CEKH_INIT_OK = true/m.test(mainSrc) &&
     loopIdx > mainSrc.indexOf('safeStep("первый рендер", "render()")'),
     "0.0.42: __CEKH_INIT_OK зависит от пустого INIT_ERRORS, startGameLoop — после первого рендера и только при пустом INIT_ERRORS");
  ok(selfSrc.includes("window.__CEKH_INIT_OK !== true") && selfSrc.includes("initErrorScreen") &&
     selfSrc.includes("Ошибка инициализации — обновите страницу; если не помогает, очистите сохранение.") &&
     !selfSrc.includes("Закрыть и попробовать играть"),
     "0.0.42: selfcheck ловит __CEKH_INIT_OK !== true и показывает блокирующий экран ошибки без кнопки закрытия");
  ok(src("js/systems/petrovich.js").includes('setTimeout(() => { if (!INIT_ERRORS.length) safeStep("приветствие", "firstRun()"); }, 700)'),
     "0.0.42: таймер приветствия firstRun идёт через safeStep и только при пустом INIT_ERRORS");
};
