/* factory.js — отрисовка шестерни: полировка, мини-шестерёнки, зубья (involuteGear) */

let lastPolish = -1;
function drawFinish() {
  const l = Math.min(TIERS.length - 1, S.own.polish || 0);
  if (l === lastPolish) return;
  lastPolish = l;
  const T = TIERS[l];
  document.getElementById("body").setAttribute("fill", T.c);
  document.getElementById("minis").setAttribute("fill", T.c);
  const spots = document.getElementById("rust").children;
  for (let i = 0; i < spots.length; i++) {
    if (i < spots.length - T.sp) spots[i].setAttribute("display", "none"); else spots[i].removeAttribute("display");
  }
  document.getElementById("shine").setAttribute("opacity", T.sh);
  document.querySelector("#gem svg").style.filter = T.g ? "drop-shadow(0 0 10px " + T.g + ")" : "";
  document.getElementById("tier").textContent = "Шестерня: " + T.n;
}

let lastMinis = -1, minisSpins = [];
function drawMinis() {
  const k = Math.min(6, S.own.mini || 0);
  if (k === lastMinis) return;
  lastMinis = k;
  const order = [0, 3, 1, 4, 2, 5];
  let h = "";
  for (let i = 0; i < k; i++) {
    const a = (order[i] * 60 - 90) * Math.PI / 180;
    const x = (100 + 114 * Math.cos(a)).toFixed(1), y = (100 + 114 * Math.sin(a)).toFixed(1);
    h += '<g transform="translate(' + x + ' ' + y + ')"><g class="spin' + (order[i] % 2 ? ' rev' : '') + '"><use href="#sg"/></g></g>';
  }
  document.getElementById("minis").innerHTML = h;
  minisSpins = document.querySelectorAll("#minis .spin"); // кэш для spinLoop (B1)
}

let lastTeeth = 0;
/* Профиль зубьев — эвольвента (угол зацепления 20°), зубья короткие и широкие */
function involuteGear(n) {
  const cx = 100, cy = 100, rp = 82, phi = 20 * Math.PI / 180;
  const m = 2 * rp / n;
  const ra = rp + Math.min(7, m), rf = rp - Math.min(8, 1.25 * m), rb = rp * Math.cos(phi);
  const inv = a => Math.tan(a) - a;
  const half = r => Math.max(0.01, Math.PI / (2 * n) + inv(phi) - (r <= rb ? 0 : inv(Math.acos(rb / r))));
  const P = (r, a) => (cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1);
  const steps = 6;
  let d = "";
  for (let k = 0; k < n; k++) {
    const c = 2 * Math.PI * k / n - Math.PI / 2, pts = [];
    for (let s = 0; s <= steps; s++) { const r = rf + (ra - rf) * s / steps; pts.push(P(r, c - half(r))); }
    for (let s = 1; s < 4; s++) pts.push(P(ra, c - half(ra) + 2 * half(ra) * s / 4));
    for (let s = steps; s >= 0; s--) { const r = rf + (ra - rf) * s / steps; pts.push(P(r, c + half(r))); }
    const a0 = c + half(rf), a1 = 2 * Math.PI * (k + 1) / n - Math.PI / 2 - half(rf);
    for (let s = 1; s < 4; s++) pts.push(P(rf, a0 + (a1 - a0) * s / 4));
    d += (k ? " L " : "M ") + pts.join(" L ");
  }
  return d + " Z";
}
function drawGear() {
  const n = 4 + (S.own.gear || 0);
  if (n === lastTeeth) return;
  lastTeeth = n;
  const d = involuteGear(n);
  document.getElementById("teeth").innerHTML = '<path d="' + d + '"/>';
  document.getElementById("gearClip").setAttribute("d", d);
}