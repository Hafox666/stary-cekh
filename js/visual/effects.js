/* effects.js — эффекты: счётчик CPS/режим ×2, тряска экрана */

/* Счётчик кликов, множитель ×2 и тряска экрана */
const CPS_ON = 6, CPS_OFF = 4;
const SHAKE_MAX = 6; // максимальная амплитуда тряски, px (раньше 10 — было слишком сильно)
const clicks = [];
let frenzy = false, shakeAmp = 0;
function cpsNow() {
  const now = performance.now();
  while (clicks.length && now - clicks[0] > 1000) clicks.shift();
  return clicks.length;
}
every(100, () => {
  const c = cpsNow(), was = frenzy;
  if (!frenzy && c >= CPS_ON) frenzy = true;
  else if (frenzy && c < CPS_OFF && !DBG.frenzy) frenzy = false;
  const el = document.getElementById("cps");
  el.textContent = "Кликов в секунду: " + c + (frenzy ? " · ×2 активен" : "");
  el.classList.toggle("hot", frenzy);
  if (was !== frenzy) { dlog("SYS", "режим ×2: " + (frenzy ? "вкл" : "выкл")); render(); }
});
const mainEl = document.querySelector("main"), shakeEls = [...document.querySelectorAll(".bg")];
const noMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
function shakeLoop() {
  if (!frenzy && shakeAmp < 0.1) { gameFrame(shakeLoop); return; } // нечего трясти (B3)
  const target = frenzy && !noMotion ? Math.min(SHAKE_MAX, Math.max(1, 1.2 + (cpsNow() - CPS_ON) * 0.7)) : 0;
  shakeAmp += (target - shakeAmp) * 0.2;
  if (shakeAmp > 0.15) {
    const x = (Math.random() * 2 - 1) * shakeAmp, y = (Math.random() * 2 - 1) * shakeAmp;
    mainEl.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    shakeEls.forEach(e => e.style.transform = "translate(" + (-x).toFixed(1) + "px," + (-y).toFixed(1) + "px) scale(1.04)");
  } else if (mainEl.style.transform) {
    mainEl.style.transform = "";
    shakeEls.forEach(e => e.style.transform = "");
  }
  gameFrame(shakeLoop);
}
gameFrame(shakeLoop);