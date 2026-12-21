// tests/browser/smoke.spec.js — браузерный smoke-тест «Старого цеха» (0.0.29).
// Игровой код НЕ трогаем: только публичные id/классы из index.html и поведение живого игрока.
// Основной режим — file:// (заявленный способ запуска двойным кликом). Если на file://
// конкретный шаг невозможен, fallback — tests/browser/serve.js через webServer в конфиге;
// причина перехода фиксируется в этом комментарии и в отчёте.

const { test, expect } = require("@playwright/test");
const path = require("path"), { pathToFileURL } = require("url");
const GAME = pathToFileURL(path.join(__dirname, "..", "..", "index.html")).href;

// Контекст с перехватом ошибок: console.error и необработанные исключения страницы.
// Возвращает { page, errors } — в конце теста errors обязан быть пуст.
async function fresh(browser, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("favicon")) errors.push("console: " + m.text()); });
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  return { ctx, page, errors };
}

const num = s => parseInt(String(s).replace(/[^\d]/g, ""), 10) || 0;

// Приветственный диалог проходится ТОЛЬКО кликами (выбор ответа, если есть, иначе «▼/закрыть»).
async function passDialog(page, limit = 30) {
  for (let i = 0; i < limit; i++) {
    if (!(await page.locator("#dlg").isVisible())) return;
    const choice = page.locator("#dlgch button").first();
    if (await choice.isVisible()) await choice.click();
    else await page.locator("#dlgbox").click();
  }
  if (await page.locator("#dlg").isVisible()) throw new Error("диалог не закрылся за " + limit + " шагов");
}

test("smoke: полный прогон (desktop 390×844, file://)", async ({ browser }) => {
  const { ctx, page, errors } = await fresh(browser, { width: 390, height: 844 });
  const steps = [];
  try {
    await page.goto(GAME);
    steps.push("index.html открыт через file://");

    // инициализация завершена (флаг ставит main.js в самом конце)
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    steps.push("инициализация завершена (__CEKH_INIT_OK)");

    // стартовая комната
    await expect(page.getByRole("heading", { name: "Мастерская" })).toBeVisible();
    steps.push("стартовая комната «Мастерская» видима");

    // приветственный диалог — циклом кликов, без вызова игровых функций
    await page.locator("#dlg").waitFor({ state: "visible", timeout: 10000 });
    await passDialog(page);
    steps.push("приветственный диалог пройдён кликами");

    // 10 кликов по шестерне
    const score0 = num(await page.locator("#score").textContent());
    const total0 = num(await page.locator("#total").textContent());
    for (let i = 0; i < 10; i++) await page.locator("#gem").click();
    const score1 = num(await page.locator("#score").textContent());
    const total1 = num(await page.locator("#total").textContent());
    expect(score1).toBeGreaterThan(score0);
    expect(total1).toBeGreaterThan(total0);
    steps.push(`10 кликов по шестерне: счёт ${score0}→${score1}, суммарно ${total0}→${total1}`);

    // переходы по точкам (свайп не нужен — точки делают scrollTo)
    await page.locator("#dots button", { hasText: "Цех" }).click();
    await expect.poll(async () => page.locator("#dots button[aria-current='true']").textContent()).toBe("Цех");
    await page.locator("#dots button", { hasText: "Автоматика" }).click();
    await expect.poll(async () => page.locator("#dots button[aria-current='true']").textContent()).toBe("Автоматика");
    steps.push("переходы «Цех» и «Автоматика» точками");

    // покупка самого дешёвого улучшения (Мастерская, первая кнопка списка)
    await page.locator("#dots button", { hasText: "Мастерская" }).click();
    await expect.poll(async () => page.locator("#dots button[aria-current='true']").textContent()).toBe("Мастерская");
    const up = page.locator("#listL .up").first();
    await expect(up).toBeEnabled();
    const scoreBefore = num(await page.locator("#score").textContent());
    await up.click();
    await expect.poll(async () => num(await page.locator("#score").textContent())).toBeLessThan(scoreBefore);
    steps.push("куплено самое дешёвое улучшение через UI (счёт списан)");

    // ключ сохранения появился
    expect(await page.evaluate(() => Object.keys(localStorage).includes("crystal-clicker-v1"))).toBeTruthy();
    steps.push("localStorage: ключ crystal-clicker-v1 на месте");

    // перезагрузка — прогресс на месте
    await page.reload();
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    expect(num(await page.locator("#score").textContent())).toBeGreaterThan(0);
    steps.push("перезагрузка страницы: прогресс на месте");

    // сброс через Debug-панель
    await page.locator("#dbgbtn").click();
    await page.getByRole("button", { name: "начать заново — стереть всё" }).click();
    await expect.poll(async () => num(await page.locator("#score").textContent())).toBe(0);
    steps.push("сброс через Debug «стереть всё»: счёт 0");

    // ни одной ошибки консоли/страницы за весь сценарий
    expect(errors).toEqual([]);
    steps.push("0 ошибок console.error и pageerror");

    console.log("\nSMOKE шаги (desktop):\n  - " + steps.join("\n  - "));
  } finally {
    await ctx.close();
  }
});

