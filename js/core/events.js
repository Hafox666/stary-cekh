/* events.js — планировщик событий: интервалы EVT, rnd, общая пауза quietUntil */

/* ЧАСТОТА СОБЫТИЙ (всё в миллисекундах: [минимум, максимум]).
   Общая пауза gap наступает после ЛЮБОГО события (опасность, хоррор, скример, бонус) и не даёт им идти подряд.
   hazard / horror / bonus — собственный интервал этого типа; first — ожидание после запуска или открытия подвала. */
const EVT = {gap: [60000, 120000], hazard: [90000, 180000], horror: [100000, 200000], bonus: [110000, 220000], first: [90000, 150000]};
const rnd = r => r[0] + Math.random() * (r[1] - r[0]);
let quietUntil = performance.now() + rnd(EVT.first);
function eventDone() { quietUntil = performance.now() + rnd(EVT.gap); }