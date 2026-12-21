/* save.js — ключи и схема сохранения, потолок чисел MAXN, функция save().
   Схема 1 (0.0.30): {"schema":1,"gameVersion":"<GAME_VERSION>","state":{...}}.
   S остаётся плоским игровым состоянием; конверт собирается только здесь и в
   core/state.js (загрузка). Перед записью предыдущий сейв — в резервную копию.
   Само чтение localStorage — в core/state.js (S там создаётся). */

const KEY = "crystal-clicker-v1"; // ЗНАЧЕНИЕ НЕ МЕНЯТЬ — существующие сейвы живут здесь
const BACKUP_KEY = "crystal-clicker-v1-backup";
const CORRUPT_KEY = "crystal-clicker-v1-corrupt"; // диагностический карантин битого primary — НЕ рабочий резерв
const SAVE_SCHEMA = 1;
const SAVE_FAIL_NOTICE = "Не удалось сохранить прогресс (хранилище недоступно)";
const MAXN = 1e18;
/* save(afterRestore): конверт собирается только здесь. Обычный вызов — прежний rolling backup (prev → BACKUP_KEY).
   save(true) — первая запись сразу после восстановления: пропускает rolling (прежний KEY мог быть битым!),
   сначала пишет валидный primary, и ТОЛЬКО после его успешной записи — валидный backup той же строкой.
   Любая ошибка setItem (квота/приватный режим) не выходит наружу — ставится SAVE_NOTICE и тост. */
function save(afterRestore) {
  S.t = Date.now();
  try { S.fps = GAME.fps; } catch (e) {} // при миграции схемы 0/восстановлении на этапе state.js GAME ещё в TDZ
  try {
    const str = JSON.stringify({schema: SAVE_SCHEMA, gameVersion: GAME_VERSION, state: S});
    if (afterRestore) {
      localStorage.setItem(KEY, str);
      localStorage.setItem(BACKUP_KEY, str);
    } else {
      const prev = localStorage.getItem(KEY);
      if (prev != null) localStorage.setItem(BACKUP_KEY, prev); // rolling backup — предыдущее значение KEY
      localStorage.setItem(KEY, str);
    }
  } catch (e) {
    SAVE_NOTICE = SAVE_FAIL_NOTICE;
    try { if (typeof showToast === "function") showToast(SAVE_FAIL_NOTICE, 6000, "#a3202e"); } catch (_) {}
  }
}
