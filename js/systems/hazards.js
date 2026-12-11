/* hazards.js — опасности: HAZARDS, состояние, спавн/очистка, мини-игры */

/* ОПАСНОСТИ. Чтобы добавить новую: запись в HAZARDS + спрайт в HAZ_SVG с тем же ключом.
   taps — сколько нажатий нужно, click/auto — множитель добычи кликом и автоматикой, mults — работают ли множители. */
const HAZARDS = {
  water: {title:"Прорвало трубу!", msg:"Добыча −50%. Жми на воду!", taps:6, click:.5, auto:.5, mults:true, color:"#1f7fd6"},
  fire:  {title:"Пожар!", msg:"Добыча стоит. Туши огонь!", taps:8, click:0, auto:0, mults:true, color:"#d9480f"},
  spark: {title:"Короткое замыкание!", msg:"Множители выкл.", taps:6, click:1, auto:1, mults:false, color:"#a37800"},
  oil:   {title:"Протечка масла!", msg:"Клики −50%. Вытри!", taps:5, click:.5, auto:1, mults:true, color:"#4a3524"}
};
let hz = null, nextHazAt = performance.now() + rnd(EVT.first);
const hzEl = document.getElementById("hz"), hzBar = document.getElementById("hzbar"), hzFx = document.getElementById("hzfx");
const hzClick = () => (hz ? HAZARDS[hz.type].click : 1) * hrFactor("click");
const hzAuto = () => (hz ? HAZARDS[hz.type].auto : 1) * hrFactor("auto");
const hzMults = () => hz ? HAZARDS[hz.type].mults : true;
function placeHaz() {
  const px = parseFloat(hzEl.style.left) || 0, py = parseFloat(hzEl.style.top) || 0;
  const kx = innerWidth / 100, ky = innerHeight / 100;
  let x, y, tries = 0;
  do {
    x = 6 + Math.random() * 60; y = 22 + Math.random() * 40; tries++;
  } while (tries < 30 && Math.hypot((x - px) * kx, (y - py) * ky) < 150);
  hzEl.style.left = x + "%";
  hzEl.style.top = y + "%";
}
function spawnHaz(type) {
  if (hz) return;
  const keys = Object.keys(HAZARDS);
  type = type || keys[Math.floor(Math.random() * keys.length)];
  const H = HAZARDS[type];
  hz = {type, left: H.taps || 0};
  dlog("HAZ", "старт: " + type);
  if (MINI[H.kind]) hzEl.hidden = true;
  else {
    hzEl.innerHTML = HAZ_SVG[type] + '<span class="cnt">' + (H.kind === "hold" ? "" : hz.left) + '</span>';
    hzEl.setAttribute("aria-label", H.title + " Нажми, чтобы устранить");
    hzEl.classList.toggle("holdable", H.kind === "hold");
    placeHaz();
    hzEl.hidden = false;
  }
  hzBar.textContent = H.title + " " + H.msg;
  hzBar.style.background = H.color;
  hzBar.hidden = false;
  hzFx.className = "hzfx " + type;
  document.body.classList.add("hz-" + type);
  if (MINI[H.kind]) MINI[H.kind](); else if (H.kind === "wave") startWave();
  /* [ФИКС 6] Страховочный таймаут для мини-игр bone / wrap / seq
     ЧТО: если за 60 секунд травма не снята, она снимается сама.
     ЗАЧЕМ: если мини-игру физически не получается завершить (сломался тач, конфликт указателей, баг браузера),
     опасность висела вечно и блокировала все новые опасности и хоррор.
     БЕЗ ЭТОГО: игра могла «застрять» навсегда. Таймер сбрасывается в clearHaz(). */
  if (["bone", "wrap", "seq"].includes(H.kind)) hz.timeout = setTimeout(() => { if (hz) clearHaz(); }, 60000);
  render();
}
function clearHaz() {
  if (hz) dlog("HAZ", "снято: " + hz.type);
  if (hz && hz.timeout) clearTimeout(hz.timeout); // ФИКС 6: снимаем страховочный таймер
  if (hz) { document.body.classList.remove("hz-" + hz.type); if (hz.cleanup) hz.cleanup(); }
  hzGame.innerHTML = "";
  hz = null; hzEl.hidden = true; hzBar.hidden = true; hzFx.className = "hzfx";
  nextHazAt = performance.now() + rnd(EVT.hazard); eventDone();
  maybeDropArtifact("цех");
  render();
}
/* ТРАВМЫ НА ПРОИЗВОДСТВЕ: kind — тип мини-игры (пусто = нажатия; wave — движущаяся цель; hold — удержание;
   bone — перетаскивание; wrap — свайпы; seq — последовательность). drain — потеря деталей в секунду (доля). */
