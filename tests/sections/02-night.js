/* 02-night.js — секции [6]–[12]: ночная смена и стадии Тьмы (0.0.18):
   DARK_STAGES и границы, суточный цикл, nightMult в добыче, тик Тьмы,
   индикатор daynight, commitShift, диалог «night». */

module.exports = function run(H) {
  const { get, ok, sandbox, elems, documentStub, everyFns } = H;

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

  // ---- 9. тик Тьмы (every 10 с): рост/затухание/пробуждение/пульс ----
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
};
