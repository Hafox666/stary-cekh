/* save.js — ключи и схема сохранения, потолок чисел MAXN, функция save().
   Схема 1 (0.0.30): {"schema":1,"gameVersion":"<GAME_VERSION>","state":{...}}.
   S остаётся плоским игровым состоянием; конверт собирается только здесь и в
   core/state.js (загрузка). Перед записью предыдущий сейв — в резервную копию.
   Само чтение localStorage — в core/state.js (S там создаётся). */

const KEY = "crystal-clicker-v1"; // ЗНАЧЕНИЕ НЕ МЕНЯТЬ — существующие сейвы живут здесь
const BACKUP_KEY = "crystal-clicker-v1-backup";
const SAVE_SCHEMA = 1;
const MAXN = 1e18;
function save() {
  S.t = Date.now();
  try { S.fps = GAME.fps; } catch (e) {} // при миграции схемы 0 на этапе state.js GAME ещё в TDZ/не объявлен
  const envelope = {schema: SAVE_SCHEMA, gameVersion: GAME_VERSION, state: S};
  try {
    const prev = localStorage.getItem(KEY);
    if (prev != null) localStorage.setItem(BACKUP_KEY, prev); // rolling backup — предыдущее значение KEY
    localStorage.setItem(KEY, JSON.stringify(envelope));
  } catch (e) {}
}
