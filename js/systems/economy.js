/* economy.js — добыча: цены, кэш базы, perClick/perSec, квота и жизни,
   офлайн-доход (AWAY/grantAway), квитанции «владельца» (0.0.16) */

/* БАЛАНС ЦЕН (перебалансировка «игра идёт слишком быстро»). Цена = base × COST_MUL × рост^купленное_количество.
   COST_MUL — общий множитель базовых цен; GROW_DEFAULT — рост цены за каждую купленную штуку (было 1.3); у малых шестерёнок
   и полировки свой рост (поле grow). Расчёт для «идеального» игрока (3 клика/с): подвал ≈ на 6-й минуте, доход ~400/с на 10-й минуте,
   ~5 тыс/с на 30-й, ~90 тыс/с через час; последние улучшения первый раз покупаются примерно через час. Реальные игроки медленнее.
   Замер перебаланса 0.0.33 (tests/balance/sim.js, активный игрок 3 кл/с, жадная политика): подвал 6,8 мин;
   полный доход (автодоход + 3 клика/с) ≈ 323/4532/79596 на 10/30/60-й минутах (автодоход отдельно:
   56/2646/73796). Цели перебаланса 0.0.33 достигнуты; ориентиры шапки ~400/5 тыс/90 тыс сходятся с полным
   доходом приблизительно (60-я минута ниже 90 тыс — перебаланс вёлся по диапазону 60–120 тыс полного дохода). */
const COST_MUL = 5, GROW_DEFAULT = 1.5;
const cost = u => Math.ceil(u.base * COST_MUL * Math.pow(u.grow || GROW_DEFAULT, S.own[u.id] || 0));
/* [КЭШ] Добыча в секунду и добыча за кликаются через кэш «базы"
   ЧТО: дорогая часть (сумма по всем улучшениям + множитель полировки) считается один раз и запоминается в cache.
   Кэш сбрасывается функцией invalidateCache() — при нажатии любого улучшения, сбросе игры, clampOwn и кнопках Debug.
   Быстро меняющиеся множители (опасности, бонусы, режим ×2) в кэш НЕ попадают — они применяются свежими при каждом
   вызове: они дешёвые и меняются без покупок.
   ЗАЧЕМ: perClick()/perSec() вызываются десятки раз в секунду (тик, render, дебаг), а состав улучшений меняется редко.
   БЕЗ ЭТОГО: каждый вызов заново проходил бы все 12 улучшений (работает, но делает лишнее). Если забыть вызвать
   invalidateCache() после нового способа менять S.own, цифры добычи останутся старыми. */
let cache = null;
function invalidateCache() { cache = null; }
function base() {
  if (!cache) cache = {
    click: 1 + UPS.reduce((a,u) => a + (u.click||0) * (S.own[u.id]||0), 0),
    auto: UPS.reduce((a,u) => a + (u.auto||0) * (S.own[u.id]||0), 0),
    mult: Math.pow(MULT, S.own.polish || 0)
  };
  return cache;
}
const mult = () => base().mult;
/* Навыки: «Крепкие руки» — +10% за клик за уровень (в кэш base() не входит, permLvl меняется только в магазине);
   «Сменный приказ» — общий множитель добыче, пока активен (как бафф ×3, но свой). */
const handsMult = () => 1 + 0.1 * permLvl("hands");
const skillMult = () => performance.now() < skillBoost.until ? skillBoost.mult : 1;
const perClick = () => base().click * handsMult() * (hzMults() ? base().mult * (frenzy ? 2 : 1) : 1) * hzClick() * buffMult() * skillMult() * pulseMult() * arhMult() * nightMult() * artifactMult();
const perSec = () => base().auto * (hzMults() ? base().mult : 1) * hzAuto() * buffMult() * skillMult() * pulseMult() * arhMult() * nightMult() * artifactMult();

/* Офлайн-добыча: пока игра закрыта или вкладка спит — до AWAY_CAP секунд, с эффективностью AWAY_EFF */
/* КВОТА И ЖИЗНИ ЗАВОДА. Время квоты идёт только пока игра открыта и активна.
   START — с какого общего числа деталей начинается, PERIOD — секунд на квоту, FIRST — первая квота,
   GROW — множитель роста, SHARE — минимум доля дохода прошлого периода, LIVES — жизни. */
/* PAY_WINDOW — за сколько секунд до срока можно выплатить квоту вручную. Время не сбрасывается: остаток сохраняется
   и к нему добавляется новый период (см. nextQuota). */
const Q = {START: 300, PERIOD: 300, PAY_WINDOW: 60, FIRST: 100, GROW: 1.25, SHARE: 0.6, LIVES: 3};
/* КВИТАНЦИИ «ВЛАДЕЛЬЦА» (0.0.16, слой 1): при срыве квоты владелец отвечает «мотивационной» бумажкой.
   Чистый текст, на баланс не влияет — сердечки показывают жизни как раньше. */
