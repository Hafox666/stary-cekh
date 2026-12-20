/* tests/balance/sim.js — детерминированный симулятор баланса «Старого цеха» (0.0.32).
   Запуск: node tests/balance/sim.js (npm run balance). НЕ входит в test.js (песочница
   гоняет НАСТОЯЩИЙ экономический код целиком и сверяет показатели с tests/balance/baseline.json).

   Песочница vm: реальные economy.js (cost, perClick/perSec, квота, settle, grantAway),
   basement.js (feedHeart, heartCost, пробуждение), shifts.js, data/upgrades.js (UPS, TIERS, MULT),
   upgrades.js (isLocked/UNLOCK_AT) и js/core/game.js (настоящий тик every(0, …) и gameStep).
   ПОРЯДОК: core/game.js загружается ДО systems — в game.js объявлен `const every(...)` и в нём же
   идёт регистрация тиков; загрузка game.js после systems дала бы ReferenceError (TDZ по every).
   Ставлю его на его настоящее место слоя core (как в index.html).

   Часы: fake-clock. В песочнице performance = { now: () => T }, где T — внешняя let-переменная
   драйвера (двигает только драйвер). Тикаем НАСТОЯЩИЙ gameStep(T, false) шагами по 250 мс
   игрового времени (GAME.fps = 60: порог пропуска кадра 1000/60 − 2 ≈ 14.7 мс — не срабатывает).
   Клик игрока — ТОЧНО начисление из обработчика interface.js:
     const g = perClick(); S.gems = Math.min(MAXN, S.gems + g); S.total = Math.min(MAXN, S.total + g);
   gearClick() — только визуал (анимация шестерни), на экономику не влияет и здесь не грузится.
   Покупка улучшения = S.own[id]++ и invalidateCache() (как в магазине; save/render — no-op стабы).
   Math.random в песочнице — mulberry32 с фиксированным сидом (детерминизм).
   Хорроры отключены игровым ползунком S.hOff = true (случайные хорроры не должны качать замеры).
   Всплывшие сюжетные диалоги драйвер закрывает через endDialog() (пауза диалога не стопорит замер).
   Каждый сценарий запускается в СВОЕЙ свежей песочнице (boot(seed)). */

const fs = require("fs"), vm = require("vm"), path = require("path");
const DIR = path.join(__dirname, "..", "..");
const BASELINE_PATH = path.join(__dirname, "baseline.json");

let pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; console.log("  ok  " + name); } else { fail++; console.log("FAIL  " + name); } }

let T = 1000; // fake-clock (мс) — живёт в замыкании драйвера, песочница читает его

function elemStub(id) {
  return {
    id, children: [], style: { setProperty() {} }, hidden: false, textContent: "", innerHTML: "",
    disabled: false, onclick: null, className: "",
    appendChild(c) { this.children.push(c); return c; },
    setAttribute() {}, classList: { add() {}, remove() {}, toggle() {} }
  };
}

