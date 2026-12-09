/* popups.js — очередь тостов: showToast/note */

/* Очередь уведомлений: не перебивают друг друга (C5) */
let toastQueue = [], toastTimer = null;
function nextToast() {
  const t = toastQueue.shift();
  if (!t) { toastTimer = null; toastEl.hidden = true; toastEl.style.background = "#2f6b3a"; return; }
  toastEl.textContent = t.text; toastEl.style.background = t.color; toastEl.hidden = false;
  toastTimer = setTimeout(nextToast, t.ms);
}
function showToast(text, ms, color) {
  dlog("TOAST", text);
  if (toastQueue.length >= 4) toastQueue.shift();
  toastQueue.push({text, ms: ms || 4000, color: color || "#2f6b3a"});
  if (!toastTimer) nextToast();
}
function note(msg, color) { showToast(msg, 4000, color); }
const toastEl = document.getElementById("toast");