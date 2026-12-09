/* navigation.js — комнаты: темы, точки, свайпы, ресайз */

const rooms = document.getElementById("rooms"), dotsEl = document.getElementById("dots");
function applyTheme(lo, f) {
  const root = document.documentElement, t = root.dataset.theme;
  const mode = t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
  const DEF = mode === "dark" ? {ink:"#f1eeff", "on-accent":"#150f33"} : {ink:"#1d1740", "on-accent":"#ffffff"};
  const A = Object.assign({}, DEF, ACTIVE[lo][mode]), B = Object.assign({}, DEF, ACTIVE[Math.min(lo + 1, ACTIVE.length - 1)][mode]);
  for (const k in A) root.style.setProperty("--" + k, mix(A[k], B[k], f));
}
let ACTIVE = [], dotBtns = [], curRoom = 1, resizing = false, DEBUG_ON = false;
const isOpen = r => r.dbg ? DEBUG_ON : (!r.lock || S.basement);
function refreshRooms() {
  ACTIVE = ROOMS.filter(isOpen);
  ROOMS.forEach(r => {
    if (r.sec) document.getElementById(r.sec).hidden = !isOpen(r);
    if (!isOpen(r)) document.getElementById(r.bg).style.opacity = 0;
  });
  dotsEl.innerHTML = "";
  dotBtns = ACTIVE.map((r, i) => {
    const b = document.createElement("button");
    b.textContent = r.name;
    b.onclick = () => { swipeCancel(); rooms.scrollTo({left: i * rooms.clientWidth, behavior: "smooth"}); }; // откат свайпа не должен перебивать выбор комнаты
    dotsEl.appendChild(b);
    return b;
  });
  mark();
}
refreshRooms();
function mark() {
  const i = Math.round(rooms.scrollLeft / rooms.clientWidth);
  if (!resizing) curRoom = i; // запоминаем комнату для поворота экрана (A5)
  dotBtns.forEach((b, j) => b.setAttribute("aria-current", j === i));
}
/* [ВЫСОТА КОМНАТ] Все комнаты стоят в одной горизонтальной ленте, и её высота равнялась самой высокой комнате: когда в соседней комнате (мастерской, автоматике)
   появлялось много улучшений, в короткой комнате («Цех») под содержимым появлялась пустота, и страницу можно было прокручивать вниз «в никуда».
   Теперь высота ленты = высота показанной комнаты (при свайпе плавно переходит к высоте соседней). Без этого пустота возвращается. */
function fitRooms() {
  const secs = [...rooms.querySelectorAll(".room")].filter(e => !e.hidden);
  if (!secs.length) return;
  const p = Math.max(0, Math.min(secs.length - 1, rooms.scrollLeft / (rooms.clientWidth || 1)));
  const lo = Math.floor(p), f = p - lo, hs = secs.map(e => e.offsetHeight);
  const h = lo + 1 < secs.length ? hs[lo] * (1 - f) + hs[lo + 1] * f : hs[lo];
  rooms.style.height = Math.ceil(h) + "px";
}
const roomsRO = typeof ResizeObserver === "function" ? new ResizeObserver(fitRooms) : null; // высота комнаты изменилась (новые улучшения, перенос строк)
if (roomsRO) rooms.querySelectorAll(".room").forEach(e => roomsRO.observe(e));
function fade() {
  fitRooms();
  const p = Math.max(0, Math.min(ACTIVE.length - 1, rooms.scrollLeft / rooms.clientWidth));
  const lo = Math.floor(p), f = p - lo;
  ACTIVE.forEach((r, i) => {
    const el = document.getElementById(r.bg);
    el.style.zIndex = -100 + i;
    el.style.opacity = i === lo ? 1 : i === lo + 1 ? f : 0;
  });
  applyTheme(lo, f);
}
rooms.addEventListener("scroll", () => { mark(); fade(); });
/* [СВАЙП ПО ОДНОЙ КОМНАТЕ] Быстрый «бросок» пальцем перелетал сразу через 2-3 комнаты. За один свайп листается не больше
   одной комнаты: CSS scroll-snap-stop: always (.room) не даёт проскочить точки остановки, а этот код — запасной вариант
   для браузеров без него. Защиты от гонок (прежний вариант их не имел — см. журнал [11]):
   • Палец, поймавший ленту во время отката, ДОКРУЧИВАЕТ её мгновенно до цели отката (swipeTarget) — новый жест начинается
     от комнаты, куда лента возвращалась, а не от случайной точки перелёта (иначе свайп «наследовал» чужую анимацию
     и летел ещё на 2-3 комнаты).
   • Пока идёт откат, события scroll не перезапускают swipeSettle; флаг swipeTarget снимается, когда лента доехала.
   • Навигация точками/кнопкой Debug/поворотом отменяет отложенный откат (swipeCancel) — иначе он мог перебить выбор комнаты. */
let swipeFrom = null, swipeTouching = false, swipeTimer = 0, swipeTarget = null;
function swipeFinishAnim() { // мгновенно завершить недокрученный откат (вызывается из touchstart)
  rooms.style.scrollBehavior = "auto"; // CSS scroll-behavior: smooth сделал бы прыжок снова плавным
  rooms.scrollLeft = swipeTarget;
  rooms.style.scrollBehavior = "";
  swipeTarget = null;
}
function swipeCancel() { clearTimeout(swipeTimer); swipeFrom = null; swipeTarget = null; } // висящий/идущий откат больше не нужен
rooms.addEventListener("touchstart", () => {
  if (swipeTarget !== null) swipeFinishAnim(); // откат догоняется мгновенно — жест дальше от комнаты, к которой лента возвращалась
  if (swipeFrom === null) swipeFrom = Math.round(rooms.scrollLeft / (rooms.clientWidth || 1));
  /* если swipeFrom ещё задан — палец поймал ленту в полёте (инерция или ожидание отката).
     Опорная комната НЕ перезахватывается с середины полёта: новый жест продолжает цепочку
     прежнего, и ограничитель «одна комната» считается от неё — иначе пара быстрых свайпов
     суммарно уносила ленту на 2-3 комнаты. */
  swipeTouching = true;
}, {passive: true});
const swipeEnd = () => { swipeTouching = false; clearTimeout(swipeTimer); swipeTimer = setTimeout(swipeSettle, 160); };
rooms.addEventListener("touchend", swipeEnd, {passive: true});
rooms.addEventListener("touchcancel", swipeEnd, {passive: true});
rooms.addEventListener("scroll", () => {
  if (swipeTarget !== null) { // откат в пути: ждём прибытия и не даём событиям перезапустить settle
    if (Math.abs(rooms.scrollLeft - swipeTarget) < 2) swipeTarget = null;
    return;
  }
  if (swipeFrom !== null && !swipeTouching) { clearTimeout(swipeTimer); swipeTimer = setTimeout(swipeSettle, 160); }
});
function swipeSettle() {
  if (swipeFrom === null || swipeTouching) return;
  const w = rooms.clientWidth || 1, now = Math.round(rooms.scrollLeft / w);
  if (Math.abs(now - swipeFrom) > 1) {
    swipeTarget = (swipeFrom + Math.sign(now - swipeFrom)) * w;
    rooms.scrollTo({left: swipeTarget, behavior: "smooth"});
  }
  swipeFrom = null;
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", fade);
rooms.style.scrollBehavior = "auto";
rooms.scrollLeft = rooms.clientWidth * ACTIVE.findIndex(r => r.home);
mark(); fade();
rooms.style.scrollBehavior = "";
/* Поворот/ресайз: сохраняем текущую комнату, а не старые пиксели (A5) */
addEventListener("resize", () => {
  resizing = true;
  swipeCancel(); // поворот сам ставит ленту на комнату — висящий откат после него не нужен
  rooms.style.scrollBehavior = "auto";
  rooms.scrollLeft = curRoom * rooms.clientWidth;
  mark(); fade();
  setTimeout(() => { rooms.style.scrollBehavior = ""; resizing = false; }, 150);
});