function boot(seed) { // свежая песочница (файл-в-файл реальные системы)
  T = 1000; // fake-clock на старт КАЖДОЙ песочницы — иначе lastTick следующего забега унаследует время предыдущего
  const store = new Map(), els = {};
  const documentStub = {
    visibilityState: "visible", hidden: false,
    getElementById(id) { return els[id] || (els[id] = elemStub(id)); },
    createElement(tag) { return elemStub(tag); }, body: { classList: { toggle() {}, add() {}, remove() {} } }
  };
  const sb = {
    console, document: documentStub, performance: { now: () => T },
    S: {gems:0, total:0, own:{}, flags:{}, perm:{}, skillCh:{}, skillCd:{}, hOff:true, meta:{runs:0,ends:[false,false,false],kapt:{}}},
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(String(k), String(v)) },
    MAXN: 1e18, DBG: { speed: 1, frenzy: false }, noMotion: true,
    dlog() {}, note() {}, showToast() {}, render() {}, save() {},
    scare() {}, spawnHorror() {}, clearHorror() {}, clearHaz() {}, clearBonus() {},
    refreshRooms() {}, fade() {}, hrTog() {}, drawGear() {},
    hzMults: () => true, hzClick: () => 1, hzAuto: () => 1, buffMult: () => 1,
    rnd: a => Array.isArray(a) ? a[0] : a,
    hz: null, hr: null, bn: null, immuneUntil: 0, quietUntil: 0, nextHrAt: 0, frenzy: false,
    EVT: { first: [60000, 120000], horror: [100000, 200000], hazard: [60000, 120000] },
    bonusDue: () => false, isNight: () => false,
    fmt: n => Math.floor(n).toLocaleString("ru-RU"), fmtD: n => String(Math.round(n * 10) / 10), fmtT: s => Math.ceil(s) + "с",
    setText(el, t) { if (el.textContent !== t) el.textContent = t; },
    el(tag, cls, txt) { const d = documentStub.createElement(tag); if (cls) d.className = cls; if (txt !== undefined) d.textContent = txt; return d; },
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    addEventListener() {}, innerWidth: 390, innerHeight: 844
  };
  vm.createContext(sb);
  // Math.random — детерминированный mulberry32(seed) внутри песочницы
  vm.runInContext(`
    (function () {
      let a = ${seed} >>> 0;
      Math.random = function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    })();
  `, sb);

  const files = [
    "js/data/rooms.js", "js/data/faces.js", "js/data/artifacts.js", "js/data/upgrades.js", "js/data/dialogs.js",
    "js/core/game.js", // настоящий every/GAME/gameStep — на месте core-слоя ДО systems
    "js/systems/petrovich.js", "js/systems/basement.js", "js/systems/shifts.js",
    "js/systems/economy.js", "js/systems/upgrades.js",
    "js/systems/artifacts.js", "js/systems/endings.js"
  ];
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sb, { filename: f });
  vm.runInContext("S = Object.assign({gems:0, total:0, own:{}, flags:{}, perm:{}, skillCh:{}, skillCd:{}, hOff:true, meta:{runs:0,ends:[false,false,false],kapt:{}}}, S);", sb);
  return expr => vm.runInContext(expr, sb);
}

// Драйвер игрового времени: шаг 250 мс, клики rate/с, жадные покупки (самое дешёвое доступное).
// ВАЖНО: кэш base() НЕ чистим перед сравнением цен — он чистится реальным invalidateCache() при покупке.
function runWorld(ev, { rate = 0, buy = true, maxSec = 1800, onStep = null }) {
  T = 1000;
  ev("gameStep(performance.now(), false)"); // первый кадр инициализирует GAME.last
  let clickCredit = 0;
  for (let t = 0; t < maxSec * 1000; t += 250) {
    T += 250;
    clickCredit += rate * 0.25;
    while (clickCredit >= 1) {
      ev("(() => { const g = perClick(); S.gems = Math.min(MAXN, S.gems + g); S.total = Math.min(MAXN, S.total + g); })()");
      clickCredit -= 1;
    }
    ev("gameStep(performance.now(), false)");
    ev("if (DLG.active) endDialog();");
    if (buy) {
      ev(`(() => {
        const avail = UPS.filter(u => !isLocked(u) && (S.own[u.id] || 0) < (u.max || Infinity)).sort((a, b) => cost(a) - cost(b));
        let guard = 0;
        for (const u of avail) {
          if (guard++ > 200) break;
          const c = cost(u);
          if (S.gems >= c && (S.own[u.id] || 0) < (u.max || Infinity)) { S.gems -= c; S.own[u.id] = (S.own[u.id] || 0) + 1; invalidateCache(); }
        }
      })()`);
    }
    if (onStep) onStep(ev, (t + 250) / 1000);
  }
}

function checkRange(scenName, values, ranges) {
  for (const [k, range] of Object.entries(ranges || {})) {
    const [min, max] = range, v = values[k];
    ok(typeof v === "number" && v >= min && v <= max,
       `${scenName} · ${k} = ${typeof v === "number" ? +v.toFixed(3) : v} в [${min}, ${max}]`);
  }
}

// ───────────── 1. Ленивый игрок ─────────────
function scenario1() {
  const ev = boot(1001);
  const snap = { tFirstQuotaSec: null, firstQuotaOutcome: null, gems5: 0, ps5: 0, gems10: 0, ps10: 0, gems30: 0, ps30: 0, livesEnd: 3 };
  let prevQ = null; const marked = {};
  runWorld(ev, {
    rate: 1 / 3, buy: true, maxSec: 1800,
    onStep: (ev, sec) => {
      if (snap.tFirstQuotaSec === null && ev("S.total >= Q.START")) snap.tFirstQuotaSec = Math.round(sec * 10) / 10;
      const q = ev("S.q && ({lives:S.q.lives, streak:S.q.streak, left:S.q.left})");
      if (q && prevQ && q.left > prevQ.left + 200 && snap.firstQuotaOutcome === null)
        snap.firstQuotaOutcome = q.lives < prevQ.lives ? "срыв" : "выплачено";
      prevQ = q;
      for (const m of [5, 10, 30]) {
        if (sec >= m * 60 && !marked["m" + m]) { marked["m" + m] = true; snap["gems" + m] = Math.round(ev("S.gems")); snap["ps" + m] = +ev("perSec()").toFixed(2); }
      }
    }
  });
  snap.livesEnd = ev("S.q ? S.q.lives : 3");
  return snap;
}

