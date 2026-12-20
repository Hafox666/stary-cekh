/* 03-artifacts.js — секция [13]: артефакты и Безымянный покупатель (0.0.19):
   таблица, комплекты, дроп, продажа, окно визита, диалоги; + песочница sandbox2
   (регрессия 0.0.19: sanitize не должен стирать коллекцию). */

module.exports = function run(H) {
  const { fs, vm, path, DIR, get, ok, sandbox } = H;

  console.log("\n[13] Артефакты: таблица, комплекты, дроп, продажа, покупатель");
  const arts = get("ARTIFACTS");
  ok(arts.length === 9, "девять артефактов");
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
  // сет «Смена Семёныча» (0.0.39): бонус только за полный набор — ночной рост ×0.9
  get(`S.art = {}; ["whistle","gatekey"].forEach(grantArt)`);
  ok(get("nightGrowthMult()") === 1, "неполный сет «Смена Семёныча» (2 из 3): бонуса нет (×1)");
  get(`grantArt("shiftlog")`);
  ok(get("nightGrowthMult()") === 0.9, "полный сет «Смена Семёныча» (3 из 3): ночной рост ×0.9");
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
  const sandbox2 = { console, localStorage: { getItem: () => null, setItem() {} }, KEY: "crystal-clicker-v1", MAXN: 1e12, GAME_VERSION: "test" };
  vm.createContext(sandbox2);
  for (const f of ["js/data/artifacts.js", "js/data/save.js", "js/core/state.js"])
    vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), sandbox2, { filename: f });
  const get2 = expr => vm.runInContext(expr, sandbox2);
  get2(`S.art = { gear: true, pipe: true, fake_rogue: true }; S.sold = 5; S.buyerAt = 123; sanitize();`);
  ok(get2("JSON.stringify(S.art)") === JSON.stringify({ gear: true, pipe: true}),
     "S.art: остаются только настоящие id (gear, pipe), fake_rogue выкинут");
  ok(get2("S.sold") === 5 && get2("S.buyerAt") === 123, "sold/buyerAt не тронуты");
  get2(`S.art = null; S.sold = -3; S.buyerAt = NaN; sanitize();`);
  ok(get2("JSON.stringify(S.art)") === "{}" && get2("S.sold") === 0 && get2("S.buyerAt") === 0,
     "битый сейв: art = {}, sold = 0, buyerAt = 0 (как раньше)");
};
