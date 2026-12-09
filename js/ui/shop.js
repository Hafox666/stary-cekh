/* shop.js — окно смены/магазина: панель навыков #skillbar, drawShift */

/* ПАНЕЛЬ АКТИВНЫХ НАВЫКОВ: кнопка на каждый купленный активный навык. Панель видна, есть хотя бы один такой. */
const skillBar = document.getElementById("skillbar");
const SKILL_ICONS = {
  order: '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.polish + '</svg>',
  brig: HAT_SVG,
  account: '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.caliper + '</svg>'
};
const skb = {}; // id → {btn, cd, ch}
function drawSkillBar() {
  const act = PERMS.filter(p => p.kind === "act"), any = act.some(p => permLvl(p.id) > 0);
  skillBar.hidden = !any;
  if (!any) return;
  const now = performance.now();
  act.forEach(p => {
    let b = skb[p.id];
    if (!b) {
      const btn = document.createElement("button");
      btn.className = "skb"; btn.type = "button";
      btn.setAttribute("aria-label", p.name);
      btn.title = p.name + " — " + p.desc;
      btn.innerHTML = '<span class="ic">' + (SKILL_ICONS[p.id] || "") + '</span><span class="cd" hidden></span><span class="ch" hidden></span>';
      btn.onclick = () => useSkill(p.id);
      skillBar.appendChild(btn);
      b = skb[p.id] = {btn, cd: btn.querySelector(".cd"), ch: btn.querySelector(".ch")};
    }
    const ready = skillReady(p.id);
    b.btn.disabled = !ready;
    b.btn.classList.toggle("ready", ready);
    b.btn.classList.toggle("on", p.id === "order" && now < skillBoost.until);
    if (p.charges) { // бухгалтер: бейдж со зарядами, кулдауна нет
      b.ch.hidden = false; b.cd.hidden = true;
      const n = S.skillCh[p.id] || 0;
      if (b.ch.textContent !== String(n)) b.ch.textContent = n;
    } else {
      b.ch.hidden = true;
      const left = Math.max(0, Math.ceil(((skillCd[p.id] || 0) - now) / 1000));
      b.cd.hidden = left <= 0;
      const txt = left > 0 ? String(left) : "";
      if (b.cd.textContent !== txt) b.cd.textContent = txt;
    }
  });
}
every(500, drawSkillBar);
function openShift(mode) { SHIFT.open = true; SHIFT.mode = mode; DLG.active = true; shiftEl.hidden = false; drawShift(); }
function closeShift() { SHIFT.open = false; DLG.active = false; shiftEl.hidden = true; }
function drawShift() {
  shBox.textContent = "";
  if (SHIFT.mode === "confirm") {
    const sec = S.shift || 0;
    shBox.append(el("h2", "", "Закончить смену?"),
      el("p", "", "Смена идёт: " + fmtDur(sec) + ". Награда: +" + shiftReward(sec) + " ₽"),
      el("p", "sub", "Детали, улучшения, квота и Тьма обнулятся. Рубли и навыки останутся."));
    const row = el("div", "shrow"), yes = el("button", "", "Закончить смену"), no = el("button", "alt", "Отмена");
    yes.onclick = () => { yes.disabled = true; setTimeout(commitShift, 60); }; // см. блокировку «докликов» у кнопок навыков
    no.onclick = closeShift;
    row.append(yes, no); shBox.append(row);
    return;
  }
  shBox.append(el("h2", "", "Смена завершена"),
    el("p", "", "Время смены: " + fmtDur(S.lastShift || 0) + " · награда +" + (S.lastReward || 0) + " ₽"),
    el("p", "", "Баланс: " + (S.rub || 0) + " ₽"));
  const list = PERMS.filter(p => !p.debug || DEBUG_ENABLED);
  if (!list.length) shBox.append(el("p", "sub", "Постоянные навыки появятся позже."));
  list.forEach(p => {
    const lvl = permLvl(p.id), maxed = lvl >= p.max, cost = maxed ? 0 : p.cost(lvl);
    const box = el("div", "perk"), info = el("div", "");
    info.append(el("b", "", p.name + " " + lvl + "/" + p.max), el("small", "", p.desc));
    if (p.kind) { // навыки 0.0.13: характеристики уровня, который купим (или максимума)
      const nl = Math.min(lvl + (maxed ? 0 : 1), p.max);
      info.append(el("small", "p2", p.kind === "pass" ? "Пассивно, всегда · комната: «" + p.room + "»"
        : p.charges ? "Зарядов за смену: " + p.charges(nl) + " · комната: «" + p.room + "»"
        : "Действует " + p.dur(nl) + " с · перезарядка " + p.cd(nl) + " с · комната: «" + p.room + "»"));
    }
    const b = el("button", "", maxed ? "Макс" : "Купить — " + cost + " ₽");
    b.disabled = maxed || (S.rub || 0) < cost;
    b.onclick = () => { S.rub -= cost; S.perm[p.id] = lvl + 1; dlog("BUY", "навык " + p.name + " → " + (lvl + 1) + " (−" + cost + " ₽)"); save();
      b.disabled = true; // [0.0.13] блок «доклики» того же касания: перерисовку делаем чуть позже, вне всплеска событий
      setTimeout(drawShift, 60); };
    box.append(info, b); shBox.append(box);
  });
  const go = el("button", "", "Начать новую смену");
  go.style.marginTop = "14px"; go.onclick = () => { go.disabled = true; setTimeout(startNewShift, 60); }; // см. блокировку «докликов»
  shBox.append(go);
}