const OWNER_NOTES = [
  "Уведомление: жизнь изъята за неисполнение плана. С уважением, служба мотивации (должность сокращена).",
  "Вы не выполнили план. Мы верим в вас. Ваша вера будет учтена при следующей оптимизации.",
  "Арендатор напоминает: завод принадлежит не вам. Жизни — тем более."
];
const ownerNote = () => OWNER_NOTES[Math.floor(Math.random() * OWNER_NOTES.length)];
const qEl = document.getElementById("quota"), qPay = document.getElementById("qpay"), overEl = document.getElementById("over");
if (S.q && !(Number.isFinite(S.q.quota) && Number.isFinite(S.q.left) && Number.isFinite(S.q.lives))) delete S.q;
function qStart() {
  dlog("QUOTA", "старт квоты");
  S.q = {quota: Math.max(Q.FIRST, Math.ceil(perSec() * Q.PERIOD * Q.SHARE)), left: Q.PERIOD, lives: Q.LIVES, t0: S.total, streak: 0};
  qUpdate();
}
function nextQuota() {
  const q = S.q, earned = Math.max(0, S.total - q.t0);
  q.quota = Math.ceil(Math.max(q.quota * Q.GROW, earned * Q.SHARE));
  q.left = Math.max(0, q.left) + Q.PERIOD; q.t0 = S.total; // время добавляется к остатку, а не сбрасывается
}
function settle() {
  const q = S.q; if (!q || S.over) return;
  if (S.gems >= q.quota) {
    S.gems -= q.quota; q.streak++;
    dlog("QUOTA", "выплачено " + fmt(q.quota) + ", серия " + q.streak);
    note("Квота выплачена: −" + fmt(q.quota) + " деталей");
    if (q.streak === 3) note("Серия ×3! Владелец прислал стикер «Молодец». Стоимость стикера вычтена из фонда мотивации.", "#a16207");
    if (q.streak === 3 && !flagOn("art_quota3")) { // артефакт 0.0.19: один цеховой за серию ×3
      setFlag("art_quota3", true);
      const left = ARTIFACTS.find(a => a.set === "valera" && !(S.art && S.art[a.id]));
      if (left) grantArt(left.id);
    }
  } else {
    q.lives--; q.streak = 0;
    dlog("QUOTA", "НЕ выплачено " + fmt(q.quota) + ", жизни: " + q.lives);
    note("Квота не выплачена! " + ownerNote(), "#a3202e");
    if (q.lives <= 0) { gameOver(); return; }
  }
  nextQuota(); save(); render(); qUpdate();
}
const heartSpans = [];
function qUpdate() {
  const q = S.q;
  qEl.hidden = !q;
  if (!q) return;
  if (!heartSpans.length) { // сердечки создаются один раз (B2)
    const box = document.getElementById("hearts");
    for (let i = 0; i < Q.LIVES; i++) { const el = document.createElement("span"); el.textContent = "♥"; box.appendChild(el); heartSpans.push(el); }
  }
  heartSpans.forEach((el, i) => { const c = i < q.lives ? "heart-on" : "heart-off"; if (el.className !== c) el.className = c; });
  const s = Math.max(0, Math.ceil(q.left));
  let t = "Квота: " + fmt(q.quota) + " · " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  if (q.streak > 0) t += " · ×" + q.streak + " подряд"; // C3
  /* [ФИКС 4] Подсказка о квоте запоминается сразу
     ЧТО: когда подсказка показана и больше не нужна, мы сразу сохраняем игру (q.seen = true + save()).
     ЗАЧЕМ: раньше флаг сохранялся только при автосохранении (раз в 5 сек), и F5 до него возвращал подсказку.
     БЕЗ ЭТОГО: игрок мог видеть «Выплати вовремя…» снова и снова после быстрой перезагрузки. */
  if (!q.seen) { if (q.left > Q.PERIOD - 10 && q.streak === 0) t = "Выплата вручную — за минуту до срока, время сохранится"; else { q.seen = true; save(); } } // подсказка один раз (C2)
  setText(document.getElementById("qtext"), t);
  /* Ручная выплата открывается только за Q.PAY_WINDOW секунд до срока; до этого на кнопке — обратный отсчёт. */
  const canPay = q.left <= Q.PAY_WINDOW;
  qPay.disabled = !canPay || S.gems < q.quota;
  setText(qPay, canPay ? "Выплатить" : "через " + fmtT(q.left - Q.PAY_WINDOW));
  qEl.classList.toggle("warn", q.left < 60 && S.gems < q.quota);
}
function showOver() {
  if (S.ended) { drawEnd(); return; } // 0.0.20: врата — титры концовки вместо «завод закрыт»
  document.getElementById("ovtext").textContent = "Завод закрыт за долги. Всего изготовлено деталей: " + fmt(S.total) + ".";
  overEl.hidden = false;
}
function gameOver() {
  dlog("QUOTA", "game over");
  S.over = true; save(); clearHaz(); clearHorror(); qUpdate(); showOver();
}
qPay.onclick = () => { if (S.q && S.q.left <= Q.PAY_WINDOW && S.gems >= S.q.quota) settle(); };
document.getElementById("ovbtn").onclick = () => commitShift(); // завод закрыт: смена заканчивается, рубли за время смены начисляются
every(1000, () => { if (!S.q && !S.over && S.total >= Q.START) qStart(); });
const AWAY_CAP = 12 * 3600, AWAY_EFF = 0.5;
function grantAway(sec) {
  S.t = Date.now(); // метка времени сразу: F5 после сна вкладки не начислит добычу дважды (A1)
  sec = Math.min(sec, AWAY_CAP);
  const gain = perSec() * sec * AWAY_EFF;
  if (sec < 60 || !(gain >= 1)) return;
  S.gems = Math.min(MAXN, S.gems + gain); S.total = Math.min(MAXN, S.total + gain);
  if (S.q) S.q.t0 += gain; // офлайн-прирост не раздувает следующую квоту (A2)
  dlog("AWAY", "офлайн +" + fmt(gain) + " (" + Math.round(sec) + " сек)");
  showToast("Пока тебя не было: +" + fmt(gain) + " деталей", 6000);
  render();
}
