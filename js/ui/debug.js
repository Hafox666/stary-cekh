/* debug.js — панель Debug (временный блок DEBUG-START/DEBUG-END) */

/* DEBUG-START — ВРЕМЕННО. Перед релизом удалить этот блок, #dbgbtn, #secD, #bgD, DEBUG-CSS, DEBUG_PAL и запись Debug в ROOMS.
   Быстро отключить: DEBUG_ENABLED = false (кнопка останется скрытой). */
const DEBUG_ENABLED = true;
const DBG = {speed: 1, frenzy: false};
(function debugPanel() {
  if (!DEBUG_ENABLED) return;
  const btn = document.getElementById("dbgbtn"), sec = document.getElementById("secD");
  btn.hidden = false;
  const pre = document.createElement("pre");
  function info() {
    pre.textContent = [
      "gems " + fmt(S.gems) + " | total " + fmt(S.total),
      "клик " + fmtD(perClick()) + " | авто " + fmtD(perSec()) + "/с | cps " + cpsNow() + (frenzy ? " (x2)" : ""),
      "rpm " + rpm.toFixed(1) + " | boost " + boost.toFixed(2),
      "опасность: " + (hz ? hz.type + " " + hz.left : "нет") + " | хоррор: " + (hr ? hr.type + " " + hr.left : "нет"),
      "подвал: " + !!S.basement + " | over: " + !!S.over,
      "сердце: тьма " + Math.round(S.dark || 0) + "% | пульс " + (performance.now() < pulseUntil ? "×2 " + fmtT((pulseUntil - performance.now()) / 1000) : "—") + " | аритмия: " + (performance.now() < arhUntil ? "да" : "—") + " | кормлений: " + (S.heartFeeds || 0),
      "квота: " + (S.q ? fmt(S.q.quota) + ", " + Math.ceil(S.q.left) + "с, жизни " + S.q.lives + ", серия " + S.q.streak : "нет"),
      "время ×" + DBG.speed,
      "версия: " + GAME_VERSION,
      "смена: " + fmtDur(S.shift || 0) + " (награда " + shiftReward(S.shift || 0) + " ₽) | рубли: " + (S.rub || 0),
      "игра: " + Math.floor((S.playT || 0) / 3600) + "ч " + Math.floor(((S.playT || 0) % 3600) / 60) + "м",
      "навыки: " + PERMS.filter(p => !p.debug).map(p => p.id + " " + permLvl(p.id) + (p.charges ? " (" + (S.skillCh[p.id] || 0) + " зар.)" : "")).join(" | ") + " || кулдаун " + PERMS.filter(p => p.kind === "act" && !p.charges).map(p => p.id + " " + Math.max(0, Math.ceil(((skillCd[p.id] || 0) - performance.now()) / 1000)) + "с").join(" ") + " | приказ " + (performance.now() < skillBoost.until ? "×" + skillBoost.mult.toFixed(1) + " " + Math.ceil((skillBoost.until - performance.now()) / 1000) + "с" : "—"),
      "FPS: цель " + GAME.fps + " | факт " + GAME.measured + " | игра: " + (GAME.paused ? "ПАУЗА" : "идёт"),
      "бонус: " + (bn ? bn.type : "нет") + " | бафф ×" + buffMult() + " | иммунитет: " + (performance.now() < immuneUntil ? "да" : "нет"),
      "флаги: " + (Object.keys(S.flags || {}).filter(k => S.flags[k]).join(", ") || "нет")
    ].join("\n");
  }
  const act = (label, fn) => { const b = document.createElement("button"); b.textContent = label; b.onclick = () => { dlog("DBG", label); fn(b); invalidateCache(); render(); qUpdate(); info(); }; return b; };
  const row = (title, items) => { const h = document.createElement("h3"), r = document.createElement("div"); h.textContent = title; r.className = "row"; items.forEach(i => r.appendChild(i)); sec.append(h, r); };
  const add = n => { S.gems = Math.min(MAXN, S.gems + n); S.total = Math.min(MAXN, S.total + n); };
  row("РЕСУРСЫ", [act("+100", () => add(100)), act("+10k", () => add(1e4)), act("+1M", () => add(1e6)), act("×10", () => add(S.gems * 9)), act("детали = 0", () => { S.gems = 0; })]);
  const sel = document.createElement("select");
  UPS.forEach(u => { const o = document.createElement("option"); o.value = u.id; o.textContent = u.name; sel.appendChild(o); });
  const setOwn = f => () => { const u = UPS.find(x => x.id === sel.value); S.own[u.id] = Math.max(0, Math.min(u.max || 1e4, f(S.own[u.id] || 0, u))); };
  row("УЛУЧШЕНИЯ", [sel, act("−1", setOwn(n => n - 1)), act("+1", setOwn(n => n + 1)), act("+5", setOwn(n => n + 5)), act("MAX", setOwn((n, u) => u.max || 50)), act("0", setOwn(() => 0))]);
  row("ОПАСНОСТИ", Object.keys(HAZARDS).map(k => act(k, () => { clearHaz(); spawnHaz(k); })).concat(act("снять", clearHaz)));
  row("ХОРРОР", Object.keys(HORRORS).map(k => act(k, () => { clearHorror(); spawnHorror(k); })).concat([act("скример: лицо", () => scare("face")), act("скример: тень", () => scare("shadow")), act("снять", clearHorror), act("подвал: открыть", () => { if (!S.basement) openBasement(); }), act("подвал: закрыть", () => { S.basement = false; clearHorror(); refreshRooms(); fade(); hrTog(); })]));
  row("СЕРДЦЕ", [act("покормить", feedHeart), act("пульс +60с", () => { pulseUntil = Math.max(pulseUntil, performance.now()) + HEART_PULSE_MS; }), act("аритмия 60с", () => { arhUntil = performance.now() + HEART_PULSE_MS; }), act("тьма +20", () => { S.dark = Math.min(100, (S.dark || 0) + 20); }), act("тьма = 100", () => { S.dark = 100; awaken(); }), act("тьма 0", () => { S.dark = 0; })]);
  row("КВОТА И ЖИЗНИ", [act("старт", () => { if (!S.q) qStart(); }), act("дедлайн сейчас", () => { if (S.q) S.q.left = 0.1; }), act("окно оплаты", () => { if (S.q) S.q.left = Q.PAY_WINDOW - 1; }), act("+1 жизнь", () => { if (S.q) S.q.lives = Math.min(Q.LIVES, S.q.lives + 1); }), act("−1 жизнь", () => { if (S.q && --S.q.lives <= 0) gameOver(); }), act("квота ×10", () => { if (S.q) S.q.quota *= 10; }), act("game over", gameOver)]);
  row("ВРАТА", [act("пробуждение +1", awaken), act("wakes = 4", () => { S.wakes = 4; }), act("концовка: noname", () => { S.sold = 0; endRun(); }), act("концовка: valera", () => { S.sold = 3; endRun(); }), act("концовка: gudok", () => { S.sold = 5; endRun(); }), act("новый забег", newRun)]);
  const spd = act("время ×1", b => { DBG.speed = DBG.speed === 1 ? 5 : DBG.speed === 5 ? 20 : 1; b.textContent = "время ×" + DBG.speed; });
  const fr = act("режим ×2: выкл", b => { DBG.frenzy = !DBG.frenzy; frenzy = DBG.frenzy; b.textContent = "режим ×2: " + (DBG.frenzy ? "вкл" : "выкл"); b.classList.toggle("on", DBG.frenzy); });
  row("ВРЕМЯ И СОБЫТИЯ", [spd, fr, act("отсутствие 1 ч", () => grantAway(3600)), act("отсутствие 12 ч", () => grantAway(43200)), act("события скоро", () => { quietUntil = 0; nextHazAt = nextHrAt = performance.now() + 2000; })]);
  row("БОНУСЫ", Object.keys(BONUSES).map(k => act(k, () => { clearBonus(); spawnBonus(k); })).concat([act("снять", clearBonus), act("бафф ×3 20с", () => { buff = {mult: GOLD_MULT, until: performance.now() + GOLD_MS}; }), act("иммунитет 2 мин", () => { immuneUntil = performance.now() + CREW_MS; }), act("бонус скоро", () => { quietUntil = 0; nextBonusAt = performance.now() + 2000; })]));
  /* Отладчик диалогов (0.0.40): выбор говорящего (who стартового узла) → диалог → узел; превью узлов;
     правка только поля text в памяти сессии (в сейв/localStorage не пишется) и кнопка «Вызвать».
     Старых кнопок «диалог: …» нет. Путь запуска прежний — startDialog после закрытия Debug (#dbgbtn). */
  const dlgBlock = (() => {
    const box = document.createElement("div");
    box.style.width = "100%";
    const NO_NAME = "(без имени)";
    const startWho = d => (d && d.nodes && d.nodes[d.start] && d.nodes[d.start].who) || NO_NAME;
    const mk = (tag, id, labelText) => { const e = document.createElement(tag); if (id) e.id = id; if (labelText) { const l = document.createElement("small"); l.textContent = labelText; box.appendChild(l); } box.appendChild(e); return e; };
    const selWho = mk("select", "dbgWho", "Говорящий (стартового узла):");
    const selDlg = mk("select", "dbgDlg", "Диалог (ключ):");
    const prev = mk("pre", "dbgPrev", "Превью узлов:");
    prev.className = "dlgprev";
    const selNode = mk("select", "dbgNode", "Узел для правки текста:");
    const ta = mk("textarea", "dbgEdit", null);
    const note = document.createElement("small"); note.id = "dbgNote";
    note.textContent = "правки только в памяти страницы — сбросятся при перезагрузке"; box.appendChild(note);
    const br = document.createElement("div"); br.className = "row";
    const bApply = document.createElement("button"); bApply.id = "dbgApply"; bApply.textContent = "Применить текст";
    const bCall = document.createElement("button"); bCall.id = "dbgCall"; bCall.textContent = "Вызвать";
    br.append(bApply, bCall); box.appendChild(br);

    const fillSel = (sel, values) => { sel.innerHTML = ""; values.forEach(v => { const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); }); };
    const curDlg = () => DIALOGS[selDlg.value];
    function drawPreview() {
      const d = curDlg();
      prev.textContent = d ? Object.entries(d.nodes).map(([k, n]) => {
        const parts = [];
        if (n.choices && n.choices.length) parts.push("выборы: " + n.choices.map(c => "«" + c.text + "» → " + (c.next || "конец")).join("; "));
        if (n.next) parts.push("далее: " + n.next);
        if (!parts.length) parts.push("конец");
        return k + " → " + (n.who || "(говорящий без смены)") + ": " + (n.text || "") + "  [" + parts.join(" | ") + "]";
      }).join("\n\n") : "";
    }
    function loadNodes() {
      const d = curDlg(), keys = d ? Object.keys(d.nodes) : [];
      fillSel(selNode, keys);
      selNode.value = (d && keys.includes(d.start)) ? d.start : (keys[0] || "");
      ta.value = (selNode.value && d.nodes[selNode.value].text) || "";
      drawPreview();
    }
    function loadDialogs() {
      const keys = Object.keys(DIALOGS).filter(k => startWho(DIALOGS[k]) === selWho.value).sort();
      fillSel(selDlg, keys);
      loadNodes();
    }
    const whos = [...new Set(Object.keys(DIALOGS).map(k => startWho(DIALOGS[k])))].sort((a, b) => a === NO_NAME ? 1 : b === NO_NAME ? -1 : a.localeCompare(b, "ru"));
    fillSel(selWho, whos);
    loadDialogs();
    selWho.onchange = loadDialogs;
    selDlg.onchange = loadNodes;
    selNode.onchange = () => { const d = curDlg(), n = d && d.nodes[selNode.value]; ta.value = (n && n.text) || ""; };
    bApply.onclick = () => { // только .text в памяти страницы — DIALOGS в localStorage не сериализуется
      const d = curDlg(), k = selNode.value;
      if (!d || !d.nodes[k]) return;
      d.nodes[k].text = ta.value;
      drawPreview();
      dlog("DBG", "отладчик: текст диалога изменён в сессии: " + selDlg.value + "." + k);
    };
    bCall.onclick = () => { // тот же путь, что старые кнопки «диалог: …», но Debug сначала закрываем (#dbgbtn снимает паузу)
      const id = selDlg.value;
      if (!id || !DIALOGS[id]) return;
      dlog("DBG", "отладчик: вызов диалога: " + id);
      if (DEBUG_ON) btn.click();
      startDialog(id);
    };
    return box;
  })();
  row("ДИАЛОГИ", [dlgBlock, act("сбросить флаги", () => { S.flags = {}; })]);
  row("ПАУЗА", [rbPause()]);
  row("FPS", FPS_OPTIONS.map(n => act(String(n), () => { setFps(n); })));
  row("СМЕНА И РУБЛИ", [act("меню смены", () => openShift("confirm")), act("+10 мин смены", () => { S.shift = (S.shift || 0) + 600; }), act("+100 ₽", () => { S.rub = (S.rub || 0) + 100; }), act("обнулить ₽ и навыки", () => { S.rub = 0; S.perm = {}; S.skillCh = {}; skillCd = {}; S.skillCd = {}; skillBoost.until = 0; })]);
  row("НАВЫКИ", PERMS.filter(p => !p.debug).map(p => act(p.name.split(" ")[0] + " +1", () => { S.perm[p.id] = Math.min(p.max, permLvl(p.id) + 1); if (p.charges) S.skillCh[p.id] = p.charges(permLvl(p.id)); })).concat([act("кулдауны 0", () => { skillCd = {}; S.skillCd = {}; }), act("+1 заряд", () => { const p = PERMS.find(x => x.charges); if (p) S.skillCh[p.id] = (S.skillCh[p.id] || 0) + 1; }), act("прокачать всё", () => { PERMS.forEach(p => { S.perm[p.id] = p.max; if (p.charges) S.skillCh[p.id] = p.charges(p.max); }); })]));
  row("СОХРАНЕНИЕ", [act("сохранить", save), act("начать заново — стереть всё", () => { closeShift(); S = {gems:0, total:0, own:{}}; sanitize(); save(); clearHaz(); afterReset(); /* приветствие покажется при выходе из Debug в «Цех», а не сразу в Debug */ }), act("тост", () => showToast("Тестовое уведомление", 2000))]);
  const h = document.createElement("h3"); h.textContent = "СОСТОЯНИЕ"; sec.append(h, pre);
  /* ЛОГ: последние события; фильтры по категориям, копирование, очистка, пауза, дублирование в консоль */
  const CATS = ["HAZ", "HOR", "BON", "QUOTA", "DLG", "BUY", "AWAY", "TOAST", "SYS", "DBG", "ERR"];
  const catOn = {}; CATS.forEach(c => { catOn[c] = true; });
  const logBox = document.createElement("div");
  logBox.className = "logbox";
  const stamp = t => Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0");
  let logPending = false;
  function drawLog() {
    logPending = false;
    if (!DEBUG_ON) return;
    const stick = logBox.scrollTop + logBox.clientHeight >= logBox.scrollHeight - 8;
    logBox.textContent = "";
    LOG.filter(e => catOn[e.cat] !== false).slice(-150).forEach(e => {
      const d = document.createElement("div");
      d.className = "ll ll-" + e.cat;
      d.textContent = stamp(e.t) + " [" + e.cat + "] " + e.msg;
      logBox.appendChild(d);
    });
    if (stick) logBox.scrollTop = logBox.scrollHeight;
  }
  logUpdate = () => { if (!logPending && DEBUG_ON) { logPending = true; requestAnimationFrame(drawLog); } };
  const rb = (label, fn) => { const b = document.createElement("button"); b.textContent = label; b.onclick = () => fn(b); return b; };
  row("ЛОГ", [
    rb("пауза: выкл", b => { logPaused = !logPaused; b.textContent = "пауза: " + (logPaused ? "вкл" : "выкл"); b.classList.toggle("on", logPaused); }),
    rb("консоль: выкл", b => { logConsole = !logConsole; b.textContent = "консоль: " + (logConsole ? "вкл" : "выкл"); b.classList.toggle("on", logConsole); }),
    rb("копировать", () => {
      const txt = LOG.map(e => stamp(e.t) + " [" + e.cat + "] " + e.msg).join("\n");
      try { navigator.clipboard.writeText(txt).then(() => showToast("Лог скопирован", 1500), () => showToast("Буфер недоступен — выдели текст вручную", 2500)); }
      catch (e) { showToast("Буфер недоступен — выдели текст вручную", 2500); }
    }),
    rb("очистить", () => { LOG.length = 0; drawLog(); })
  ]);
  row("ФИЛЬТР ЛОГА", CATS.map(c => { const b = rb(c, () => { catOn[c] = !catOn[c]; b.classList.toggle("on", catOn[c]); drawLog(); }); b.classList.add("on"); return b; }));
  sec.append(logBox);
  /* ПАУЗА В МЕНЮ DEBUG. Пока комната Debug открыта, игра стоит: нет добычи, таймера квоты, событий, вращения и CSS-анимаций.
     При возобновлении все «дедлайны» (следующие события, бафф, иммунитет) сдвигаются на время паузы, а lastTick обновляется —
     иначе паузу приняли бы за «отсутствие» и начислили офлайн-добычу. */
  let pauseStart = 0;
  function setPaused(on) {
    if (on === GAME.paused) return;
    const now = performance.now();
    if (on) { pauseStart = now; GAME.paused = true; document.body.classList.add("dbg-pause"); }
    else {
      const d = now - pauseStart;
      nextHazAt += d; nextHrAt += d; nextBonusAt += d; quietUntil += d;
      if (immuneUntil > pauseStart) immuneUntil += d;
      if (buff.until > pauseStart) buff.until += d;
      for (const k in skillCd) if (skillCd[k] > pauseStart) skillCd[k] += d;
      if (skillBoost.until > pauseStart) skillBoost.until += d;
      lastTick = now;
      GAME.paused = false; document.body.classList.remove("dbg-pause");
    }
    dlog("DBG", "пауза: " + (on ? "вкл" : "выкл"));
  }
  DBG.pauseOnOpen = true;
  function rbPause() { // кнопка-переключатель: останавливать ли игру при открытии Debug
    const b = document.createElement("button");
    const paint = () => { b.textContent = "пауза в Debug: " + (DBG.pauseOnOpen ? "вкл" : "выкл"); b.classList.toggle("on", DBG.pauseOnOpen); };
    b.onclick = () => { DBG.pauseOnOpen = !DBG.pauseOnOpen; setPaused(DEBUG_ON && DBG.pauseOnOpen); paint(); };
    paint();
    return b;
  }
  every(500, () => { if (DEBUG_ON) info(); }, true);
  btn.onclick = () => {
    DEBUG_ON = !DEBUG_ON;
    setPaused(DEBUG_ON && DBG.pauseOnOpen);
    btn.textContent = DEBUG_ON ? "DEBUG ✕" : "DEBUG";
    refreshRooms(); fade();
    const idx = DEBUG_ON ? ACTIVE.length - 1 : ACTIVE.findIndex(r => r.home);
    swipeCancel();
    rooms.scrollTo({left: idx * rooms.clientWidth, behavior: "smooth"});
    if (DEBUG_ON) { info(); drawLog(); }
    else setTimeout(firstRun, 500); // выход из Debug в «Цех»: если игра новая и приветствие ещё не было — показать
  };
})();
/* DEBUG-END */