// ───────────── 2. Активный игрок ─────────────
function scenario2() {
  const ev = boot(1002);
  const snap = { basementMin: null, ps10: 0, ps30: 0, ps60: 0, boughtCount: 0, topItemFirstBuyMin: null };
  const marked = {};
  const topId = ev("UPS.reduce((best, u) => u.base > best.base ? u : best, UPS[0]).id");
  const lateExpr = "UPS.filter(u => (u.rank ?? -1) >= 26).reduce((a, u) => a + (S.own[u.id] || 0), 0)";
  let cnt55 = 0, late55 = 0; // факт покупок за последние 5 мин (55–60 мин) — печать в фактуру, не проверка baseline
  runWorld(ev, {
    rate: 3, buy: true, maxSec: 3600,
    onStep: (ev, sec) => {
      if (sec >= 55 * 60 && !marked.m55) { marked.m55 = true; cnt55 = ev("Object.values(S.own).reduce((a, n) => a + n, 0)"); late55 = ev(lateExpr); }
      if (snap.basementMin === null && ev("!!S.basement")) snap.basementMin = Math.round(sec / 60 * 100) / 100;
      if (snap.topItemFirstBuyMin === null && ev(`(S.own[${JSON.stringify(topId)}] || 0) > 0`))
        snap.topItemFirstBuyMin = Math.round(sec / 60 * 100) / 100;
      for (const m of [10, 30, 60])
        if (sec >= m * 60 && !marked["m" + m]) {
          marked["m" + m] = true;
          const ps = ev("perSec()"), pc = ev("perClick()");
          snap["ps" + m] = +ps.toFixed(2);
          snap["pc" + m] = +pc.toFixed(2); // доход за клик
          snap["full" + m] = +(ps + 3 * pc).toFixed(2); // полный доход: автодоход + 3 клика/с × perClick
          snap["tot" + m] = Math.round(ev("S.total"));
        }
    }
  });
  snap.boughtCount = ev("Object.values(S.own).reduce((a, n) => a + n, 0)");
  snap.last5All = snap.boughtCount - cnt55;             // покупок за последние 5 мин (55–60 мин)
  snap.last5Late26 = ev(lateExpr) - late55;             // из них — предметов рангов ≥ 26
  return snap;
}

// ───────────── 3. Офлайн 1 час ─────────────
function scenario3() {
  const ev = boot(1003);
  ev("S.own = {drone: 20, drill: 5}; invalidateCache(); S.total = 50000; S.gems = 5000; qStart();");
  const beforeGems = ev("S.gems"), beforeT0 = ev("S.q.t0"), ps = ev("perSec()");
  ev("grantAway(3600)");
  const gain = ev("S.gems") - beforeGems, shift = ev("S.q.t0") - beforeT0, expected = ps * 3600 * 0.5;
  return { expected, gainErr: Math.abs(gain - expected), t0ShiftErr: Math.abs(shift - expected), gain, ps };
}

// ───────────── 4. Квоты и жизни ─────────────
function scenario4() {
  T = 1000;
  const ev = boot(1004);
  ev("S.gems = 0; qStart();");
  const livesSeq = [ev("S.q.lives")];
  let prevL = livesSeq[0];
  ev("gameStep(performance.now(), false)");
  for (let t = 0; t < 1200 * 1000 && !ev("S.over"); t += 250) {
    T += 250;
    ev("gameStep(performance.now(), false)");
    ev("if (DLG.active) endDialog();");
    const l = ev("S.q ? S.q.lives : 0");
    if (l < prevL) { livesSeq.push(l); prevL = l; }
  }
  // богатый S: ручная выплата вовремя
  const evRich = boot(1005);
  evRich("S.gems = 1e9; S.total = 10000; qStart();");
  const q0 = evRich("S.q.quota");
  evRich("S.total += 200; settle();");
  const q1 = evRich("S.q.quota"), q1Expected = Math.ceil(Math.max(q0 * 1.25, 200 * 0.6));
  return { livesSeq, livesEnd: livesSeq[livesSeq.length - 1], over: ev("S.over"), poorGameOverOk: ev("S.over === true") ? 1 : 0, q1Ratio: +(q1 / q0).toFixed(4), qRuleOk: q1 === q1Expected ? 1 : 0 };
}

