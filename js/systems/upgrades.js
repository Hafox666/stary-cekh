/* upgrades.js (systems) — улучшения: логика покупки, открытие цепочек, защитный
   потолок clampOwn (вызов — в main.js). Данные (UPS, ICONS, TIERS, MULT) —
   в js/data/upgrades.js, грузится раньше, в слое data. */

/* [ФИКС 2] Общий потолок для всех улучшений (SOFT_MAX)
   ЧТО: каждое улучшение ограничивается своим max, а если max не задан — числом 500.
   ЗАЧЕМ: раньше ограничивались только малые шестерёнки и полировка. Подделав в сохранении, например, станок = 1 000 000,
   можно было получить миллионы деталей в секунду. 500 — заведомо больше, чем реально достижимо в игре.
   БЕЗ ЭТОГО: безлимитные улучшения (ключ, помощник, станок, конвейер, молоток и т.д.) можно накрутить через localStorage.
   Вызывается после блока TIERS (js/data/upgrades.js), когда уже известен max полировки. */
function clampOwn() {
  const SOFT_MAX = 500;
  for (const u of UPS) S.own[u.id] = Math.min(S.own[u.id] || 0, u.max || SOFT_MAX);
  invalidateCache(); // числа улучшений могли измениться
}
const listL = document.getElementById("listL"), listR = document.getElementById("listR"), listC = document.getElementById("listC");
const lastIn = {};
const UNLOCK_AT = 2; // сколько штук предыдущего улучшения нужно для открытия (C1)
const isLocked = u => u.prev && !(S.own[u.id] > 0) && (S.own[u.prev] || 0) < UNLOCK_AT;
const btns = {};
UPS.forEach(u => {
  const b = document.createElement("button");
  b.className = "up";
  b.innerHTML = '<span class="lft"><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[u.id] || "") + '</svg></span><span><b>' + u.name + ' <span class="own"></span></b><small>' + u.desc + '</small></span></span><span class="cost"></span>';
  b.onclick = () => {
    invalidateCache(); // нажатие на любое улучшение сбрасывает кэш добычи
    const c = cost(u);
    if (S.gems >= c && (S.own[u.id] || 0) < (u.max || Infinity) && !isLocked(u)) { S.gems -= c; S.own[u.id] = (S.own[u.id]||0) + 1; invalidateCache(); dlog("BUY", u.name + " → " + S.own[u.id] + " (−" + fmt(c) + ")"); render(); }
  };
  const key = u.room === "c" ? "c" : u.auto ? "r" : "l";
  u.prev = lastIn[key] || null; lastIn[key] = u.id;
  u.prevName = u.prev ? UPS.find(x => x.id === u.prev).name : "";
  (u.room === "c" ? listC : u.auto ? listR : listL).appendChild(b); btns[u.id] = b;
});
