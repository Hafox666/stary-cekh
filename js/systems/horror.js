/* horror.js — хорроры: HORRORS, скримеры, тумба вкл/выкл */

const HORRORS = {
  ghost: {title:"Призрак на заводе!", msg:"Автодобыча −50%.", taps:4, auto:.5, color:"#5b4b8a"},
  dark:  {title:"Погас свет!", msg:"Клики −50%. Найди лампочку!", taps:3, click:.5, color:"#2a2a33"},
  eyes:  {title:"Что-то смотрит из тьмы…", msg:"Спугни за 7 сек!", taps:1, timed:7000, color:"#7a1020"}
};
const HR_SVG = {
  ghost:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 92V45a30 30 0 0 1 60 0v47l-10-8-10 8-10-8-10 8-10-8z" fill="#e9e6f5" opacity=".92"/><ellipse cx="40" cy="45" rx="6" ry="9" fill="#14121f"/><ellipse cx="60" cy="45" rx="6" ry="9" fill="#14121f"/><ellipse cx="50" cy="67" rx="7" ry="10" fill="#14121f"/></svg>',
  dark:'<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="40" r="26" fill="#ffe27a"/><rect x="40" y="64" width="20" height="16" rx="3" fill="#8d949b"/><path d="M40 70h20M40 75h20" stroke="#555" stroke-width="2"/><path d="M42 40l8 10 8-10" stroke="#c2601f" stroke-width="3" fill="none"/></svg>',
  eyes:'<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#050305"/><g fill="#ff1a2e"><ellipse cx="34" cy="50" rx="11" ry="7"/><ellipse cx="66" cy="50" rx="11" ry="7"/></g><g fill="#050305"><ellipse cx="34" cy="50" rx="3" ry="6"/><ellipse cx="66" cy="50" rx="3" ry="6"/></g></svg>'
};
const FACE_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="52" rx="34" ry="42" fill="#d9d4cc"/><ellipse cx="36" cy="44" rx="9" ry="12" fill="#000"/><ellipse cx="64" cy="44" rx="9" ry="12" fill="#000"/><ellipse cx="50" cy="76" rx="12" ry="16" fill="#000"/></svg>';
const SHADOW_SVG = '<svg viewBox="0 0 60 120" aria-hidden="true"><circle cx="30" cy="16" r="12" fill="#000"/><path d="M12 120V50a18 18 0 0 1 36 0v70z" fill="#000"/></svg>';
/* Хорроры подвала. bsm:true — появляются только после открытия подвала.
   stuk — обычный «нажми N раз»; whisper — как искра: выключает множители. */
Object.assign(HORRORS, {
  stuk:    {title:"Стук в трубах!", msg:"Автодобыча −50%. Заткни трубы!", taps:5, auto:.5, bsm:true, color:"#5c6b7a"},
  whisper: {title:"Шёпоты из подвала", msg:"Множители выкл. Разгоните их!", taps:4, click:1, auto:1, mults:false, bsm:true, color:"#3d3350"}
});
Object.assign(HR_SVG, {
  stuk:'<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="18" width="84" height="16" rx="7" fill="#7d8a99" stroke="#4a5560" stroke-width="3"/><rect x="8" y="52" width="84" height="16" rx="7" fill="#7d8a99" stroke="#4a5560" stroke-width="3"/><circle cx="24" cy="26" r="6" fill="#4a5560"/><circle cx="76" cy="60" r="6" fill="#4a5560"/><path d="M28 84q8-10 16 0t16 0t16 0" stroke="#9fd8ff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M34 8q4 4 0 8M66 8q4 4 0 8" stroke="#9fd8ff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  whisper:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8a42 42 0 0 1 30 72 34 34 0 0 0-40-54A26 26 0 0 1 50 8z" fill="#3d3350" stroke="#6b5a94" stroke-width="3"/><circle cx="44" cy="46" r="5" fill="#b9a7e8"/><circle cx="60" cy="52" r="4" fill="#8a76c2"/><circle cx="52" cy="66" r="2.6" fill="#6b5a94"/></svg>'
});
/* Пауза между хоррорами с учётом Тьмы и стадии (0.0.18): на 100% тьмы события идут в 1,4 раза чаще
   (rnd даёт [100с, 200с] → [71с, 143с]); стадии Тьмы (DARK_STAGES) и ночь (NIGHT_HOR) перемножаются. */