test("smoke: мобильный viewport 320×568 — нет горизонтального overflow", async ({ browser }) => {
  const { ctx, page } = await fresh(browser, { width: 320, height: 568 });
  try {
    await page.goto(GAME);
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(noOverflow).toBeTruthy();
    await page.locator("#dlg").waitFor({ state: "visible", timeout: 10000 });
    await passDialog(page); // оверлей диалога перекрывает шестерню — проходим как живой игрок
    await expect(page.locator("#gem")).toBeVisible();
    await page.locator("#gem").click(); // кликабельна (увеличенная зона касания не нужна — 320px ширины хватает)
    console.log("\nSMOKE шаги (mobile 320×568):\n  - нет горизонтального overflow\n  - шестерня видима и кликабельна");
  } finally {
    await ctx.close();
  }
});

test("smoke: миграция сейва схемы 0 (0.0.30) — старый плоский сейв", async ({ browser }) => {
  const { ctx, page, errors } = await fresh(browser, { width: 390, height: 844 });
  try {
    await ctx.addInitScript(() => {
      localStorage.setItem("crystal-clicker-v1", JSON.stringify({gems: 7, total: 20, own: {}}));
    });
    await page.goto(GAME);
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    await expect(page.locator("#score")).toHaveText("7"); // 7 деталей на месте
    const backupRaw = await page.evaluate(() => localStorage.getItem("crystal-clicker-v1-backup"));
    const primary = await page.evaluate(() => JSON.parse(localStorage.getItem("crystal-clicker-v1")));
    expect(backupRaw).toContain('"gems":7'); // сырой сейв в резерве
    expect(primary.schema).toBe(1);         // primary переписан схемой 1
    await passDialog(page); // приветствие может всплыть (total 20 < 50) — проходим кликами
    const s0 = num(await page.locator("#score").textContent());
    await page.locator("#gem").click(); // игра жива: клик увеличивает счёт
    expect(num(await page.locator("#score").textContent())).toBeGreaterThan(s0);
    expect(errors).toEqual([]);
    console.log("\nSMOKE шаги (миграция схемы 0):\n  - старый сейв gems:7 загружен (счёт 7)\n  - сырой сейв в backup-ключе, primary — схема 1\n  - после клика счёт вырос, 0 ошибок");
  } finally {
    await ctx.close();
  }
});

