/* 06-save.js — секция [18]: схема сохранения (0.0.30).
   Песочница sandbox4: реальная заглушка localStorage (Map), грузятся артефакты (нужны
   sanitize), js/data/save.js и js/core/state.js; GAME_VERSION задан в песочнице.
   Перезагрузка — новый контекст поверх того же хранилища. */

module.exports = function run(H) {
  const { fs, vm, path, DIR, ok } = H;
  console.log("\n[18] Схема сохранения (0.0.30): конверт, миграция, резерв, белый список");

  function makeStore(init) { // стаб localStorage на Map
    const map = new Map(Object.entries(init || {}));
    return {
      getItem: k => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => { map.set(String(k), String(v)); },
      removeItem: k => { map.delete(k); },
      _map: map
    };
  }
  function bootSave(store) {
    const sb = { console, localStorage: store, GAME_VERSION: "0.0.30-test", Date };
    vm.createContext(sb);
    for (const f of ["js/data/artifacts.js", "js/data/save.js", "js/core/state.js"])
      vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sb, { filename: f });
    const ev = expr => vm.runInContext(expr, sb);
    return { sb, ev };
  }

  // 1. пустое хранилище — дефолтное S, без сообщения
  {
    const s = makeStore();
    const { ev } = bootSave(s);
    ok(ev("S.gems === 0 && S.total === 0 && Object.keys(S.own).length === 0 && SAVE_NOTICE === null"),
       "пустое хранилище → дефолтное S, SAVE_NOTICE = null");
  }

  // 2. сейв схемы 0 (плоский) → миграция: backup = сырой raw, primary — конверт схемы 1
  {
    const raw0 = JSON.stringify({gems: 777, total: 1500, own: {pick: 2}, legacyUnknown: "x"});
    const s = makeStore({"crystal-clicker-v1": raw0});
    const { ev } = bootSave(s);
    const primary = JSON.parse(s.getItem("crystal-clicker-v1"));
    ok(ev("S.gems === 777 && S.total === 1500 && S.own.pick === 2 && SAVE_NOTICE === null") &&
       s.getItem("crystal-clicker-v1-backup") === raw0 && primary.schema === 1 && primary.state.gems === 777 && !("legacyUnknown" in primary.state),
       "схема 0 → загружена, сырое в backup, primary перезаписан конвертом схемы 1");
  }

  // 3. save() пишет конверт {schema, gameVersion, state} — все 29 полей выживают roundtrip
  {
    const s = makeStore();
    const { ev } = bootSave(s);
    const fill = {
      gems: 321, total: 654, own: {pick: 3}, shopOpen: false, over: false, ended: "gudok", rub: 42, sold: 4,
      wakes: 2, shift: 77, shifts: 3, dayT: 15, dark: 30, heartFeeds: 2, flags: {q_night: true},
      perm: {hands: 2}, art: {gear: true}, buyerAt: 1700000000000, meta: {runs: 2, ends: [true, false, true], kapt: {sem: true}},
      skillCh: {account: 3}, skillCd: {order: 1700000999000}, hOff: true, basement: true,
      q: {quota: 500, left: 240, lives: 2, t0: 100, streak: 1}, t: 1700000000000, fps: 60, lastReward: 75, lastShift: 450, playT: 123.5
    };
    ev(`Object.assign(S, ${JSON.stringify(fill)}); save();`);
    const env = JSON.parse(s.getItem("crystal-clicker-v1"));
    // перезагрузка песочницы поверх того же хранилища
    const again = bootSave(s).ev;
    const keys = Object.keys(fill);
    const sameInSave = keys.every(k => JSON.stringify(env.state[k]) === JSON.stringify(fill[k]) || k === "t" || k === "fps");
    const sameInReload = keys.every(k => JSON.stringify(again("S." + k)) === JSON.stringify(env.state[k]));
    ok(env.schema === 1 && env.gameVersion === "0.0.30-test" && keys.length === 29 && sameInSave && sameInReload,
       "save() → конверт схемы 1; все 29 полей белого списка выживают roundtrip");
  }

  // 4. битый JSON в primary + валидный backup → восстановлено из backup, SAVE_NOTICE выставлен
  {
    const goodBackup = JSON.stringify({schema: 1, gameVersion: "old", state: {gems: 555, total: 900, own: {}}});
    const s = makeStore({"crystal-clicker-v1": "{битый json", "crystal-clicker-v1-backup": goodBackup});
    const { ev } = bootSave(s);
    ok(ev(`S.gems === 555 && S.total === 900 && SAVE_NOTICE === "Сохранение повреждено — восстановлена резервная копия"`),
       "битый primary + валидный backup → восстановлено из backup, SAVE_NOTICE выставлен");
  }

  // 5. битый JSON в обоих → свежее S и SAVE_NOTICE
  {
    const s = makeStore({"crystal-clicker-v1": "не json", "crystal-clicker-v1-backup": "тоже не json"});
    const { ev } = bootSave(s);
    ok(ev(`S.gems === 0 && S.total === 0 && SAVE_NOTICE === "Сохранение повреждено — начат новый забег"`),
       "битый JSON в обоих → дефолтное S + SAVE_NOTICE «начат новый забег»");
  }

  // 6. __proto__ в сейве — прототип S не загрязняется
  {
    const evil = '{"schema":1,"state":{"__proto__":{"polluted":"yes"},"gems":50}}';
    const s = makeStore({"crystal-clicker-v1": evil});
    const { ev } = bootSave(s);
    ok(ev("Object.getPrototypeOf(S) === Object.prototype && S.gems === 50 && !({}).polluted"),
       "__proto__ в сейве: прототип S не изменён, gems загружены");
  }

  // 7. неизвестные поля отброшены, известные сохранены
  {
    const s = makeStore({"crystal-clicker-v1": JSON.stringify({gems: 12, total: 20, own: {}, junkField: 999})});
    const { ev } = bootSave(s);
    ok(ev(`S.gems === 12 && !("junkField" in S)`), "неизвестные поля отброшены, известные сохранены");
  }

  // 8. schema: 2 (новая версия игры) → SAVE_NOTICE о новой версии, загрузка из backup
  {
    const backupEnv = JSON.stringify({schema: 1, gameVersion: "0.0.29", state: {gems: 888, total: 900, own: {}}});
    const s = makeStore({"crystal-clicker-v1": JSON.stringify({schema: 2, state: {gems: 1}}), "crystal-clicker-v1-backup": backupEnv});
    const { ev } = bootSave(s);
    ok(ev(`S.gems === 888 && SAVE_NOTICE === "Сохранение создано более новой версией игры"`),
       "schema: 2 → SAVE_NOTICE о новой версии, загрузка из backup");
  }

  // 9. наигранное время playT (0.0.35): существующее сохраняется, отсутствующее → дефолт 0 через sanitize()
  {
    const s = makeStore({"crystal-clicker-v1": JSON.stringify({schema: 1, gameVersion: "0.0.35", state: {gems: 5, total: 10, own: {}, playT: 123.5}})});
    const { ev } = bootSave(s);
    ok(ev("S.playT === 123.5"), "playT: сейв с playT 123.5 → загружено 123.5");
  }
  {
    const s = makeStore({"crystal-clicker-v1": JSON.stringify({schema: 1, gameVersion: "0.0.34", state: {gems: 5, total: 10, own: {}}})});
    const { ev } = bootSave(s);
    ok(ev("S.playT === 0"), "playT: сейв без playT → дефолт 0 (sanitize)");
  }

  // 10. регрессия 0.0.36: commitShift (конец смены) сохраняет S.meta (ссылка и содержимое) и S.fps
  {
    const seed = {meta: {runs: 4, ends: [true, false, true], kapt: {zhen: true}}, fps: 120, shift: 600, dayT: 150, gems: 5000, total: 9000, own: {pick: 2}};
    const s = makeStore({"crystal-clicker-v1": JSON.stringify({schema: 1, gameVersion: "0.0.35", state: seed})});
    const els = {};
    const elStub = id => (els[id] || (els[id] = {id, style: {}, children: [], appendChild(c) { this.children.push(c); }, classList: {add() {}, remove() {}, toggle() {}}, setAttribute() {}}));
    const sb = {
      console, localStorage: s, GAME_VERSION: "0.0.35", Date,
      document: {getElementById: elStub, createElement: t => elStub("new-" + Math.random()), visibilityState: "visible"},
      dlog() {}, showToast() {}, note() {}, render() {}, openShift() {}, clearHaz() {}, afterReset() {},
      RUB_PER_10MIN: 100, setTimeout: () => 0, clearTimeout() {}
    };
    vm.createContext(sb);
    for (const f of ["js/data/artifacts.js", "js/data/save.js", "js/core/state.js", "js/systems/shifts.js"])
      vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sb, {filename: f});
    const ev = expr => vm.runInContext(expr, sb);
    ev("globalThis.__metaBefore = S.meta; commitShift();");
    ok(ev("S.meta === __metaBefore && S.meta.runs === 4 && S.meta.ends[2] === true && S.meta.kapt.zhen === true"),
       "commitShift: мета каптёрки и концовок не потеряна (та же ссылка и содержимое)");
    ok(ev("S.fps === 120 && S.gems === 0 && !S.shift"),
       "commitShift: настройка fps сохранена (120), цикл смены сброшен как прежде");
  }

  // 11. надёжность восстановления (0.0.41): рабочий backup не затирается битым primary
  const goodBak = JSON.stringify({schema: 1, gameVersion: "0.0.40", state: {gems: 777, total: 1200, own: {pick: 1}}});
  const badPrimary = "{СЛОМАННЫЙ JSON 123";
  {
    const s = makeStore({"crystal-clicker-v1": badPrimary, "crystal-clicker-v1-backup": goodBak});
    const { ev } = bootSave(s);
    ok(ev(`S.gems === 777 && SAVE_NOTICE === "Сохранение повреждено — восстановлена резервная копия"`),
       "(a1) восстановление из backup: прогресс (gems 777) на месте, notice прежний");
    const bakAfter = s.getItem("crystal-clicker-v1-backup"), corrupt = s.getItem("crystal-clicker-v1-corrupt");
    ok(bakAfter !== badPrimary && JSON.parse(bakAfter).schema === 1 && corrupt === badPrimary,
       "(a2) backup НЕ содержит битый raw (валидный конверт), битый raw лежит в CORRUPT_KEY");

    // (b) сразу после загрузки — без ручного save() и без ожидания — primary и backup валидны
    const b2 = makeStore({"crystal-clicker-v1": badPrimary, "crystal-clicker-v1-backup": goodBak});
    bootSave(b2);
    const pNow = JSON.parse(b2.getItem("crystal-clicker-v1")), bNow = JSON.parse(b2.getItem("crystal-clicker-v1-backup"));
    ok(pNow.schema === 1 && pNow.state.gems === 777 && bNow.schema === 1 && bNow.state.gems === 777 && b2.getItem("crystal-clicker-v1") === b2.getItem("crystal-clicker-v1-backup"),
       "(b) сразу после загрузки без ожидания primary и backup оба валидные конверты с восстановленным S");

    // (c) перезагрузка поверх этого же хранилища + штатный save() — прогресс на месте, повторного восстановления нет
    const c1 = bootSave(b2).ev; // сначала обычный штатный save()
    c1("save()");
    const { ev: c2 } = bootSave(b2);
    ok(c2("S.gems === 777 && S.own.pick === 1 && SAVE_NOTICE === null"),
       "(c) перезагрузка после save(): прогресс сохранён, повторного восстановления и notice нет");
  }

  // (d) setItem бросает исключение — наружу не выходит, SAVE_NOTICE про сбой сохранения
  {
    const base = makeStore({"crystal-clicker-v1": badPrimary, "crystal-clicker-v1-backup": goodBak});
    const failStore = { getItem: base.getItem, removeItem: base.removeItem, setItem() { throw new Error("QuotaExceededError"); } };
    let threw = false, notice = null;
    try { const { ev } = bootSave(failStore); ev("save()"); notice = ev("SAVE_NOTICE"); } catch (e) { threw = true; }
    ok(!threw && notice === "Не удалось сохранить прогресс (хранилище недоступно)",
       "(d) setItem бросает → без исключения наружу, SAVE_NOTICE «Не удалось сохранить…»");
  }

  // (e) future-schema primary: ни KEY, ни BACKUP_KEY, ни CORRUPT_KEY при загрузке не перезаписываются
  {
    const fut = JSON.stringify({schema: 2, gameVersion: "9.9.9", state: {gems: 1}});
    const s = makeStore({"crystal-clicker-v1": fut, "crystal-clicker-v1-backup": goodBak});
    const { ev } = bootSave(s);
    ok(s.getItem("crystal-clicker-v1") === fut && s.getItem("crystal-clicker-v1-backup") === goodBak && s.getItem("crystal-clicker-v1-corrupt") === null &&
       ev(`SAVE_NOTICE === "Сохранение создано более новой версией игры"`),
       "(e) future-схема: primary и backup побайтово нетронуты, corrupt-ключа нет, notice о новой версии");
  }
};
