/* selfcheck.js — самопроверка загрузки (0.0.15, дополнено 0.0.17).
   Подключён ПОСЛЕДНИМ, после main.js: даже если main.js оборвался на полпути,
   этот файл всё равно выполнится и покажет диагноз вместо тихой поломки.
   Проверка только ЧИТАЕТ глобалы — сама ничего не лечит и не ломает в игре. */

/* КЛЮЧЕВЫЕ ГЛОБАЛЫ по слоям: "имена | файл, который их должен дать".
   typeof через eval в глобальной области: const/let на window не попадают,
   поэтому проверка вида window[X] здесь не подходит. Ошибка чтения имени
   (например TDZ — объявлено let/const, но не инициализировано) = сломан. */
const SELF_NEED = [
  "dlog, fmt, fmtD, setText, el, GAME_VERSION | js/data/config.js",
  "ROOMS | js/data/rooms.js",
  "PERSONAS, FACES | js/data/faces.js",
  "ARTIFACTS, ART_SETS | js/data/artifacts.js",
  "KEY, BACKUP_KEY, SAVE_SCHEMA, MAXN, save | js/data/save.js",
  "S, sanitize, SAVE_NOTICE | js/core/state.js",
  "EVT, rnd, quietUntil | js/core/events.js",
  "GAME, gameFrame, every, startGameLoop, setFps | js/core/game.js",
  "cost, perClick, perSec, Q, qStart, qUpdate, grantAway | js/systems/economy.js",
  "UPS, ICONS, TIERS, UNLOCK_AT, MULT | js/data/upgrades.js",
  "clampOwn, isLocked, btns | js/systems/upgrades.js",
  "HAZ_SVG | js/visual/hazardSprites.js",
  "HAZARDS, spawnHaz, clearHaz | js/systems/hazards.js",
  "BONUSES, spawnBonus, clearBonus, buffMult | js/systems/bonuses.js",
  "PERMS, useSkill, commitShift, startNewShift | js/systems/shifts.js",
  "BSM_AT, openBasement, feedHeart, afterReset | js/systems/basement.js",
  "HORRORS, spawnHorror, clearHorror, hrTog | js/systems/horror.js",
  "DIALOGS, GOSSIP | js/data/dialogs.js",
  "startDialog, DLG, TALKS, startTalk | js/systems/petrovich.js",
  "ENDINGS, endType, endRun, newRun, drawEnd | js/systems/endings.js",
  "render | js/ui/interface.js",
  "openShift, closeShift, drawSkillBar | js/ui/shop.js",
  "showToast, note | js/ui/popups.js",
  "applyTheme, refreshRooms, fade | js/ui/navigation.js",
  "DBG | js/ui/debug.js",
  "drawFinish, drawGear | js/visual/factory.js",
  "gearClick, autoRaw | js/visual/machines.js",
  "cpsNow, shakeLoop | js/visual/effects.js"
];

function selfHas(name) {
  try { return (0, eval)("typeof " + name) !== "undefined"; }
  catch (e) { return false; } // TDZ и прочие ошибки чтения = глобал сломан
}

const SELF_MISSING = [];
for (const row of SELF_NEED) {
  const i = row.indexOf(" | ");
  for (const n of row.slice(0, i).split(",")) {
    const name = n.trim();
    if (!selfHas(name)) SELF_MISSING.push(name + " — " + row.slice(i + 3));
  }
}

(function selfCheckReport() {
  const msgs = [];
  if (selfHas("INIT_ERRORS") && INIT_ERRORS.length) for (const t of INIT_ERRORS) msgs.push("ошибка запуска: " + t);
  if (!selfHas("__CEKH_INIT_OK")) msgs.push("инициализация в js/main.js не завершилась");
  for (const t of SELF_MISSING) msgs.push("не найден: " + t);
  if (!msgs.length) { try { dlog("SYS", "самопроверка загрузки: OK"); } catch (e) {} return; }
  try { console.error("[Старый цех] загрузка неполная:\n" + msgs.join("\n")); } catch (e) {}
  try { dlog("ERR", "самопроверка: " + msgs.length + " проблем: " + msgs.join("; ")); } catch (e) {}
  /* Экранное сообщение. Стили инлайн: полагаться на css/ тоже нельзя —
     вместе с файлами игры он мог не загрузиться. */
  try {
    const box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(10,5,7,.85);display:flex;align-items:center;justify-content:center;padding:20px;";
    const card = document.createElement("div");
    card.style.cssText = "max-width:520px;max-height:85vh;overflow:auto;background:#241418;color:#f3e9e4;border:1px solid #7c2d3a;border-radius:12px;padding:20px;font:15px/1.5 system-ui,sans-serif;";
    const h = document.createElement("h2");
    h.textContent = "Игра загрузилась не полностью";
    h.style.cssText = "margin:0 0 8px;font-size:19px;color:#ff8a9a";
    const p = document.createElement("p");
    p.textContent = "Не хватает файлов или нарушен порядок подключения скриптов (см. WORKFLOW.md, п. 2). Попробуйте обновить страницу (F5).";
    p.style.cssText = "margin:0 0 12px";
    const ul = document.createElement("ul");
    ul.style.cssText = "margin:0 0 14px;padding-left:20px;color:#e7b9c0;font:13px/1.6 ui-monospace,monospace;max-height:38vh;overflow:auto";
    for (const m of msgs) { const li = document.createElement("li"); li.textContent = m; ul.appendChild(li); }
    const btn = document.createElement("button");
    btn.textContent = "Закрыть и попробовать играть";
    btn.style.cssText = "padding:10px 14px;border:1px solid #7c2d3a;border-radius:8px;background:#3a1e24;color:#f3e9e4;font:inherit;cursor:pointer";
    btn.onclick = () => box.remove();
    card.append(h, p, ul, btn);
    box.appendChild(card);
    document.body.appendChild(box);
  } catch (e) {} // нет DOM — остаётся запись в консоли и журнале ERR
})();
