/* state.js — игровое состояние S: создание, загрузка из localStorage, sanitize() */

let S = {gems:0, total:0, own:{}};
try { const r = localStorage.getItem(KEY); if (r) S = Object.assign(S, JSON.parse(r)); } catch (e) {}
/* Защита от повреждённого сохранения и переполнения чисел */
function sanitize() {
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