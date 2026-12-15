// tests/playwright.config.js — конфиг браузерного smoke-теста (0.0.29).
// Конфиг живёт ВНУТРИ tests/ намеренно: секция [16] Node-тестов обходит каталог tests/
// стороной, поэтому счёт проверок остаётся 165 ok — шаблон игровых файлов не меняется.
// Основной режим — file:// (заявленный способ запуска игры двойным кликом).
// Запасной режим (если на file:// конкретный шаг невозможен — например, localStorage
// заблокирован): статический сервер tests/browser/serve.js. Для него раскомментируйте
// webServer ниже и в spec замените GAME на http://127.0.0.1:8177/index.html.
const path = require("path");

module.exports = {
  testDir: path.join(__dirname, "browser"),
  timeout: 90000,
  workers: 1, // сценарий линейный, одна вкладка
  retries: 0,
  reporter: [["list"]],
  use: {
    headless: true,
    viewport: { width: 390, height: 844 }, // мобильный экран, как в протоколе WORKFLOW п. 6
  },
  // webServer: {
  //   command: "node tests/browser/serve.js",
  //   url: "http://127.0.0.1:8177/index.html",
  //   reuseExistingServer: false,
  //   timeout: 10000
  // },
};
