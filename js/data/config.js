/* config.js — журнал отладки (dlog/LOG), общие утилиты (fmt, fmtD, setText, el),
   версия игры и глобальные константы рублёвой экономики.
   Размещён первым: dlog/setText нужны остальным файлам уже на этапе загрузки. */


/* ЛОГ ДЛЯ ОТЛАДКИ. dlog("КАТЕГОРИЯ", "текст") — записать событие (хранится последние LOG_MAX записей).
   Читать журнал можно в комнате Debug (блок «ЛОГ»). Категории: HAZ опасности, HOR хоррор, BON бонусы, QUOTA квота,
   DLG диалоги, BUY покупки, AWAY офлайн, TOAST уведомления, SYS система, DBG кнопки Debug, ERR ошибки. */
const LOG = [], LOG_MAX = 300, LOG_T0 = performance.now();
let logPaused = false, logConsole = false, logUpdate = null;
function dlog(cat, msg) {
  if (logPaused) return;
  LOG.push({t: (performance.now() - LOG_T0) / 1000, cat, msg: String(msg)});
  if (LOG.length > LOG_MAX) LOG.shift();
  if (logConsole) console.debug("[" + cat + "] " + msg);
  if (logUpdate) logUpdate();
}
addEventListener("error", e => dlog("ERR", e.message + " (строка " + (e.lineno || "?") + ")"));
addEventListener("unhandledrejection", e => dlog("ERR", "promise: " + ((e.reason && e.reason.message) || e.reason)));
dlog("SYS", "загрузка страницы");

/* Короткие числа для телефона: 1 234 → «1 234», 12 500 → «12,5K», 3 400 000 → «3,4M»; дальше B, T, Qa, Qi, Sx, Sp, Oc, No, Dc;
   ещё больше — научная запись (1,5e40). Раньше было «228 610 909 323 … трлн»: строки в списке улучшений не помещались в экран. */
const NUM_SUFFIX = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
function fmt(n) {
  if (!Number.isFinite(n)) return "∞";
  if (n < 10000) return Math.floor(n).toLocaleString("ru-RU");
  const digits = x => x < 10 ? 2 : x < 100 ? 1 : 0;
  let e = Math.floor(Math.log10(n) / 3), v = n / Math.pow(1000, e), s = v.toFixed(digits(v));
  if (parseFloat(s) >= 1000) { e++; v = n / Math.pow(1000, e); s = v.toFixed(digits(v)); } // 999,96K → 1M
  if (e >= NUM_SUFFIX.length) return n.toExponential(2).replace(/\.?0+e/, "e").replace("e+", "e").replace(".", ",");
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s.replace(".", ",") + NUM_SUFFIX[e];
}
const fmtD = n => n < 10000 ? (Math.round(n * 10) / 10).toLocaleString("ru-RU") : fmt(n);
function setText(el, t) { if (el.textContent !== t) el.textContent = t; }
const GAME_VERSION = "0.0.42"; // версия игры: усиление инициализации (блокирующий экран ошибки, флаг по INIT_ERRORS)
const RUB_PER_10MIN = 100;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

/* ОДНОРАЗОВЫЕ ВЫЗОВЫ БЕЗОПАСНО (0.0.15). safeStep(name, code) выполняет строку code в глобальной
   области: если вызов упал (нет функции, битое состояние), выполнение файла НЕ обрывается —
   ошибка копится в INIT_ERRORS и показывается самопроверкой загрузки (js/core/selfcheck.js).
   Живёт здесь, потому что нужен уже на этапе загрузки, как dlog/setText. */
const INIT_ERRORS = [];
function safeStep(name, code) {
  try { return (0, eval)(code); }
  catch (e) {
    INIT_ERRORS.push(name + " — " + ((e && e.message) || e));
    try { dlog("ERR", "init «" + name + "»: " + ((e && e.message) || e)); } catch (_) {}
  }
}
