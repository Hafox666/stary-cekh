/* 01-kapt.js — секции [1]–[5]: портреты говорящих, целостность TALKS, ротация
   разговоров, пороги присутствия в каптёрке, портрет над диалогом. */

module.exports = function run(H) {
  const { get, ok, sandbox, elems } = H;

  // ---- 1. покрытие портретами ----
  console.log("\n[1] Портреты: каждый говорящий покрыт PERSONAS/FACES");
  const whoList = get(`(() => { const s = new Set();
    for (const [id, d] of Object.entries(DIALOGS))
      for (const [k, n] of Object.entries(d.nodes)) if (n.who) s.add(n.who);
    return [...s]; })()`);
  console.log("  говорящие: " + whoList.join(", "));
  let covered = true;
  for (const who of whoList) {
    const p = get(`PERSONAS[${JSON.stringify(who)}]`);
    const face = p && get(`FACES[${JSON.stringify(p.face)}]`);
    const good = !!(p && typeof face === "string" && face.startsWith("<svg") && face.includes("</svg>"));
    if (!good) covered = false;
    ok(good, `${who} → PERSONAS + FACES (SVG)`);
  }
  ok(covered, "все говорящие покрыты");

  // ---- 2. целостность TALKS ----
  console.log("\n[2] TALKS: диалоги существуют, палитры на месте");
  const talkIds = get("Object.keys(TALKS)");
  ok(talkIds.join(",") === "petr,sem,len,zhen", "состав NPC: petr, sem, len, zhen");
  for (const id of talkIds) {
    const t = get(`TALKS[${JSON.stringify(id)}]`);
    const p = get(`PERSONAS[${JSON.stringify(t.name)}]`);
    ok(!!p, `${t.name}: PERSONAS есть`);
    ok(!!(p && get(`FACES[${JSON.stringify(p.face)}]`)), `${t.name}: портрет в FACES есть`);
    ok(t.dlg.length >= 3, `${t.name}: темы разговоров (${t.dlg.length})`);
    let allExist = true, startOk = true;
    for (const dlgId of t.dlg.concat(["talk_" + id + "_none"])) {
      const d = get(`DIALOGS[${JSON.stringify(dlgId)}]`);
      if (!d) allExist = false;
      else if (!d.nodes[d.start]) startOk = false;
    }
    ok(allExist, `${t.name}: talk_* и talk_*_none есть в DIALOGS`);
    ok(startOk, `${t.name}: у всех диалогов есть стартовый узел`);
  }

  // ---- 3. ротация разговоров ----
  console.log("\n[3] Ротация: 1 → 2 → 3 → «новостей нет» → сброс");
  sandbox.S.flags = {}; // чистые флаги
  get(`endDialog()`); // гасим активный диалог, если остался
  const run = get("startTalk");
  const dlgId = () => get("DLG.id");
  const counter = (id) => sandbox.S.flags["talk_" + id] | 0;
  const expect = (id, wantDlg, wantCnt, label) => {
    run(id);
    ok(dlgId() === wantDlg && counter(id) === wantCnt, `${label}: ${dlgId()} (счётчик ${counter(id)})`);
    get("endDialog()");
  };
  expect("petr", "talk_petr_1", 1, "первый разговор");
  expect("petr", "talk_petr_2", 2, "второй разговор");
  expect("petr", "talk_petr_3", 3, "третий разговор");
  expect("petr", "talk_petr_none", 0, "четвёртый — «новостей нет», счётчик сброшен");
  expect("petr", "talk_petr_1", 1, "пятый — круг пошёл заново");

  // разговор не стартует, если диалог уже активен
  run("petr"); // счётчик станет 2
  const dlgDuring = dlgId(), cntDuring = counter("petr");
  run("petr"); // попытка во время активного
  ok(dlgId() === dlgDuring && counter("petr") === cntDuring, "повторный startTalk во время диалога — игнор");
  get("endDialog()");

  // ---- 4. пороги присутствия в каптёрке ----
  console.log("\n[4] drawKapt: состав карточек по прогрессу");
  const kapt = elems["kapt"];
  const setProgress = (total, streak) => { sandbox.S.total = total; sandbox.S.q.streak = streak; };
  const drawCount = () => { get("drawKapt()"); return kapt.children.length; };
  ok(kapt, "элемент #kapt найден");
  setProgress(0, 0);    ok(drawCount() === 1, "0 деталей, 0 серии → 1 карточка (Петрович)");
  setProgress(0, 1);    ok(drawCount() === 2, "первая выплаченная квота → +Семёныч (2)");
  setProgress(10000, 1); ok(drawCount() === 3, "10 000 суммарных → +Лёня (3)");
  setProgress(50000, 1); ok(drawCount() === 4, "50 000 суммарных → +Женя (4)");
  // 0.0.20: встреченное лицо остаётся в мете — после сброса прогресса Женя не исчезает
  setProgress(10000, 1); ok(drawCount() === 4, "сброс прогресса → Женя осталась (мета каптёрки)");
  // палитра на карточке = акцент персоны
  const firstCard = kapt.children[0];
  ok(firstCard.style.borderColor && firstCard.children.length === 3, "карточка: рамка в цвете персоны + 3 элемента (фото/инфо/кнопка)");

  // ---- 5. портрет в диалоговом окне ----
  console.log("\n[5] Портрет над диалогом");
  run("petr");
  const faceBox = elems["dlgface"];
  ok(faceBox.hidden === false && (faceBox._html || "").startsWith("<svg"),
     "у Петровича портрет показан и это SVG");
  ok(elems["dlgwho"].style.color === get(`PERSONAS["Петрович"].accent`), "имя окрашено в акцент персоны");
  get("endDialog()");
  // неизвестный говорящий слоя 3: узел с who "???" получает силуэт shadow.
  // Сюжетных диалогов с «???» пока нет — добавляем тестовый узел в песочнице.
  get(`DIALOGS.__t_shadow = {start:"a", nodes:{a:{who:"???", text:"…", next:"b"}, b:{text:"(голос без лица)"}}}`);
  get(`startDialog("__t_shadow")`);
  const shadowFace = get(`FACES[PERSONAS["???"].face]`);
  const shadowMark = shadowFace.slice(60, 110); // фрагмент разметки капюшона — однозначная метка
  ok(faceBox.hidden === false && (faceBox._html || "").includes(shadowMark),
     "«???» показывает силуэт shadow");
  ok(elems["dlgwho"].style.color === get(`PERSONAS["???"].accent`), "имя «???» окрашено в его акцент");
  // узел без who не меняет говорящего (лицо прежнего персонажа)
  get(`showNode("b")`);
  ok((faceBox._html || "").includes(shadowMark), "узел без who — портрет прежнего говорящего");
  get("endDialog()");
};
