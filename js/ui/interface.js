/* interface.js — интерфейс: render(), клик по шестерне, кнопка FPS */

/* [ФИКС 7] Экран обновляется через setText (счёт, скорость, всего изготовлено)
   ЧТО: элементы ищутся один раз (scoreEl, rateEl, totalEl), а текст меняется только если он действительно изменился.
   ЗАЧЕМ: render() вызывается около 10 раз в секунду; прямое присваивание textContent каждый раз нагружает браузер,
   даже когда строка та же. БЕЗ ЭТОГО: лишняя работа с DOM и просадка плавности на слабых телефонах. */
const scoreEl = document.getElementById("score"), rateEl = document.getElementById("rate"), totalEl = document.getElementById("total");
function render() {
  drawGear();
  drawFinish();
  drawMinis();
  setText(scoreEl, fmt(S.gems));
  setText(rateEl, "+" + fmtD(perClick()) + " за клик, " + fmtD(perSec()) + " в секунду");
  setText(totalEl, "Всего изготовлено: " + fmt(S.total));
  const lockSeen = {}; // сколько закрытых уже показано в каждом списке
  UPS.forEach(u => {
    const b = btns[u.id], c = cost(u), n = S.own[u.id] || 0;
    const lock = isLocked(u); // закрытое улучшение показывается с подсказкой (C1)
    /* Закрытые улучшения: показываем только ближайшее закрытое, остальные прячем, чтобы 50 замков не загромождали список. */
    const lk = u.room === "c" ? "c" : u.auto ? "r" : "l";
    let hide = false;
    if (lock) { if (lockSeen[lk]) hide = true; else lockSeen[lk] = true; }
    b.style.display = hide ? "none" : "";
    /* [ФИКС 8] Удалена мёртвая строка b.style.display = ""
       ЧТО: убрали сброс display у кнопки улучшения на каждом кадре.
       ЗАЧЕМ: кнопки больше не прячутся (закрытые просто disabled с подсказкой), строка ничего не делала.
       БЕЗ ЭТОГО: ничего не сломается, просто осталась бы лишняя работа браузера. */
    const maxed = n >= (u.max || Infinity);
    b.disabled = lock || maxed || S.gems < c;
    setText(b.querySelector(".cost"), lock ? "—" : maxed ? "Макс" : fmt(c));
    if (u.id !== "polish" || lock) setText(b.querySelector("small"), lock ? "Откроется после «" + u.prevName + "» ×" + UNLOCK_AT : u.desc);
    setText(b.querySelector(".own"), n ? "×" + n : "");
  });
  const pl = Math.min(S.own.polish || 0, TIERS.length - 1);
  if (!isLocked(UPS.find(u => u.id === "polish"))) setText(btns.polish.querySelector("small"), pl >= TIERS.length - 1
    ? "Максимум: " + TIERS[pl].n + " шестерня"
    : "Далее: " + TIERS[pl + 1].n + " · ×" + MULT + " ко всей добыче");
  heartUI(); // панель сердца в подвале: цена кормления зависит от деталей на складе
}

const gem = document.getElementById("gem"), stage = document.getElementById("stage");
gem.addEventListener("click", e => {
  gearClick();
  const g = perClick();
  S.gems = Math.min(MAXN, S.gems + g); S.total = Math.min(MAXN, S.total + g);
  const p = document.createElement("span");
  p.className = "pop"; p.textContent = "+" + fmtD(g);
  const r = stage.getBoundingClientRect();
  const hasPos = e.clientX || e.clientY;
  p.style.left = (hasPos ? e.clientX - r.left : r.width / 2) - 10 + "px";
  p.style.top = (hasPos ? e.clientY - r.top : r.height / 2) - 20 + "px";
  stage.appendChild(p);
  setTimeout(() => p.remove(), 800);
  render();
});
document.getElementById("fpstog").onclick = () => { setFps(FPS_OPTIONS[(FPS_OPTIONS.indexOf(GAME.fps) + 1) % FPS_OPTIONS.length]); save(); };