const horGap = () => rnd(EVT.horror) * (1 - (S.dark || 0) / 250) * darkStage().horMult * (isNight() ? NIGHT_HOR : 1);
let hr = null, nextHrAt = performance.now() + rnd(EVT.first), actx = null;
const hrEl = document.getElementById("hr"), darkEl = document.getElementById("dark"), scareEl = document.getElementById("scare"), hrTogEl = document.getElementById("hrtog");
function hrFactor(k) { return hr && HORRORS[hr.type][k] !== undefined ? HORRORS[hr.type][k] : 1; }
function placeAt(el) {
  const px = parseFloat(el.style.left) || 0, py = parseFloat(el.style.top) || 0;
  const kx = innerWidth / 100, ky = innerHeight / 100;
  let x, y, n = 0;
  do { x = 6 + Math.random() * 60; y = 22 + Math.random() * 40; n++; } while (n < 30 && Math.hypot((x - px) * kx, (y - py) * ky) < 150);
  el.style.left = x + "%"; el.style.top = y + "%";
}
function sting() {
  if (S.hOff) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(70, t + .6);
    g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .7);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + .75);
  } catch (e) {}
}
function scare(kind) {
  kind = kind || (!noMotion && Math.random() < .5 ? "shadow" : "face");
  dlog("HOR", "скример: " + kind);
  scareEl.className = "scare " + kind;
  scareEl.innerHTML = kind === "face" ? FACE_SVG : SHADOW_SVG;
  scareEl.hidden = false;
  if (kind === "face") sting();
  setTimeout(() => { scareEl.hidden = true; }, kind === "face" ? 900 : 2300);
}
scareEl.addEventListener("click", () => { scareEl.hidden = true; });
function spawnHorror(type) {
  if (hr) return;
  const keys = Object.keys(HORRORS).filter(k => !HORRORS[k].bsm || S.basement); // стук и шёпоты живут только после открытия подвала
  type = type || keys[Math.floor(Math.random() * keys.length)];
  const H = HORRORS[type];
  hr = {type, left: H.taps};
  dlog("HOR", "старт: " + type);
  hrEl.innerHTML = HR_SVG[type] + '<span class="cnt">' + hr.left + '</span>';
  hrEl.setAttribute("aria-label", H.title);
  placeAt(hrEl); hrEl.hidden = false;
  hzBar.textContent = H.title + " " + H.msg; hzBar.style.background = H.color; hzBar.hidden = false;
  if (type === "dark") {
    darkEl.classList.add("on");
    darkEl.style.setProperty("--sx", "50%"); darkEl.style.setProperty("--sy", "92%");
    document.documentElement.style.touchAction = rooms.style.touchAction = "none";
  }
  hrEl.classList.toggle("under", type === "dark");
  if (H.timed) { sting(); hr.t = setTimeout(() => {
    if (!hr) return;
    const loss = S.gems * 0.1 * (1 + (S.dark || 0) / 100) * darkStage().eyesMult; S.gems -= loss; // Тьма и её стадия усиливают штраф «глаз»
    showToast("Тьма забрала " + fmt(loss) + " деталей", 4000);
    clearHorror();
  }, H.timed); }
  render();
}
function clearHorror() {
  if (hr) dlog("HOR", "снято: " + hr.type);
  if (hr && hr.t) clearTimeout(hr.t);
  const wasBsm = hr && HORRORS[hr.type].bsm; // подвальные находки — за подвальные хорроры
  hr = null; hrEl.hidden = true; darkEl.classList.remove("on");
  document.documentElement.style.touchAction = rooms.style.touchAction = "";
  if (!hz) hzBar.hidden = true;
  nextHrAt = performance.now() + horGap(); eventDone();
  maybeDropArtifact(wasBsm ? "подвал" : "цех");
  render();
}
hrEl.addEventListener("click", () => {
  if (!hr) return;
  if (--hr.left <= 0) { clearHorror(); return; }
  hrEl.querySelector(".cnt").textContent = hr.left;
  placeAt(hrEl);
});
function spot(e) {
  if (hr && hr.type === "dark") { darkEl.style.setProperty("--sx", e.clientX + "px"); darkEl.style.setProperty("--sy", e.clientY + "px"); }
}
addEventListener("pointermove", spot); addEventListener("pointerdown", spot);
function hrTog() { hrTogEl.textContent = "Хоррор: " + (S.hOff ? "выкл" : "вкл"); hrTogEl.hidden = !S.basement; }
hrTogEl.onclick = () => { S.hOff = !S.hOff; if (S.hOff) clearHorror(); hrTog(); save(); };