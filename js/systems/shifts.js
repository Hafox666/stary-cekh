/* shifts.js — смены и навыки: PERMS, кулдауны/заряды, useSkill, commitShift/startNewShift */


/* [СМЕНА] Кнопка «Закончить смену» в футере открывает меню завершения смены (см. блок «СМЕНА И ПЕРМАНЕНТНЫЕ НАВЫКИ»).
   Прежняя кнопка «Начать заново» перенесена в Debug («начать заново — стереть всё»). */
document.getElementById("endshift").onclick = () => openShift("confirm");
/* СМЕНА И ПЕРМАНЕНТНЫЕ НАВЫКИ.
   «Закончить смену» (кнопка в футере) → окно подтверждения → награда в рублях за время смены (RUB_PER_10MIN за 10 минут игры),
   новый цикл (детали, улучшения, квота, подвал обнуляются) → окно навыков, где рубли тратятся на перманентные навыки → «Начать новую смену».
   Сохраняются между сменами: S.rub (рубли), S.perm (уровни навыков), S.flags (сюжет), настройки. Время смены S.shift идёт, только пока игра активна.
   Пока окно открыто, игра стоит (используем DLG.active). Навыки — данные в PERMS: {id, name, desc, max, cost: уровень => рубли,
   kind: "act"|"pass", room, dur(l), cd(l), charges(l), start: {gems}}; чтобы навык влиял на игру, читайте permLvl("id")
   в нужном месте (примеры: handsMult/perClick, darkGainMult/feedHeart, useSkill). Активные навыки — кнопки в #skillbar. */
/* НАВЫКИ ЗА РУБЛИ (0.0.13). Поля: kind — "act" (активная кнопка на панели #skillbar) или "pass" (пассивно, всегда);
   room — комната-«родитель» (для описания и привязки); dur(l)/cd(l) — длительность и перезарядка в секундах на уровне l;
   charges(l) — вместо перезарядки: число зарядов за смену. l — это НОМЕР уровня (1 = первый купленный). */
const PERMS = [
  {id: "order", name: "Сменный приказ", kind: "act", room: "Автоматика", max: 5, cost: l => 40 * (l + 1),
   desc: "×1,5 ко всей добыче. Уровень дольше держится и чаще доступен, на 5-м — ×1,9",
   dur: l => 30 + 15 * l, cd: l => 255 - 15 * l},
  {id: "brig", name: "Аварийная бригада", kind: "act", room: "Любая", max: 5, cost: l => 50 * (l + 1),
   desc: "Мгновенно снимает опасность и хоррор; события не тревожат цех ещё полминуты и дольше",
   dur: l => 20 + 10 * l, cd: l => 192 - 12 * l},
  {id: "account", name: "Бухгалтерская проводка", kind: "act", room: "Квота", max: 5, cost: l => 60 * (l + 1),
   desc: "Текущая квота −20% (минимум 10 деталей), работает и в окне выплаты. Заряды — на всю смену",
   charges: l => 1 + l},
  {id: "hands", name: "Крепкие руки", kind: "pass", room: "Мастерская", max: 10, cost: l => 35 * (l + 1),
   desc: "+10% к добыче за клик за уровень. Награждает тех, кто стучит по шестерне сам"},
  {id: "warden", name: "Сторож", kind: "pass", room: "Подвал", max: 5, cost: l => 45 * (l + 1),
   desc: "Рост Тьмы от кормления сердца −20% за уровень: 18% → ≈6%. Пульс дольше, страх меньше"},
  {id: "demo", name: "Стартовый капитал", desc: "+100 деталей на старте смены за уровень (демо, только пока включён Debug)", max: 5, cost: l => 30 * (l + 1), start: {gems: 100}, debug: true}
];
const SHIFT = {open: false, mode: "confirm"};
const shiftEl = document.getElementById("shiftm"), shBox = document.getElementById("shbox");
if (!Number.isFinite(S.rub) || S.rub < 0) S.rub = 0;
if (!S.perm || typeof S.perm !== "object") S.perm = {};
if (!Number.isFinite(S.shift) || S.shift < 0) S.shift = 0;
const permLvl = id => (S.perm && S.perm[id]) || 0;
/* ДВИЖОК НАВЫКОВ. У каждого активного навыка СВОЯ перезарядка: skillCd — {id: метка performance.now}, зеркало в S.skillCd
   ({id: метка Date.now} — переживает перезагрузку). Заряды («Бухгалтерская проводка») — S.skillCh, пополняются при старте
   смены до charges(уровень). Эффект «Сменного приказа» не персистится — как золотая смена. */
