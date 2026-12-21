/* state.js — игровое состояние S: создание, загрузка из localStorage, sanitize() */

/* ЗАГРУЗКА СЕЙВА СО СХЕМОЙ (0.0.30). Схема 1: {schema:1, gameVersion, state:{...}} (save.js).
   Объект без поля schema — схема 0 (старый плоский формат игроков): сырой raw — в резерв,
   S загружается из него и сразу перезаписывается конвертом схемы 1 (save()).
   Слияние — строго по белому списку полей (29 шт.), ключи __proto__/constructor/prototype
   игнорируются. Повреждение (0.0.41): прежний BACKUP_KEY не затирается битым primary (сырой raw —
   только в CORRUPT_KEY); восстанавливаемся из прежнего backup (либо свежее S), сразу пишем валидный
   primary и затем backup через save(true); сообщение — в SAVE_NOTICE. Future-схема на загрузке
   в localStorage вообще ничего не пишет. */
let S = {gems:0, total:0, own:{}};
let SAVE_NOTICE = null;
const S_FIELDS = ["gems", "total", "own", "shopOpen", "over", "ended", "rub", "sold", "wakes", "shift", "shifts",
  "dayT", "dark", "heartFeeds", "flags", "perm", "art", "buyerAt", "meta", "skillCh", "skillCd", "hOff",
  "basement", "q", "t", "fps", "lastReward", "lastShift", "playT"];
function mergeSaveState(src) { // плоское S по белому списку + чистые дефолты
  const out = {gems: 0, total: 0, own: {}};
  if (src && typeof src === "object" && !Array.isArray(src))
    for (const k of S_FIELDS) if (k !== "__proto__" && k !== "constructor" && k !== "prototype" && Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
  return out;
}
function parseSaveRaw(raw) { // → {empty} | {schema, state} | {bad, future} — проверка формата, без побочных эффектов
  if (raw == null) return {empty: true};
  let p;
  try { p = JSON.parse(raw); } catch (e) { return {bad: true}; }
  if (!p || typeof p !== "object" || Array.isArray(p)) return {bad: true};
  if (p.schema === undefined) return {schema: 0, state: p}; // схема 0 — плоский сейв
  if (p.schema === SAVE_SCHEMA) {
    return (p.state && typeof p.state === "object" && !Array.isArray(p.state)) ? {schema: SAVE_SCHEMA, state: p.state} : {bad: true};
  }
  return p.schema > SAVE_SCHEMA ? {bad: true, future: true} : {bad: true};
}
let migrateSave = false, afterRestoreSave = false;
(() => {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) {}
  if (raw == null) return; // свежая игра — без сообщений
  const first = parseSaveRaw(raw);
  if (!first.bad) {
    S = mergeSaveState(first.state);
    if (first.schema === 0) { // схема 0 → миграция: сырой raw в резерв (до перезаписи primary), потом save() в схему 1
      try { localStorage.setItem(BACKUP_KEY, raw); } catch (e) {}
      migrateSave = true;
    }
    return;
  }
  // primary повреждён или от будущей версии — сначала читаем прежний резерв, BACKUP_KEY НЕ затираем битым raw
  let oldBackupRaw = null;
  try { oldBackupRaw = localStorage.getItem(BACKUP_KEY); } catch (e) {}
  const fromB = parseSaveRaw(oldBackupRaw); // прежний резерв мог быть схемы 0 или схемы 1 — оба допустимы
  const goodB = !fromB.bad && !fromB.empty;
  if (first.future) { // future-схема: на загрузке в localStorage ничего не записываем (primary/backup/corrupt нетронуты)
    S = goodB ? mergeSaveState(fromB.state) : {gems: 0, total: 0, own: {}};
    SAVE_NOTICE = "Сохранение создано более новой версией игры";
    return;
  }
  // повреждение: сырой raw — только в диагностический CORRUPT_KEY; в память S — из прежнего резерва (либо дефолт)
  try { localStorage.setItem(CORRUPT_KEY, raw); } catch (e) {}
  S = goodB ? mergeSaveState(fromB.state) : {gems: 0, total: 0, own: {}};
  SAVE_NOTICE = goodB ? "Сохранение повреждено — восстановлена резервная копия" : "Сохранение повреждено — начат новый забег";
  afterRestoreSave = true;
})();

