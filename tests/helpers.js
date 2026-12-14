/* helpers.js — общий модуль автотестов «Старого цеха» (0.0.28).
   Счётчики и ok(), заглушки DOM, основная песочница sandbox с загрузкой игровых файлов
   в том же порядке, что в index.html (data → systems), get()/src()/walkJs()/everyFns.
   Секции — tests/sections/*.js, каждая экспортирует run(H); оркестратор — test.js в корне. */

const fs = require("fs"), vm = require("vm"), path = require("path");
const DIR = path.join(__dirname, "..");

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
  UPS: [], MULT: 2, RUB_PER_10MIN: 100, // UPS/MULT перекрываются const из js/data/upgrades.js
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

// Тот же список и порядок, что в index.html: data — строго до потребителей
for (const f of ["js/data/faces.js", "js/data/artifacts.js", "js/data/upgrades.js", "js/data/dialogs.js", // data — строго до потребителей
                 "js/systems/petrovich.js", "js/systems/basement.js", "js/systems/shifts.js", "js/systems/economy.js",
                 "js/systems/artifacts.js", "js/systems/endings.js"])
  vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sandbox, { filename: f });

const get = (expr) => vm.runInContext(expr, sandbox);
const src = f => fs.readFileSync(path.join(DIR, f), "utf8");
function walkJs(dir) { // обход .js для секции [16]; tests/ — не игровой код (его синтаксис гарантирует require)
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory() && e.name !== "node_modules" && e.name !== ".git" && e.name !== "tests") out.push(...walkJs(p));
    else if (e.isFile() && e.name.endsWith(".js")) out.push(p);
  }
  return out;
}

module.exports = { fs, vm, path, DIR, ok, get, src, walkJs, everyFns, sandbox, elems, documentStub,
  get pass() { return pass; }, get fail() { return fail; } };
