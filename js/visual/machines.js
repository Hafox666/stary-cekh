/* machines.js — машины: вращение шестерни, автодобыча, энергия */

let rpm = 0, ang = 0, lastT = 0, boost = 0, energy = 0, kick = 0;
function gearClick() {
  clicks.push(performance.now());
  energy = Math.min(1, energy + 0.15);
  if (rpm < 3) kick += 1 + Math.random();
}
const spinG = document.getElementById("spinG");
const autoRaw = () => UPS.reduce((a, u) => a + (u.room === "c" ? 0 : (u.auto || 0)) * (S.own[u.id] || 0), 0);
function spinLoop(t) {
  const dt = Math.min(0.1, (t - lastT) / 1000);
  lastT = t;
  const r = autoRaw() * hzAuto();
  const target = 25 * r / (r + 60);
  rpm = Math.min(25, rpm + (target - rpm) * Math.min(1, dt * 0.5));
  energy = Math.max(0, energy - dt * 0.6);
  boost += (energy - boost) * Math.min(1, dt * (energy > boost ? 1.5 : 4));
  const step = kick * Math.min(1, dt * 20);
  kick -= step;
  ang = (ang + rpm * (1 + boost) * 6 * dt + step) % 360;
  spinG.setAttribute("transform", "rotate(" + ang.toFixed(2) + " 100 100)");
  const ma = "rotate(" + (-ang * 1.5).toFixed(2) + ")";
  minisSpins.forEach(e => e.setAttribute("transform", ma));
  gameFrame(spinLoop);
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gameFrame(spinLoop);