/* Защита от повреждённого сохранения и переполнения чисел */function sanitize() {
  const ok = v => Number.isFinite(v) && v >= 0;
  S.gems = ok(S.gems) ? Math.min(S.gems, MAXN) : 0;
  S.total = ok(S.total) ? Math.min(S.total, MAXN) : 0;
  if (!S.own || typeof S.own !== "object") S.own = {};
  for (const k in S.own) if (!Number.isInteger(S.own[k]) || S.own[k] < 0) S.own[k] = 0;
  /* Сердце подвала: Тьма 0–100 и число кормлений — из старых сохранений их просто нет */
  if (!Number.isFinite(S.dark) || S.dark < 0) S.dark = 0;
  S.dark = Math.min(100, S.dark);
  if (!Number.isInteger(S.heartFeeds) || S.heartFeeds < 0) S.heartFeeds = 0;
  /* Ночная смена (0.0.18): позиция в суточном цикле (секунды); в старых сохранениях поля просто нет */
  if (!Number.isFinite(S.dayT) || S.dayT < 0) S.dayT = 0;
  /* Наигранное время (0.0.35): у сейвов до 0.0.35 поля нет → начинаем считать с дефолта 0 */
  if (!Number.isFinite(S.playT) || S.playT < 0) S.playT = 0;
  /* Артефакты (0.0.19): коллекция, тайный счёт проданных, метка визита покупателя;
     чужие id из подделанного сейва выкидываем — комплект собирается только из ARTIFACTS */
  if (!S.art || typeof S.art !== "object") S.art = {};
  for (const k in S.art) if (!ARTIFACTS.some(a => a.id === k)) delete S.art[k];
  if (!Number.isInteger(S.sold) || S.sold < 0) S.sold = 0;
  if (!Number.isFinite(S.buyerAt) || S.buyerAt < 0) S.buyerAt = 0;
  /* Врата и концовки (0.0.20): счётчик пробуждений, мета-прогрессия, ключ концовки */
  if (!Number.isInteger(S.wakes) || S.wakes < 0) S.wakes = 0;
  if (!S.meta || typeof S.meta !== "object") S.meta = {};
  if (!Number.isInteger(S.meta.runs) || S.meta.runs < 0) S.meta.runs = 0;
  if (!Array.isArray(S.meta.ends) || S.meta.ends.length !== 3) S.meta.ends = [false, false, false];
  S.meta.ends = S.meta.ends.map(e => !!e);
  if (!S.meta.kapt || typeof S.meta.kapt !== "object") S.meta.kapt = {};
  if (S.ended !== undefined && typeof S.ended !== "string") S.ended = 0; // ключ концовки: строка или сброс
  /* Навыки за рубли (0.0.13): заряды и метка кулдауна; в старых сохранениях их просто нет */
  if (!S.skillCh || typeof S.skillCh !== "object") S.skillCh = {};
  for (const k in S.skillCh) if (!Number.isInteger(S.skillCh[k]) || S.skillCh[k] < 0) S.skillCh[k] = 0;
  if (!S.skillCd || typeof S.skillCd !== "object") S.skillCd = {};
  for (const k in S.skillCd) if (!Number.isFinite(S.skillCd[k]) || S.skillCd[k] < 0) S.skillCd[k] = 0;
  /* [ФИКС 1] Проверка квоты в сохранении (quota, left, lives, t0, streak)
     ЧТО: если в S.q нет числового t0 или других полей — квота удаляется, а кривой streak обнуляется.
     ЗАЧЕМ: без t0 функция nextQuota() считала S.total - undefined = NaN, квота становилась NaN, кнопка «Выплатить» вечно серая,
     и три провала подряд заканчивали игру. NaN в streak тихо ломал подсказку.
     БЕЗ ЭТОГО: старое или подделанное сохранение может «сломать» квоту, и игра станет непроходимой. */
  if (S.q) {
    const bad = !(Number.isFinite(S.q.quota) && S.q.quota >= 0 &&
                  Number.isFinite(S.q.left)  && S.q.left  >= 0 &&
                  Number.isFinite(S.q.lives) && S.q.lives >= 1 &&
                  Number.isFinite(S.q.t0)    && S.q.t0    >= 0);
    if (bad) delete S.q;
    else if (!Number.isInteger(S.q.streak)) S.q.streak = 0;
  }
}
sanitize();
if (migrateSave) save(); // схема 0 → перезапись primary конвертом схемы 1 (save() копирует в резерв — там уже сырой legacy)
if (afterRestoreSave) { try { save(true); } catch (e) {} } // сразу пишем валидный primary, затем backup — не ждём 5 с автосохранения