Object.assign(HAZARDS, {
  bone:  {title:"Перелом!", msg:"Всё стоит. Собери кость!", kind:"bone", click:0, auto:0, mults:true, color:"#6b6b73"},
  cut:   {title:"Порез!", msg:"Кровотечение. Наложи бинт!", kind:"wrap", click:.5, auto:.5, mults:true, drain:.004, color:"#a3202e"},
  drunk: {title:"Опьянение!", msg:"Клики −40%. Поймай кофе!", kind:"wave", taps:5, click:.6, auto:1, mults:true, color:"#7a3fb0"},
  burn:  {title:"Ожог!", msg:"Прижми холод и держи 3 сек!", kind:"hold", hold:3000, click:.5, auto:.5, mults:true, color:"#c2410c"},
  conc:  {title:"Сотрясение!", msg:"Жми цифры по порядку 1→4", kind:"seq", click:.7, auto:.7, mults:false, color:"#4b5563"}
});
HAZ_SVG.drunk = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 35H70V62a18 18 0 0 1-18 18H38A18 18 0 0 1 20 62Z" fill="#f4efe6" stroke="#8a6d4f" stroke-width="4"/><path d="M70 42h8a10 10 0 0 1 0 20h-8" fill="none" stroke="#8a6d4f" stroke-width="5"/><rect x="24" y="38" width="42" height="10" fill="#6b4226"/><path d="M34 28c-4-6 4-8 0-14M48 28c-4-6 4-8 0-14M62 28c-4-6 4-8 0-14" stroke="#aaa" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
HAZ_SVG.burn = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="#f0c9a8" stroke="#c99a76" stroke-width="4"/><circle cx="50" cy="50" r="20" fill="#e2551d"/><circle cx="50" cy="50" r="10" fill="#ffb347"/><circle cx="50" cy="50" r="46" fill="none" stroke="#7ad7ff" stroke-width="6" stroke-dasharray="289" style="stroke-dashoffset:calc(289px * (1 - var(--p,0)));transform:rotate(-90deg);transform-origin:50% 50%"/></svg>';
const hzGame = document.getElementById("hzgame");
const mk = (tag, cls, css, html) => { const e = document.createElement(tag); e.className = cls; Object.assign(e.style, css); if (html) e.innerHTML = html; hzGame.appendChild(e); return e; };
const hint = t => mk("div", "ghint", {top: "16%"}, t);
const MINI = {
  bone() { // перелом: одна кость, разломанная на три куска зубчатыми линиями; куски нужно перетащить на места
    hint("Перетащи кусочки кости на свои места");
    const W = innerWidth, pw = Math.min(96, (W - 24) / 3), k = pw / 100, ph = 50 * k, cy = innerHeight * 0.46;
    // Силуэт целой кости (поле 300×50): стержень и по два бугра на концах. Тёмная обводка общая, заливка однотонная.
    const SHAPES = '<rect x="20" y="17" width="260" height="16" rx="6"/><circle cx="22" cy="15" r="13"/><circle cx="22" cy="35" r="13"/><circle cx="278" cy="15" r="13"/><circle cx="278" cy="35" r="13"/>';
    // Линии разлома общие для соседних кусков, поэтому куски стыкуются зубцами
    const CUT1 = [[100, 0], [110, 14], [94, 25], [108, 37], [100, 50]], CUT2 = [[200, 0], [193, 13], [207, 24], [192, 36], [200, 50]];
    const pts = a => a.map(p => p.join(",")).join(" "), rev = a => a.slice().reverse();
    const clips = [pts([[0, 0], ...CUT1, [0, 50]]), pts([...CUT1, ...rev(CUT2)]), pts([...CUT2, [300, 50], [300, 0]])];
    const piece = (i, slot) => { // svg одного куска (slot — тень-подсказка на месте сборки)
      const id = "bc" + i + (slot ? "s" : "p"), dark = slot ? "#fff" : "#3b2f22", light = slot ? "#000" : "#eadfc4";
      const edges = [i > 0 ? (i === 1 ? CUT1 : CUT2) : null, i < 2 ? (i === 0 ? CUT1 : CUT2) : null].filter(Boolean)
        .map(e => '<polyline points="' + pts(e) + '" fill="none" stroke="' + dark + '" stroke-width="3.5" stroke-linejoin="round"' + (slot ? ' stroke-dasharray="5 4"' : '') + '/>').join("");
      return '<svg viewBox="' + (i * 100 - 12) + ' 0 124 50" width="100%" height="100%"><defs><clipPath id="' + id + '"><polygon points="' + clips[i] + '"/></clipPath></defs>'
        + '<g clip-path="url(#' + id + ')"' + (slot ? ' opacity=".5"' : '') + '><g fill="' + dark + '" stroke="' + dark + '" stroke-width="7" stroke-linejoin="round">' + SHAPES + '</g>'
        + '<g fill="' + light + '"' + (slot ? ' opacity=".55"' : '') + '>' + SHAPES + '</g></g>' + edges + '</svg>';
    };
    let got = 0;
    [0, 1, 2].forEach(i => {
      const ew = 124 * k, sx = W / 2 - 1.5 * pw + i * pw - 12 * k, sy = cy - ph / 2, size = {width: ew + "px", height: ph + "px"};
      mk("div", "bpiece slot", {...size, left: sx + "px", top: sy + "px"}, piece(i, true));
      const off = (Math.random() < .5 ? -1 : 1) * (110 + Math.random() * 90);
      const p = mk("div", "bpiece", {...size, left: 8 + Math.random() * (W - ew - 16) + "px", top: cy + off - ph / 2 + "px"}, piece(i, false));
      let dx = 0, dy = 0, drag = false;
      p.onpointerdown = e => { if (p.done) return; p.setPointerCapture(e.pointerId); dx = e.clientX - parseFloat(p.style.left); dy = e.clientY - parseFloat(p.style.top); drag = true; p.style.zIndex = 5; };
      p.onpointermove = e => { if (drag) { p.style.left = e.clientX - dx + "px"; p.style.top = e.clientY - dy + "px"; } };
      p.onpointerup = p.onpointercancel = () => {
        if (!drag) return;
        drag = false;
        if (Math.hypot(parseFloat(p.style.left) - sx, parseFloat(p.style.top) - sy) < 34) {
          p.style.left = sx + "px"; p.style.top = sy + "px"; p.done = true; p.classList.add("done");
          if (++got === 3) setTimeout(clearHaz, 400);
        }
      };
    });
  },
  wrap() { // порез: наложить пять витков бинта свайпами поперёк руки
    hint("Проведи пальцем вверх-вниз поперёк руки");
    const W = innerWidth, aw = Math.min(300, W - 40), ah = aw * 0.32;
    const arm = mk("div", "warm", {left: (W - aw) / 2 + "px", top: innerHeight * 0.42 + "px", width: aw + "px", height: ah + "px"},
      '<svg viewBox="0 0 300 96" width="100%" height="100%"><rect x="0" y="8" width="300" height="80" rx="40" fill="#f0c9a8" stroke="#c99a76" stroke-width="3"/><path d="M128 26L172 70" stroke="#b3141c" stroke-width="8" stroke-linecap="round"/><path d="M120 40l8 10M176 44l-4 12" stroke="#b3141c" stroke-width="5" stroke-linecap="round"/></svg>');
    let n = 0, y0 = null, last = 0;
    arm.onpointerdown = e => { arm.setPointerCapture(e.pointerId); y0 = e.clientY; };
    arm.onpointermove = e => {
      if (y0 === null || n >= 5 || Math.abs(e.clientY - y0) < ah * 0.6 || performance.now() - last < 120) return;
      y0 = e.clientY; last = performance.now();
      const s = document.createElement("div");
      s.className = "wstrip"; s.style.left = ([90, 118, 146, 174, 202][n] - 18) / 3 + "%";
      arm.appendChild(s);
      if (++n >= 5) setTimeout(clearHaz, 400);
    };
    arm.onpointerup = arm.onpointercancel = () => { y0 = null; };
  },
  seq() { // сотрясение: нажать цифры 1→4 по порядку, ошибка сбрасывает
    hint("Жми цифры по порядку: 1 → 4");
    let next = 1; const btns = [];
    const place = () => {
      const pts = [];
      btns.forEach(b => {
        let x, y, k = 0;
        do { x = 8 + Math.random() * 70; y = 24 + Math.random() * 46; k++; } while (k < 40 && pts.some(p => Math.hypot((x - p[0]) * innerWidth / 100, (y - p[1]) * innerHeight / 100) < 80));
        pts.push([x, y]); b.style.left = x + "%"; b.style.top = y + "%";
      });
    };
    for (let n = 1; n <= 4; n++) {
      const b = mk("button", "gstar", {}, "");
      b.textContent = n;
      b.onclick = () => {
        if (n === next) { b.classList.add("ok"); b.disabled = true; if (++next > 4) setTimeout(clearHaz, 250); }
        /* [ФИКС 5] Сотрясение: при ошибке кнопки не перемешиваются
           ЧТО: после неверной цифры счёт сбрасывается на 1, но цифры остаются на своих местах.
           ЗАЧЕМ: игрок только что запомнил, где «2», и перемешивание превращало мини-игру из памяти в лотерею.
           БЕЗ ЭТОГО: каждая ошибка заставляла бы искать все цифры заново — раздражает. */
        else { next = 1; btns.forEach(x => { x.classList.remove("ok"); x.disabled = false; }); }
      };
      btns.push(b);
    }
    place();
  }
};
function startWave() { // опьянение: цель плавает по экрану волной
  const t0 = performance.now();
  const step = t => {
    if (!hz || HAZARDS[hz.type].kind !== "wave") return;
    const s = (t - t0) / 1000;
    hzEl.style.left = (40 + 24 * Math.sin(s * 1.7)) + "%";
    hzEl.style.top = (46 + 14 * Math.sin(s * 2.6 + 1)) + "%";
    hz.raf = gameFrame(step);
  };
  hz.raf = gameFrame(step);
  hz.cleanup = () => cancelGameFrame(hz.raf);
}
function hzRelease() { // ожог: отпустил раньше времени — прогресс сброшен
  if (hz && hz.holdT) { hz.holdT = 0; cancelGameFrame(hz.raf); hzEl.style.setProperty("--p", 0); }
}
hzEl.addEventListener("pointerdown", e => {
  if (!hz || HAZARDS[hz.type].kind !== "hold") return;
  e.preventDefault(); hzEl.setPointerCapture(e.pointerId);
  hz.holdT = performance.now();
  const need = HAZARDS[hz.type].hold || 3000;
  const step = () => {
    if (!hz || !hz.holdT) return;
    const p = Math.min(1, (performance.now() - hz.holdT) / need);
    hzEl.style.setProperty("--p", p);
    if (p >= 1) { clearHaz(); return; }
    hz.raf = gameFrame(step);
  };
  hz.raf = gameFrame(step);
});
hzEl.addEventListener("pointerup", hzRelease);
hzEl.addEventListener("pointercancel", hzRelease);
hzEl.addEventListener("contextmenu", e => e.preventDefault());
hzEl.addEventListener("click", () => {
  if (!hz || HAZARDS[hz.type].kind === "hold") return;
  hz.left--;
  hzEl.classList.add("hit");
  setTimeout(() => hzEl.classList.remove("hit"), 90);
  if (hz.left <= 0) { clearHaz(); return; }
  hzEl.querySelector(".cnt").textContent = hz.left;
  if (HAZARDS[hz.type].kind !== "wave") placeHaz();
});
every(1000, () => {
  if (!hz && !hr && !bn && !S.over && !DLG.active && performance.now() >= immuneUntil && performance.now() >= quietUntil && S.total >= 300 && document.visibilityState === "visible" && performance.now() >= nextHazAt && !(bonusDue() && Math.random() < .6)) spawnHaz();
});