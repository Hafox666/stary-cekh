/* serve.js — запасной статический сервер для браузерного smoke-теста (0.0.29).
   НЕ используется в основном режиме (file://). Подключается через webServer в
   tests/playwright.config.js, если на file:// конкретный шаг окажется невозможен.
   Только встроенные модули Node — проект остаётся без единой зависимости. */

const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };

http.createServer((q, s) => {
  let fp = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]));
  if (fp.endsWith("/")) fp += "index.html";
  fs.readFile(fp, (e, d) => {
    if (e) { s.writeHead(404); s.end("nf"); return; }
    s.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
    s.end(d);
  });
}).listen(8177, "127.0.0.1", () => console.log("smoke-serve: http://127.0.0.1:8177/index.html"));
