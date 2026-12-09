/* save.js — ключ сохранения, потолок чисел MAXN, функция save().
   Само чтение localStorage находится в core/state.js рядом с созданием S:
   выполнять его здесь нельзя — S ещё не существует. */

const KEY = "crystal-clicker-v1";
const MAXN = 1e18;
function save() { S.t = Date.now(); S.fps = GAME.fps; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }