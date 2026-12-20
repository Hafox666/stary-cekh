/* game.js — игровой цикл: FPS-лимит, gameFrame/every/stopEvery, главный тик экономики */


/* ИГРОВОЙ ЦИКЛ И ОГРАНИЧЕНИЕ FPS (30 / 60 / 120).
   Один requestAnimationFrame-цикл (gameLoop) управляет ВСЕМИ игровыми таймингами. Кадры сверх лимита пропускаются,
   поэтому лимит реально снижает частоту обновления логики и JS-анимаций (вращение, тряска, мини-игры, печать диалога).
   • gameFrame(cb) / cancelGameFrame(id) — как requestAnimationFrame, но с учётом лимита FPS.
   • every(мс, fn) / stopEvery(t) — как setInterval, но тикает от кадров игры; every(0, fn) = «каждый кадр».
   • Скорость игры не зависит от FPS: логика считает реальное прошедшее время (dt), а не число кадров.
   • Когда вкладка скрыта, браузер не даёт кадров — цикл тогда шагает раз в секунду (запасной таймер), как и раньше.
   • CSS-анимации (покачивание значков, мигание экрана) не ограничиваются: браузер рисует их сам. */
const FPS_OPTIONS = [30, 60, 120];
const GAME = {fps: 60, last: 0, measured: 0, mt: 0, mn: 0, paused: false};
const frameQueue = new Map(), loopTimers = [];
let frameSeq = 0;
function gameFrame(cb) { const id = ++frameSeq; frameQueue.set(id, cb); return id; }
function cancelGameFrame(id) { frameQueue.delete(id); }
function every(ms, fn, always) { const t = {ms, acc: 0, fn, always: !!always}; loopTimers.push(t); return t; } // always=true — тикает даже на паузе
function stopEvery(t) { const i = loopTimers.indexOf(t); if (i >= 0) loopTimers.splice(i, 1); }
function gameStep(now, hidden) {
  if (!GAME.last) { GAME.last = now; return; }
  const ms = now - GAME.last;
  if (!hidden && ms < 1000 / GAME.fps - 2) return; // кадр сверх лимита FPS — пропускаем
  GAME.last = now;
  if (now - GAME.mt >= 1000) { GAME.measured = Math.round(GAME.mn * 1000 / (now - GAME.mt)); GAME.mn = 0; GAME.mt = now; }
  GAME.mn++;
  if (GAME.paused) { // ПАУЗА (меню Debug): логика и кадры игры стоят, тикают только таймеры с always (инфо Debug, печать диалога)
    [...loopTimers].forEach(t => {
      if (!t.always || !loopTimers.includes(t)) return;
      t.acc += ms;
      if (t.acc >= t.ms) { t.acc %= t.ms; t.fn(); }
    });
    return;
  }
  const queued = [...frameQueue]; frameQueue.clear();
  queued.forEach(([id, cb]) => cb(now));
  [...loopTimers].forEach(t => {
    if (!loopTimers.includes(t)) return; // таймер могли остановить внутри этого же кадра
    t.acc += ms;
    if (t.ms <= 0) t.fn();
    else if (t.acc >= t.ms) { t.acc %= t.ms; t.fn(); }
  });
}
function gameLoop(t) { requestAnimationFrame(gameLoop); gameStep(t, false); }
function startGameLoop() {
  requestAnimationFrame(gameLoop);
  setInterval(() => { if (document.hidden) gameStep(performance.now(), true); }, 1000); // вкладка скрыта: кадров нет
}
function setFps(n) { // применить лимит; сохраняется вместе с игрой (save → S.fps)
  GAME.fps = FPS_OPTIONS.includes(n) ? n : 60;
  const b = document.getElementById("fpstog");
  if (b) b.textContent = "FPS: " + GAME.fps;
  dlog("SYS", "лимит FPS: " + GAME.fps);
}

let lastTick = performance.now(), lastRender = 0;
every(0, () => { // каждый кадр игры; доход считается по реальному dt, а перерисовка списка — не чаще раза в 100 мс
  const now = performance.now(), dt = (now - lastTick) / 1000 * DBG.speed; // DBG.speed — ускорение времени для отладки
  lastTick = now;
  /* [ФИКС 9] Отладочное ускорение времени не режет доход
     ЧТО: при DBG.speed > 1 «длинный» тик (dt > 5) просто догоняет добычу (не больше 60 сек), без множителя офлайна 0.5.
     ЗАЧЕМ: при ×20 даже 300 мс подвисания давали dt = 6 и считались «отсутствием», из-за чего доход в тестах делился пополам.
     БЕЗ ЭТОГО: проверять экономику на ускоренном времени было бы нельзя. В обычной игре (speed = 1) поведение прежнее. */
  if (dt > 5) {
    if (DBG.speed > 1) {
      const g = perSec() * Math.min(dt, 60);
      S.gems = Math.min(MAXN, S.gems + g);
      S.total = Math.min(MAXN, S.total + g);
      render();
    } else {
      grantAway(dt);
    }
    return;
  }
  if (S.over || DLG.active) return;
  S.shift = (S.shift || 0) + dt; // время текущей смены (секунды) — по нему считается награда в рублях
  S.playT = (S.playT || 0) + dt; // наигранное время всего (0.0.35): те же условия, что у S.shift
  S.dayT = (S.dayT || 0) + dt; // суточный цикл (0.0.18): ночь — последние NIGHT_LEN секунд; границу ловит basement.js
  if (hz && HAZARDS[hz.type].drain) S.gems *= 1 - HAZARDS[hz.type].drain * dt; // кровотечение забирает часть деталей
  if (S.q) { S.q.left -= dt; if (S.q.left <= 0) settle(); qUpdate(); }
  const a = perSec() * dt;
  if (a > 0) {
    S.gems = Math.min(MAXN, S.gems + a); S.total = Math.min(MAXN, S.total + a);
    if (now - lastRender >= 100) { lastRender = now; render(); }
  }
});