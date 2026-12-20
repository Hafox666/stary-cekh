// tests/browser/mobile.spec.js — расширенный мобильный browser-smoke «Старого цеха» (0.0.31).
// Все шаги — только публичные элементы DOM/события ввода, игровой код и CSS не меняются.
// Хелперы fresh/passDialog/num скопированы из tests/browser/smoke.spec.js (там они не экспортируются).
// Недетерминированные проверки запрещены: случайных событий (хазарды, бонусы, хорроры) и sleep-петель
// нет. Drag-хазарды (.bpiece) осознанно не покрываем — спавн случайный, без правок игрового кода
// детерминированно не вызвать (известный пробел). Ожидания — только expect/expect.poll.

const { test, expect } = require("@playwright/test");
const path = require("path"), { pathToFileURL } = require("url");
const GAME = pathToFileURL(path.join(__dirname, "..", "..", "index.html")).href;

async function fresh(browser, viewport, extra) {
  const ctx = await browser.newContext({ viewport, ...(extra || {}) });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("favicon")) errors.push("console: " + m.text()); });
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  return { ctx, page, errors };
}

const num = s => parseInt(String(s).replace(/[^\d]/g, ""), 10) || 0;

async function passDialog(page, limit = 30) {
  for (let i = 0; i < limit; i++) {
    if (!(await page.locator("#dlg").isVisible())) return;
    const choice = page.locator("#dlgch button").first();
    if (await choice.isVisible()) await choice.click();
    else await page.locator("#dlgbox").click();
  }
  if (await page.locator("#dlg").isVisible()) throw new Error("диалог не закрылся за " + limit + " шагов");
}

async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

test.describe("портретные вьюпорты", () => {
  for (const [w, h] of [[320, 568], [360, 800], [390, 844]]) {
    test(`${w}×${h}: overflow, шестерня, точки 40×40, диалог и тап`, async ({ browser }) => {
      const { ctx, page, errors } = await fresh(browser, { width: w, height: h });
      try {
        await page.goto(GAME);
        await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
        expect(await noOverflow(page)).toBeTruthy();
        const gemBox = await page.locator("#gem").boundingBox();
        expect(gemBox.width).toBeGreaterThanOrEqual(200);
        await expect(page.locator("#gem")).toBeVisible();
        for (const dot of await page.locator("#dots button").all()) {
          const b = await dot.boundingBox();
          expect(b.width).toBeGreaterThanOrEqual(40);
          expect(b.height).toBeGreaterThanOrEqual(40);
        }
        await page.locator("#dlg").waitFor({ state: "visible", timeout: 10000 });
        await passDialog(page);
        const s0 = num(await page.locator("#score").textContent());
        await page.locator("#gem").click(); // тап (клик) по шестерне
        expect(num(await page.locator("#score").textContent())).toBeGreaterThan(s0);
        expect(await noOverflow(page)).toBeTruthy();
        expect(errors).toEqual([]);
      } finally {
        await ctx.close();
      }
    });
  }
});

test("touch-режим: пальцевые вводы, переходы точками и покупка (375×667, dpr 2)", async ({ browser }) => {
  const { ctx, page, errors } = await fresh(browser, { width: 375, height: 667 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  try {
    await page.goto(GAME);
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    await page.locator("#dlg").waitFor({ state: "visible", timeout: 10000 });
    await passDialog(page);

    const s0 = num(await page.locator("#score").textContent());
    const gb = await page.locator("#gem").boundingBox();
    await page.touchscreen.tap(gb.x + gb.width / 2, gb.y + gb.height / 2);
    expect(num(await page.locator("#score").textContent())).toBeGreaterThan(s0);

    await page.locator("#dots button", { hasText: "Цех" }).tap();
    await expect.poll(async () => page.locator("#dots button[aria-current='true']").textContent()).toBe("Цех");

    await page.locator("#dots button", { hasText: "Мастерская" }).tap();
    await expect.poll(async () => page.locator("#dots button[aria-current='true']").textContent()).toBe("Мастерская");
    const up = page.locator("#listL .up").first();
    await expect(up).toBeEnabled();
    const beforeBuy = num(await page.locator("#score").textContent());
    await up.tap();
    await expect.poll(async () => num(await page.locator("#score").textContent())).toBeLessThan(beforeBuy);
    expect(errors).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test("планшет 768×1024: центрирование main, ширина ≤ 500px, отсутствие overflow, тап", async ({ browser }) => {
  const { ctx, page, errors } = await fresh(browser, { width: 768, height: 1024 });
  try {
    await page.goto(GAME);
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    expect(await noOverflow(page)).toBeTruthy();
    const mainBox = await page.locator("main").boundingBox();
    const centerDiff = Math.abs((mainBox.x + mainBox.width / 2) - 768 / 2);
    expect(centerDiff).toBeLessThanOrEqual(2);
    expect(mainBox.width).toBeLessThanOrEqual(500);
    await page.locator("#dlg").waitFor({ state: "visible", timeout: 10000 });
    await passDialog(page);
    const s0 = num(await page.locator("#score").textContent());
    await page.locator("#gem").click();
    expect(num(await page.locator("#score").textContent())).toBeGreaterThan(s0);
    expect(errors).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test("альбомная ориентация 844×390: инициализация, отсутствие overflow, 0 ошибок", async ({ browser }) => {
  const { ctx, page, errors } = await fresh(browser, { width: 844, height: 390 });
  try {
    await page.goto(GAME);
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    expect(await noOverflow(page)).toBeTruthy();
    expect(errors).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test("ночной конус: маска света по центру", async ({ browser }) => {
  const { ctx, page, errors } = await fresh(browser, { width: 390, height: 844 });
  try {
    await page.goto(GAME);
    await page.waitForFunction(() => window.__CEKH_INIT_OK === true, null, { timeout: 10000 });
    // ночь форсируется через суточный таймер (420 — внутри ночного окна 360–600); класс body.night ставит сам basement.js
    await page.evaluate(() => { S.dayT = 420; });
    await page.waitForFunction(() => document.body.classList.contains("night"), null, { timeout: 10000 });
    await expect.poll(async () => page.evaluate(() => getComputedStyle(document.querySelector(".nightfx")).opacity)).toBe("1");
    const masks = await page.evaluate(() => {
      const cs = getComputedStyle(document.querySelector(".nightfx"));
      return { mask: cs.maskImage, webkit: cs.webkitMaskImage };
    });
    expect(masks.mask).not.toBe("none");
    expect(masks.webkit).not.toBe("none");
    expect(await noOverflow(page)).toBeTruthy();
    expect(errors).toEqual([]);
  } finally {
    await ctx.close();
  }
});