test("смена: завершение смены сохраняет мету, 0 ошибок за 3 с", async ({ browser }) => {
  const { ctx, page, errors } = await fresh(browser, { width: 390, height: 844 });
  try {
    await page.goto(GAME);
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    await page.locator("#dlg").waitFor({ state: "visible", timeout: 10000 });
    await passDialog(page);

    // через интерфейс Debug повышаем суммарную добычу (кнопки «+1M») — встречаем Лёню и Женю → их id пишутся в мету
    await page.locator("#dbgbtn").click();
    await page.getByRole("button", { name: "+1M", exact: true }).click();
    await page.getByRole("button", { name: "+1M", exact: true }).click();
    await page.locator("#dbgbtn").click(); // выход из Debug — снимает паузу Debug (иначе тикер drawKapt стоит)
    await page.waitForFunction(() => S.meta && S.meta.kapt && S.meta.kapt.len === true && S.meta.kapt.zhen === true, null, { timeout: 10000 });
    for (let i = 0; i < 40; i++) { // закрываем кликами очередь сюжетных диалогов, пока она не опустеет на полных 1,5 с (0.0.39: триггеров стало больше)
      await passDialog(page);
      await page.waitForTimeout(1500);
      if (!(await page.locator("#dlg").isVisible())) break;
    }

    // открываем окно завершения смены и подтверждаем кнопками интерфейса
    await page.locator("#endshift").click({ timeout: 10000 });
    await expect(page.locator("#shiftm")).toBeVisible();
    await expect(page.locator("#shbox h2")).toHaveText("Закончить смену?");
    await page.locator("#shbox button", { hasText: "Закончить смену" }).first().click();
    await expect(page.locator("#shbox h2")).toHaveText("Смена завершена"); // окно навыков после commitShift
    await page.waitForTimeout(3000); // ждём несколько тиков drawKapt — до фикса там сыпались TypeError

    const meta = await page.evaluate(() => ({ runs: S.meta && S.meta.runs, kapt: S.meta && S.meta.kapt })); // только чтение
    expect(meta.kapt && meta.kapt.len === true && meta.kapt.zhen === true).toBeTruthy();
    expect(errors).toEqual([]);
    console.log("\nSMOKE шаги (мета переживает смену):\n  - Лёня и Женя записаны в мету через UI Debug\n  - смена завершена кнопкой и подтверждением\n  - через 3 с мета на месте, 0 ошибок console/pageerror");
  } finally {
    await ctx.close();
  }
});

test("инициализация: отсутствующий скрипт — экран ошибки, __CEKH_INIT_OK === false, 0 pageerror", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const pageErrors = [], consoleErrors = [];
  page.on("pageerror", e => pageErrors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("favicon")) consoleErrors.push(m.text()); });
  try {
    await page.route("**/js/systems/upgrades.js", route => route.abort());
    await page.goto(GAME);
    await page.locator("#initErrorScreen").waitFor({ state: "visible", timeout: 10000 });
    await page.waitForTimeout(3000); // перекрываем таймер приветствия (700 мс) и тики

    expect(await page.evaluate(() => window.__CEKH_INIT_OK)).toBe(false);
    expect(await page.evaluate(() => INIT_ERRORS.length > 0)).toBe(true);
    await expect(page.locator("#initErrorScreen")).toContainText("Ошибка инициализации — обновите страницу");
    expect(await page.locator("#initErrorScreen button").count()).toBe(0); // закрыть оверлей нельзя

    const blocksGear = await page.evaluate(() => {
      const r = document.getElementById("gem").getBoundingClientRect();
      const elAt = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!(elAt && elAt.closest("#initErrorScreen"));
    });
    expect(blocksGear).toBe(true);

    expect(pageErrors).toEqual([]); // ни одного необработанного исключения
    const unexpectedConsole = consoleErrors.filter(t => !t.includes("Failed to load resource") && !t.includes("[Старый цех] загрузка неполная"));
    expect(unexpectedConsole).toEqual([]);
    console.log("\nSMOKE шаги (отсутствующий скрипт):\n  - js/systems/upgrades.js отрезан через page.route\n  - #initErrorScreen видим и блокирует клик по шестерне, кнопки закрытия нет\n  - __CEKH_INIT_OK === false, INIT_ERRORS непуст\n  - 3 с ожидания: 0 pageerror, посторонних console.error нет");
  } finally {
    await ctx.close();
  }
});