// ───────────── 5. Сердце подвала ─────────────
function scenario5() {
  const ev = boot(1006);
  ev("S.basement = true; S.flags.seen_heart = true; S.gems = 1e6; S.heartFeeds = 0; S.dark = 0; S.own = {drone: 10}; invalidateCache();");
  const c1 = ev("heartCost()");
  const ps0 = ev("perSec()");
  ev("feedHeart()");
  const d1 = ev("S.dark"), pulseRatio = +(ev("perSec()") / ps0).toFixed(4), c2 = ev("heartCost()");
  ev("feedHeart()");
  const d2 = ev("S.dark"), c3 = ev("heartCost()");
  ev("feedHeart()");
  const d3 = ev("S.dark");
  return { costsSeq: `${c1}→${c2}→${c3}`, costsOk: c1 === 150 && c2 === 300 && c3 === 600 ? 1 : 0, darkSteps: `${d1}/${d2}/${d3}`, d3, pulseRatio };
}

module.exports = { scenario1, scenario2, scenario3, scenario4, scenario5 };

if (require.main === module) {
  const BASELINE = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  const s1 = scenario1(), s2a = scenario2(), s2b = scenario2(), s3 = scenario3(), s4 = scenario4(), s5 = scenario5();
  console.log("ТАБЛИЦА ФАКТИЧЕСКИХ ЗНАЧЕНИЙ:");
  console.log("  1. ленивый игрок (1 кл/3с, 30 мин):", JSON.stringify(s1));
  console.log("  2. активный игрок (3 кл/с, 60 мин):", JSON.stringify(s2a));
  console.log(`  2. покупки за последние 5 мин (55–60 мин, без PASS/FAIL в baseline): всего ${s2a.last5All} (было 32), рангов ≥26 — ${s2a.last5Late26} (было 3)`);
  console.log("  2. колонки дохода на 10/30/60 мин — perSec: " + [s2a.ps10, s2a.ps30, s2a.ps60].join(" / ") +
              "; perClick: " + [s2a.pc10, s2a.pc30, s2a.pc60].join(" / ") +
              "; полный доход (perSec+3·perClick): " + [s2a.full10, s2a.full30, s2a.full60].join(" / "));
  console.log("  2b. повтор прогона 2:", JSON.stringify(s2b), "совпадает побайтово:", JSON.stringify(s2a) === JSON.stringify(s2b));
  console.log("  3. офлайн 1 час:", JSON.stringify(s3));
  console.log("  4. квоты и жизни:", JSON.stringify(s4));
  console.log("  5. сердце подвала:", JSON.stringify(s5));

  ok(s1.firstQuotaOutcome === "срыв", "scen-1: исход первой квоты совпадает с базисом («срыв»)");
  ok(JSON.stringify(s2a) === JSON.stringify(s2b), "scen-2: два прогона в одном запуске совпадают побайтово (детерминизм)");
  ok(Math.abs(s3.gainErr) < 1e-6 && Math.abs(s3.t0ShiftErr) < 1e-6, "scen-3: офлайн gain = perSec*3600*0.5 точно, S.q.t0 сдвинулась на gain");
  ok(s4.poorGameOverOk === 1 && s4.livesEnd === 0, "scen-4: три срыва квоты → жизни 3→0, S.over = true");
  ok(s4.qRuleOk === 1, "scen-4: nextQuota растёт по правилу max(quota*1.25, earned*0.6)");
  ok(s5.costsOk === 1 && s5.d3 === 54 && s5.pulseRatio === 2, "scen-5: цены 150→300→600, Тьма +18 за кормление (54 к 3-му), пульс ×2");
  checkRange("scen-1", s1, BASELINE.scenario1);
  checkRange("scen-2", s2a, BASELINE.scenario2);
  checkRange("scen-4", s4, BASELINE.scenario4);

  console.log(`\nИТОГ: ${pass} ok, ${fail} fail`);
  process.exit(fail ? 1 : 0);
}