let skillCd = {}, skillBoost = {until: 0, mult: 1};
for (const k in S.skillCd) if (S.skillCd[k] > Date.now()) skillCd[k] = performance.now() + (S.skillCd[k] - Date.now());
const setSkillCd = (id, sec) => { skillCd[id] = performance.now() + sec * 1000; S.skillCd[id] = Date.now() + sec * 1000; };
const darkGainMult = () => Math.pow(0.8, permLvl("warden")); // «Сторож»
const skillReady = id => {
  const p = PERMS.find(x => x.id === id), l = permLvl(id);
  if (!p || p.kind !== "act" || !l) return false;
  if (p.charges) return (S.skillCh[id] || 0) > 0;
  return performance.now() >= (skillCd[id] || 0);
};
function useSkill(id) {
  const p = PERMS.find(x => x.id === id), l = permLvl(id);
  if (!p || p.kind !== "act" || !l || !skillReady(id) || S.over || DLG.active) return;
  if (id === "order") {
    skillBoost = {until: performance.now() + p.dur(l) * 1000, mult: 1.5 + 0.1 * (l - 1)};
    dlog("BON", "Сменный приказ: добыча ×" + skillBoost.mult.toFixed(1) + " на " + p.dur(l) + "с");
    note("Сменный приказ: добыча ×" + skillBoost.mult.toFixed(1) + " на " + p.dur(l) + " с");
  } else if (id === "brig") {
    clearHaz(); clearHorror();
    immuneUntil = performance.now() + p.dur(l) * 1000;
    dlog("BON", "Аварийная бригада: цех под защитой " + p.dur(l) + "с");
    note("Аварийная бригада: события отступили, иммунитет " + p.dur(l) + " с");
  } else if (id === "account") {
    if (!S.q) return; // без квоты проводить нечего
    S.skillCh[id]--;
    S.q.quota = Math.max(10, Math.ceil(S.q.quota * 0.8));
    dlog("QUOTA", "проводка: квота −20% → " + fmt(S.q.quota) + " (зарядов осталось " + S.skillCh[id] + ")");
    note("Проводка проведена: квота теперь " + fmt(S.q.quota), "#a16207");
    qUpdate();
  }
  if (!p.charges) setSkillCd(id, p.cd(l));
  save(); drawSkillBar(); render();
}
const shiftReward = sec => Math.floor(sec * RUB_PER_10MIN / 600);
const fmtDur = sec => Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
function commitShift() { // конец смены: начисляем рубли, обнуляем цикл, открываем окно навыков
  const sec = S.shift || 0, reward = shiftReward(sec);
  const keep = {rub: (S.rub || 0) + reward, perm: S.perm || {}, flags: S.flags || {}, hOff: S.hOff, shifts: (S.shifts || 0) + 1, lastReward: reward, lastShift: sec, shopOpen: true, skillCh: S.skillCh || {}, skillCd: {}, art: S.art || {}, sold: S.sold || 0, playT: S.playT || 0, meta: S.meta, fps: S.fps}; // skillCh/skillCd — навыки 0.0.13: заряды переживают смену (пополнение — в startNewShift), кулдаун сгорает; art/sold — артефакты 0.0.19: коллекция и тайный счёт переживают смену
  dlog("SYS", "смена окончена: " + fmtDur(sec) + ", +" + reward + " ₽");
  S = Object.assign({gems: 0, total: 0, own: {}, shift: 0, dayT: 0}, keep);
  save(); clearHaz(); afterReset(); render();
  openShift("shop");
}
function startNewShift() { // новый цикл уже с купленными навыками
  S.shopOpen = false;
  if (S.flags) delete S.flags.art_quota3; // артефакт за серию ×3 — снова доступен в новой смене (0.0.19)
  skillCd = {}; S.skillCd = {}; skillBoost.until = 0; // новая смена — свежие силы: кулдауны сброшены
  PERMS.forEach(p => { const l = permLvl(p.id); if (p.charges) S.skillCh[p.id] = p.charges(l); }); // заряды по уровню
  PERMS.forEach(p => { const l = permLvl(p.id); if (l && p.start && p.start.gems) S.gems += p.start.gems * l; });
  closeShift(); invalidateCache(); save(); render(); qUpdate();
  showToast("Новая смена началась!", 2500);
}