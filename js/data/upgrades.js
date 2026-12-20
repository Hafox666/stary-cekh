/* upgrades.js (data) — улучшения: таблицы UPS, иконки ICONS, WORKSHOP/AUTOMATION,
   ступени полировки TIERS, множитель MULT. Чистые данные и сборка таблиц (buildWorkshop/
   buildAutomation только заполняют UPS); логика покупки/открытия цепочек — в
   js/systems/upgrades.js. Иконки читаются при загрузке shop.js (SKILL_ICONS) — этот файл
   грузится в слое data, раньше ui. */

const UPS = [
  {id:"pick",  name:"Гаечный ключ",     desc:"+1 за клик",    base:15,   click:1},
  {id:"gear",  name:"Улучшение шестерни", desc:"+1 зуб, +2 за клик", base:100, click:2, room:"c"},
  {id:"mini", name:"Малые шестерёнки", desc:"+1 шестерёнка (до 6), +3 в секунду", base:250, grow:2.5, max:6, auto:3, room:"c"},
  {id:"polish", name:"Полировка шестерни", desc:"×1.1 ко всей добыче", base:500, grow:3, max:5, room:"c"},
  {id:"drone", name:"Помощник",      desc:"+1 в секунду",  base:50,   auto:1},
  {id:"drill", name:"Станок",       desc:"+8 в секунду",  base:400,  auto:8},
  {id:"base",  name:"Конвейер",   desc:"+50 в секунду", base:3000, auto:50}
];
UPS.push(
  {id:"hammer",  name:"Молоток",          desc:"+3 за клик",  base:80, click:3},
  {id:"oiler",   name:"Масленка",         desc:"+6 за клик",  base:250, click:6},
  {id:"caliper", name:"Штангенциркуль",   desc:"+12 за клик", base:800, click:12},
  {id:"welder",  name:"Сварочная маска",  desc:"+25 за клик", base:2500, click:25},
  {id:"anvil",   name:"Наковальня",       desc:"+60 за клик", base:9000, click:60}
);
const ICONS = {
  pick:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  hammer:'<path d="M12.5 11.5L4 20"/><rect x="9" y="5" width="12" height="6" rx="1" transform="rotate(45 15 8)"/>',
  oiler:'<path d="M4 20v-7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7z"/><path d="M8 11V8h4v3"/><path d="M14 14l7-6"/><path d="M4 14H2.5a.5.5 0 0 0-.5.5v2a.5.5 0 0 0 .5.5H4"/>',
  caliper:'<path d="M3 4h18v4H3z"/><path d="M3 8v13"/><path d="M11 8v8"/><path d="M15 4v2M18 4v2"/>',
  welder:'<path d="M4 11a8 8 0 0 1 16 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><rect x="7" y="10" width="10" height="3" rx="1" fill="currentColor"/><path d="M9 18v3M15 18v3"/>',
  anvil:'<path d="M3 8h17v3l-3 2h-4v3h3v3H8v-3h3v-3H9a6 6 0 0 1-6-5z"/>',
  gear:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  mini:'<circle cx="8" cy="15" r="4"/><circle cx="17" cy="8" r="3"/><path d="M8 8v2M8 20v1M3 15H2M14 15h-1M17 3v2M17 11v1M12 8h-1M22 8h-1"/>',
  polish:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/>',
  drone:'<rect x="5" y="8" width="14" height="10" rx="3"/><circle cx="9.5" cy="13" r="1"/><circle cx="14.5" cy="13" r="1"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><path d="M5 13H3M21 13h-2"/>',
  drill:'<path d="M4 21h16"/><path d="M7 21V4h7"/><path d="M14 4v6"/><path d="M12 10h4v3l-2 4-2-4z"/>',
  base:'<rect x="2" y="14" width="20" height="5" rx="2.5"/><circle cx="5.5" cy="16.5" r=".8"/><circle cx="18.5" cy="16.5" r=".8"/><rect x="6" y="8" width="5" height="6"/><rect x="14" y="10" width="4" height="4"/>'
};
/* ДОПОЛНИТЕЛЬНЫЕ УЛУЧШЕНИЯ. Порядок в списке = порядок в комнате; каждое открывается после 2 шт. предыдущего.
   Мастерская (click — бонус к клику), Автоматика (auto — деталей в секунду), Цех (room:"c"). Иконки — в ICONS с тем же id. */
UPS.push(
  {id:"solder",  name:"Паяльник",        desc:"+120 за клик",  base:25000,   click:120},
  {id:"handdrill", name:"Дрель",         desc:"+250 за клик",  base:70000,   click:250},
  {id:"grinder", name:"Болгарка",       desc:"+500 за клик",  base:200000,  click:500},
  {id:"jack",    name:"Домкрат",        desc:"+1000 за клик", base:600000,  click:1000},
  {id:"lathe",   name:"Токарный станок",  desc:"+2500 за клик", base:2000000, click:2500},
  {id:"robot", name:"Робот-манипулятор", desc:"+300 в секунду", base:20000, auto:300},
  {id:"reactor", name:"Энергоблок",       desc:"+2000 в секунду", base:150000, auto:2000},
  {id:"complex", name:"Завод-автомат",    desc:"+15000 в секунду", base:1200000, auto:15000},
  {id:"bearing", name:"Подшипники",     desc:"+8 в секунду, до 10", base:600, auto:8, max:10, room:"c"}
);
Object.assign(ICONS, {
  solder:'<path d="M4 20l8-8"/><path d="M11 11l3-3 5 5-3 3z"/><path d="M17 7l3-3"/><path d="M19 4l1 1"/>',
  handdrill:'<path d="M4 8h11a3 3 0 0 1 3 3v1H4z"/><path d="M8 12v7"/><path d="M18 10h4"/><path d="M12 12v3"/>',
  grinder:'<circle cx="8" cy="12" r="5"/><circle cx="8" cy="12" r="1.5"/><path d="M13 12h8v3h-8"/><path d="M4 5L2 3M12 5l2-2M3 18l-1 2"/>',
  jack:'<path d="M8 21h8"/><path d="M9 21V10h6v11"/><path d="M12 10V5"/><path d="M9 5h6"/><path d="M10 14h4"/>',
  lathe:'<path d="M3 8h18v4H3z"/><path d="M6 12v6M18 12v6"/><path d="M8 8V5h4v3"/><path d="M14 12l3-4"/>',
  robot:'<path d="M4 21h8"/><path d="M8 21v-6"/><path d="M8 15l7-7"/><circle cx="8" cy="15" r="1.5"/><circle cx="15" cy="8" r="1.5"/><path d="M16 9l4 1M16 9l3 3"/>',
  reactor:'<circle cx="12" cy="12" r="9"/><path d="M13 6l-4 7h4l-2 5 5-8h-4z"/>',
  complex:'<path d="M3 21V11l6 4V11l6 4V6h4v15z"/><path d="M7 18h2M12 18h2M17 18h2"/>',
  bearing:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="6.5" r=".8"/><circle cx="17.5" cy="12" r=".8"/><circle cx="12" cy="17.5" r=".8"/><circle cx="6.5" cy="12" r=".8"/>'
});
/* УЛУЧШЕНИЯ ЦЕХА (0.0.37): продолжение цепочки после bearing. Только данные: цепочка открытия
   (после 2 шт. предыдущего), сортировка групп и цена (base × COST_MUL) работают прежним кодом.
   grow у grease = 1,25 (с базой 1800 сумма была бы ≈35,7 тыс — того же порядка и меньше mini; саму базу
   симулятор вынес на 5400, а balance — на 27000: дешёвая смазка вытесняла более сильные автоматы из жадных покупок). */
UPS.push(
  {id:"teeth",   name:"Заострённые зубья", desc:"+4 за клик",         base:700,  click:4,  room:"c"},
  {id:"grease",  name:"Смазка редуктора",  desc:"+6 в секунду, до 8",  base:5400, auto:6,  max:8, grow:1.25, room:"c"},
  {id:"gild",    name:"Золочение",         desc:"+12 за клик",        base:4500, click:12, room:"c"},
  {id:"balance", name:"Балансировка",      desc:"+20 в секунду",      base:27000, auto:20, room:"c"}
);
Object.assign(ICONS, {
  teeth:'<polygon points="12 3 14 6 17.5 5 18 8.5 21.5 9.5 20 13 21.5 16.5 18 18 17.5 21.5 14 20 12 23 10 20 6.5 21.5 6 18 2.5 16.5 4 13 2.5 9.5 6 8.5 6.5 5 10 6"/><circle cx="12" cy="12.5" r="4"/>',
  grease:'<path d="M12 3c3.5 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.5 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
  gild:'<polygon points="7 9 17 9 20 17 4 17"/><polygon points="9 4 16 4 18 9 6 9"/><path d="M19 2v4M17 4h4"/>',
  balance:'<path d="M12 4v16"/><path d="M4 8h16"/><path d="M4 8l-2.5 6h5z"/><path d="M20 8l-2.5 6h5z"/><path d="M8 20h8"/>'
});
/* МАСТЕРСКАЯ: 50 УЛУЧШЕНИЙ КЛИКА. Список идёт от самых мелких и дешёвых в реальности предметов (линейка, карандаш, отвёртки, ключи, молотки,
   транспортир, микрометр) к самым крупным и дорогим (станки, кран-балка, ЧПУ). Порядок строки = порядок в комнате и цепочка открытия:
   каждое улучшение открывается после 2 штук предыдущего. Формат: [id, название, бонус за клик, базовая цена]. Правило: бонус ≈ 0,1·1,27^N,
   цена ≈ бонус·(10·1,09^N), где N — номер строки (округлено до 2 значащих цифр). Чтобы добавить предмет — вставь строку в нужное место списка
   и добавь иконку в ICONS с тем же id. Старые id (pick, hammer, oiler, caliper, welder, solder, handdrill, grinder, anvil, jack, lathe) —
   сохранения не теряются, меняются только цена и бонус. Итоговую цену задаёт блок «БАЛАНС ЦЕН» (× COST_MUL). */
const WORKSHOP = [
  ["ruler", "Линейка", 0.1, 1],
  ["pencil", "Карандаш", 0.13, 1.4],
  ["marker", "Маркер", 0.16, 1.9],
  ["sdriver_flat", "Отвёртка плоская", 0.2, 2.6],
  ["sdriver_cross", "Отвёртка крестовая", 0.26, 3.7],
  ["hexkey", "Шестигранник", 0.33, 5.1],
  ["protractor", "Транспортир", 0.42, 7],
  ["tsquare", "Угольник", 0.53, 9.7],
  ["tape", "Рулетка", 0.68, 14],
  ["pick", "Гаечный ключ", 0.86, 19],
  ["boxwrench", "Накидной ключ", 1.1, 26],
  ["adjwrench", "Разводной ключ", 1.4, 36],
  ["pliers", "Плоскогубцы", 1.8, 51],
  ["cutters", "Бокорезы", 2.2, 67],
  ["needlefile", "Надфиль", 2.8, 94],
  ["file", "Напильник", 3.6, 130],
  ["hammer", "Молоток", 4.6, 180],
  ["mallet", "Киянка", 5.8, 250],
  ["chisel", "Зубило", 7.4, 350],
  ["punch", "Керн", 9.4, 480],
  ["hacksaw", "Ножовка", 12, 670],
  ["oiler", "Масленка", 15, 920],
  ["level", "Строительный уровень", 19, 1300],
  ["micrometer", "Микрометр", 24, 1700],
  ["caliper", "Штангенциркуль", 31, 2500],
  ["feeler", "Щупы", 39, 3400],
  ["multimeter", "Мультиметр", 50, 4700],
  ["vise", "Тиски", 63, 6500],
  ["clamp", "Струбцина", 81, 9000],
  ["welder", "Сварочная маска", 100, 12000],
  ["solder", "Паяльник", 130, 17000],
  ["handdrill", "Дрель", 170, 25000],
  ["screwgun", "Шуруповёрт", 210, 33000],
  ["rivet", "Заклёпочник", 270, 46000],
  ["jigsaw", "Электролобзик", 340, 64000],
  ["grinder", "Болгарка", 430, 88000],
  ["hammerdrill", "Перфоратор", 550, 120000],
  ["anvil", "Наковальня", 690, 170000],
  ["sledge", "Кувалда", 880, 230000],
  ["jack", "Домкрат", 1100, 320000],
  ["press", "Гидравлический пресс", 1400, 440000],
  ["weldmachine", "Сварочный аппарат", 1800, 620000],
  ["plasma", "Плазморез", 2300, 860000],
  ["lathe", "Токарный станок", 2900, 1.2e+06],
  ["mill", "Фрезерный станок", 3700, 1.6e+06],
  ["laserrange", "Лазерный дальномер", 4700, 2.3e+06],
  ["lasercut", "Лазерный резак", 6000, 3.2e+06],
  ["crane", "Кран-балка", 7600, 4.4e+06],
  ["cncw", "Станок ЧПУ", 9600, 6e+06],
  ["goldkey", "Золотой ключ", 12000, 8.2e+06]
];
Object.assign(ICONS, {
  ruler:'<rect x="2" y="8" width="20" height="8" rx="1"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  pencil:'<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
  marker:'<rect x="7" y="3" width="10" height="9" rx="2"/><path d="M9 12v8h6v-8M10 6h4"/>',
  sdriver_flat:'<rect x="12" y="3" width="6" height="10" rx="2" transform="rotate(45 15 8)"/><path d="M11 12l-7 7"/><path d="M3 19l2 2"/>',
  sdriver_cross:'<rect x="12" y="3" width="6" height="10" rx="2" transform="rotate(45 15 8)"/><path d="M11 12l-6 6"/><path d="M3 17l3 3M6 17l-3 3"/>',
  hexkey:'<path d="M5 4v14h12"/><path d="M17 15l2.5 1.5v3L17 21l-2.5-1.5v-3z"/>',
  protractor:'<path d="M3 18a9 9 0 0 1 18 0z"/><path d="M12 9v9M6 12l2 2M18 12l-2 2"/>',
  tsquare:'<path d="M4 4v16h16z"/><path d="M8 12v4h4"/>',
  tape:'<circle cx="10" cy="12" r="7"/><circle cx="10" cy="12" r="2"/><path d="M17 15l5 1v3h-9"/>',
  boxwrench:'<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.5 8.5l7 7"/>',
  adjwrench:'<path d="M13 3l5 5-3 3-5-5z"/><path d="M12 9l-8 11 3 1 9-9"/><path d="M15 11l3 3"/>',
  pliers:'<path d="M9 3l3 8-5 10M15 3l-3 8 5 10"/><circle cx="12" cy="11" r="1.2"/>',
  cutters:'<path d="M8 3c1 4 2 6 4 8l-5 10M16 3c-1 4-2 6-4 8l5 10"/><path d="M10 6h4"/>',
  needlefile:'<path d="M3 12h14"/><path d="M6 10v4M9 10v4M12 10v4M15 10v4"/><path d="M17 11l4 1-4 1z"/>',
  file:'<rect x="3" y="9" width="14" height="6" rx="1"/><path d="M6 9v6M9 9v6M12 9v6M15 9v6"/><path d="M17 11h4v2h-4"/>',
  mallet:'<rect x="4" y="4" width="11" height="8" rx="2" transform="rotate(30 9.5 8)"/><path d="M12 12l7 8"/>',
  chisel:'<path d="M8 3h6v9l-3 4-3-4z"/><path d="M11 16v5"/>',
  punch:'<path d="M9 3h6M12 3v12"/><path d="M10 15l2 6 2-6z"/>',
  hacksaw:'<path d="M3 15h14l4-8"/><path d="M3 15v4h14"/><path d="M5 15l1 2 1-2 1 2 1-2 1 2 1-2 1 2 1-2 1 2 1-2"/>',
  level:'<rect x="2" y="9" width="20" height="6" rx="1"/><rect x="9" y="11" width="6" height="2" rx="1"/><path d="M12 9v2"/>',
  micrometer:'<path d="M16 4H9a5 5 0 0 0-5 5v6a5 5 0 0 0 5 5h7"/><path d="M16 9v6M16 12h6"/><path d="M8 12h4"/>',
  feeler:'<path d="M5 20L9 5M5 20L13 6M5 20l9-12M5 20l12-8"/><circle cx="5" cy="20" r="1.4"/>',
  multimeter:'<rect x="6" y="2" width="12" height="20" rx="2"/><rect x="8" y="5" width="8" height="5"/><circle cx="12" cy="15" r="2.5"/><path d="M12 15l2-2"/>',
  vise:'<path d="M4 7h16v5H4z"/><path d="M12 12v6M8 18h8M2 9v1M22 9v1"/>',
  clamp:'<path d="M8 4h8v4M8 4v16h8v-4"/><path d="M12 8v8"/><path d="M9 12h6"/>',
  screwgun:'<path d="M3 7h11a3 3 0 0 1 3 3v2H3z"/><path d="M7 12v5h5v-5"/><rect x="6" y="17" width="7" height="4"/><path d="M17 9h4"/>',
  rivet:'<path d="M3 10h12l5-3v8l-5-3H3z"/><path d="M8 13v7"/>',
  jigsaw:'<path d="M4 6h12v6H4z"/><path d="M10 12v7M10 19H6"/><path d="M16 9h5"/>',
  hammerdrill:'<path d="M3 8h10l3-2h5v8h-5l-3-2H3z"/><path d="M8 12v7"/><path d="M21 9v4"/>',
  sledge:'<rect x="3" y="3" width="13" height="8" rx="1" transform="rotate(35 9.5 7)"/><path d="M12 12l8 9"/>',
  press:'<rect x="7" y="3" width="10" height="4"/><path d="M12 7v7M8 14h8M5 21h14M8 14v7M16 14v7"/>',
  weldmachine:'<rect x="3" y="5" width="12" height="15" rx="2"/><circle cx="9" cy="12" r="3"/><path d="M15 9h4v6"/><path d="M19 15l1.5 3"/>',
  plasma:'<path d="M4 20l8-8"/><path d="M11 11l3-3 4 4-3 3z"/><path d="M19 4l-1 3M22 7l-3 1M16 2l-1 2"/>',
  mill:'<path d="M3 21h18M6 21V9h12v12"/><path d="M12 9V4M10 4h4"/><path d="M12 13v4"/>',
  laserrange:'<rect x="6" y="9" width="12" height="10" rx="2"/><path d="M12 9V3"/><circle cx="12" cy="14" r="2.2"/><path d="M12 3l-3 2M12 3l3 2"/>',
  lasercut:'<path d="M3 5h18v3H3z"/><path d="M12 8v8"/><path d="M9 12h6"/><path d="M5 20h14"/><path d="M10 18l2 2 2-2"/>',
  crane:'<path d="M3 5h18M6 5v4M18 5v4"/><path d="M12 5v9"/><path d="M9 14h6l-1 6h-4z"/>',
  cncw:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 16h4M7 12h10M15 16h2"/>',
  goldkey:'<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2-2M18 18l2-2"/><path d="M19 3v3M17.5 4.5h3"/>'
});
(function buildWorkshop() {
  const fnum = x => x < 10 ? String(+x.toPrecision(2)).replace(".", ",") : fmt(x);
  WORKSHOP.forEach(([id, name, click, base], rank) => {
    let u = UPS.find(x => x.id === id);
    if (!u) { u = {id}; UPS.push(u); }
    Object.assign(u, {name, click, base, desc: "+" + fnum(click) + " за клик", rank});
  });
  const grp = u => u.room === "c" ? 1 : u.auto ? 2 : 0; // комнаты: мастерская, цех, автоматика
  UPS.sort((a, b) => grp(a) - grp(b) || (a.rank ?? 0) - (b.rank ?? 0)); // сортировка стабильна: прочие списки сохраняют порядок
})();
/* АВТОМАТИКА: 50 УЛУЧШЕНИЙ АВТОДОБЫЧИ. Начало списка — самое мелкое и дешёвое: чертежи, план работ, нормативы, ученик и рабочие; дальше инженеры,
   станки, компьютеры, роботы и гуманоидный робот; ближе к концу всё мрачнее — шёпот в трубах, руны, таинственный фолиант, пентаграмма, алтарь,
   врата в подвал. Формат: [id, название, детали в секунду, базовая цена]. Правило: добыча ≈ 0,1·1,32^N, цена ≈ добыча·(40·1,015^N), где N — номер
   строки (округлено до 2 значащих цифр). Порядок строки = порядок в комнате и цепочка открытия (каждое открывается после 2 штук предыдущего).
   Добавить предмет: вставь строку в нужное место списка и иконку в ICONS с тем же id. Старые id (drone, drill, base, robot, reactor, complex)
   сохранены — сохранения не теряются, меняются только цена и добыча. */
const AUTOMATION = [
  ["blueprint", "Чертежи", 0.1, 4],
  ["techplan", "План работ", 0.13, 5.3],
  ["techcard", "Технологическая карта", 0.17, 7],
  ["gost", "Нормативы (ГОСТ)", 0.23, 9.6],
  ["safety", "Инструкция по ТБ", 0.3, 13],
  ["schedule", "График смен", 0.4, 17],
  ["abacus", "Счёты", 0.53, 23],
  ["calc", "Калькулятор", 0.7, 31],
  ["drone", "Помощник", 0.92, 41],
  ["apprentice", "Ученик", 1.2, 55],
  ["worker", "Рабочий", 1.6, 74],
  ["adjuster", "Наладчик", 2.7, 99],
  ["stakhanov", "Стахановец", 4.5, 130],
  ["foreman", "Бригадир", 7, 180],
  ["engineer", "Инженер", 11, 240],
  ["technologist", "Технолог", 16, 320],
  ["drill", "Станок", 24, 430],
  ["cart", "Тележка", 40, 570],
  ["forklift", "Погрузчик", 68, 780],
  ["computer", "Компьютер", 110, 1100],
  ["printer3d", "3D-принтер", 160, 1400],
  ["server", "Сервер", 240, 1900],
  ["base", "Конвейер", 360, 2500],
  ["sensors", "Датчики", 1300, 3300],
  ["plc", "Контроллер ПЛК", 2800, 4500],
  ["deliverydrone", "Дрон-доставщик", 4900, 5800],
  ["roboarm", "Роборука", 8800, 8200],
  ["robot2", "Робот", 14000, 11000],
  ["cnc", "Станок ЧПУ", 22000, 15000],
  ["robot", "Робот-манипулятор", 35000, 19000],
  ["autoline", "Автоматическая линия", 55000, 26000],
  ["humanoid", "Гуманоидный робот", 85000, 35000],
  ["neuro", "Нейросеть", 130000, 46000],
  ["aidisp", "ИИ-диспетчер", 190000, 62000],
  ["twin", "Цифровой двойник", 290000, 86000],
  ["quantum", "Квантовый контроллер", 370000, 110000],
  ["reactor", "Энергоблок", 480000, 150000],
  ["whisper", "Шёпот в трубах", 640000, 200000],
  ["lamp", "Масляная лампада", 840000, 270000],
  ["amulet", "Ржавый амулет", 1100000, 360000],
  ["flywheel", "Чёрный маховик", 1500000, 490000],
  ["runes", "Руны на станине", 1900000, 650000],
  ["darkplan", "Проклятый чертёж", 2600000, 900000],
  ["complex", "Завод-автомат", 3300000, 1100000],
  ["tome", "Таинственный фолиант", 4400000, 1500000],
  ["candles", "Чёрные свечи", 5900000, 2100000],
  ["pentagram", "Пентаграмма", 7700000, 2800000],
  ["altar", "Алтарь", 10000000, 3700000],
  ["gate", "Врата в подвал", 13000000, 5000000],
  ["nameless", "Безымянный", 18000000, 6700000]
];
Object.assign(ICONS, {
  blueprint:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M7 15h5M7 11h10M14 7l3 3"/><circle cx="8" cy="7.5" r="1.3"/>',
  techplan:'<path d="M4 5h6v4H4zM14 5h6v4h-6zM9 16h6v4H9z"/><path d="M7 9v3h10V9M12 12v4"/>',
  techcard:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  gost:'<path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M6 18a2 2 0 0 1 2-2h11"/><path d="M10 8h6M10 12h4"/>',
  safety:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  schedule:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
  abacus:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M3 14h18"/><circle cx="8" cy="6.5" r="1"/><circle cx="14" cy="11.5" r="1"/><circle cx="10" cy="16.5" r="1"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="3"/><path d="M8 13h2M14 13h2M8 17h2M14 17h2"/>',
  apprentice:'<circle cx="12" cy="8" r="3.5"/><path d="M6 20a6 6 0 0 1 12 0"/>',
  worker:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M14 12l7-7M16 4l4 4"/>',
  adjuster:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15 12l6 6"/><circle cx="14.5" cy="11.5" r="1.5"/>',
  stakhanov:'<circle cx="10" cy="9" r="3.5"/><path d="M3 21a7 7 0 0 1 14 0"/><path d="M19 3l1 2 2 .3-1.5 1.5.4 2L19 7.7l-1.9 1.1.4-2L16 5.3l2-.3z"/>',
  foreman:'<circle cx="12" cy="10" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/><path d="M7 8a5 5 0 0 1 10 0z"/>',
  engineer:'<circle cx="10" cy="8" r="3"/><path d="M4 20a6 6 0 0 1 12 0"/><circle cx="18" cy="9" r="2.5"/><path d="M18 4.5V6M18 12v1.5M13.5 9H15M21 9h1.5"/>',
  technologist:'<rect x="4" y="3" width="12" height="16" rx="1"/><path d="M7 8h6M7 12h6M7 16h3"/><circle cx="17" cy="16" r="3.5"/><path d="M17 14v2l1.5 1"/>',
  cart:'<path d="M3 5h3l2 11h11"/><path d="M7 9h13l-2 6H8"/><circle cx="10" cy="19" r="1.5"/><circle cx="18" cy="19" r="1.5"/>',
  forklift:'<path d="M3 10h8v7H3z"/><path d="M11 4v14M11 17h6"/><circle cx="5" cy="19" r="1.5"/><circle cx="10" cy="19" r="1.5"/>',
  computer:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  printer3d:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h8"/><path d="M12 7v5l-2 2h4z"/><path d="M7 19h10"/>',
  server:'<rect x="4" y="4" width="16" height="6" rx="1"/><rect x="4" y="14" width="16" height="6" rx="1"/><path d="M7 7h.01M7 17h.01M12 7h5M12 17h5"/>',
  sensors:'<circle cx="12" cy="12" r="2"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 4.5a10.6 10.6 0 0 0 0 15M19.5 4.5a10.6 10.6 0 0 1 0 15"/>',
  plc:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h3v3H8zM14 9h2M14 12h2M8 16h8"/>',
  deliverydrone:'<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><path d="M3 6h4M17 6h4M7 6l3 4h4l3-4"/><rect x="9" y="12" width="6" height="6"/>',
  roboarm:'<path d="M5 21h8"/><path d="M9 21v-9l6-6"/><path d="M15 6l4 1-1 4"/>',
  robot2:'<rect x="5" y="8" width="14" height="11" rx="3"/><circle cx="9.5" cy="13" r="1.2"/><circle cx="14.5" cy="13" r="1.2"/><path d="M12 8V4M9 19v2M15 19v2M3 12v3M21 12v3"/>',
  cnc:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M8 14h3M14 14h2"/>',
  autoline:'<rect x="2" y="15" width="20" height="4" rx="2"/><rect x="5" y="10" width="4" height="5"/><rect x="11" y="11" width="3" height="4"/><rect x="16" y="9" width="3" height="6"/>',
  humanoid:'<circle cx="12" cy="5" r="2.5"/><rect x="8" y="9" width="8" height="8" rx="2"/><path d="M8 11H5v5M16 11h3v5M10 17v4M14 17v4"/>',
  neuro:'<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="7" r="2"/><circle cx="19" cy="17" r="2"/><path d="M7 7l3 4M7 17l3-4M14 11l3-3M14 13l3 3"/>',
  aidisp:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/><path d="M10 12h4"/>',
  twin:'<rect x="4" y="4" width="11" height="11" rx="1"/><rect x="9" y="9" width="11" height="11" rx="1"/>',
  quantum:'<ellipse cx="12" cy="12" rx="9" ry="4"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1.3"/>',
  whisper:'<path d="M4 9h8a4 4 0 0 1 4 4v8"/><path d="M4 13h6"/><path d="M19 4q2 1.5 0 3t0 3"/>',
  lamp:'<path d="M8 9h8l-1 8H9z"/><path d="M10 9V6h4v3"/><path d="M12 2c1.2 1.4 1.2 2.6 0 4"/><path d="M8 21h8"/>',
  amulet:'<path d="M12 3v4"/><circle cx="12" cy="14" r="6"/><path d="M12 10.5l2.3 3.5-2.3 3.5-2.3-3.5z"/>',
  flywheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3.5 3.5M14.5 14.5L18 18M18 6l-3.5 3.5M9.5 14.5L6 18"/>',
  runes:'<path d="M7 3v18M7 7l9 5-9 5"/><path d="M18 4l-3 4 3 4-3 4 3 4"/>',
  darkplan:'<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="12" cy="10.5" r="3.5"/><path d="M10.5 10h.01M13.5 10h.01M10 14.5h4M11 14.5v2M13 14.5v2"/>',
  tome:'<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h12"/><path d="M8.5 10q3.5-4.5 7 0-3.5 4.5-7 0z"/><circle cx="12" cy="10" r="1.2"/>',
  candles:'<rect x="4" y="12" width="4" height="8"/><rect x="10" y="9" width="4" height="11"/><rect x="16" y="13" width="4" height="7"/><path d="M6 7v3M12 4v3M18 8v3"/><path d="M3 20h18"/>',
  pentagram:'<circle cx="12" cy="12" r="9"/><path d="M12 3l5.3 16.2L3.5 9h17L6.7 19.2z"/>',
  altar:'<path d="M3 20h18M5 20v-5h14v5M7 15v-3h10v3"/><path d="M12 11c-2.5-2.3 0-4.5 0-7 1.2 2.4 3.4 4.2 0 7z"/>',
  gate:'<path d="M5 21V10a7 7 0 0 1 14 0v11z"/><path d="M12 10v11M9 15h.01M15 15h.01"/>',
  nameless:'<path d="M12 3c-5 1-7 6-7 12v6h14v-6c0-6-2-11-7-12z"/><path d="M9 12h.01M15 12h.01"/>'
});
(function buildAutomation() {
  const fnum = x => x < 10 ? String(+x.toPrecision(2)).replace(".", ",") : fmt(x);
  AUTOMATION.forEach(([id, name, auto, base], rank) => {
    let u = UPS.find(x => x.id === id);
    if (!u) { u = {id}; UPS.push(u); }
    Object.assign(u, {name, auto, base, desc: "+" + fnum(auto) + " в секунду", rank});
  });
  const grp = u => u.room === "c" ? 1 : u.auto ? 2 : 0;
  UPS.sort((a, b) => grp(a) - grp(b) || (a.rank ?? 0) - (b.rank ?? 0));
})();
/* ТЕМП ПОЗДНИХ ЦЕН (0.0.38): индивидуальный рост цены за уровень для поздних рангов (≥26) —
   значения > 1,5 (быстрее прежнего GROW_DEFAULT = 1,5), но удерживающие сильную траекторию модели.
   Формула cost(u) уже читает u.grow || GROW_DEFAULT (как у mini и grease) — сборщики таблиц и
   механика не меняются, ранги < 26 и 2 позиции, не вошедшие в подобранную подгруппу (vise, roboarm),
   остаются на GROW_DEFAULT. baseline.json симулятора этим патчем не перегенерируется. */
const LATE_GROW = {
  multimeter: 1.65,
  clamp: 1.6, welder: 1.6, solder: 1.6, handdrill: 1.6, screwgun: 1.6, rivet: 1.6, jigsaw: 1.6, grinder: 1.6,
  hammerdrill: 1.6, anvil: 1.6, sledge: 1.6, jack: 1.6, press: 1.6, weldmachine: 1.6, plasma: 1.6, lathe: 1.6,
  mill: 1.6, laserrange: 1.6, lasercut: 1.6, crane: 1.6, cncw: 1.6, goldkey: 1.6,
  robot2: 1.6, cnc: 1.6, robot: 1.6, autoline: 1.6, humanoid: 1.6, neuro: 1.6, aidisp: 1.6, twin: 1.6,
  quantum: 1.6, reactor: 1.6, whisper: 1.6, lamp: 1.6, amulet: 1.6, flywheel: 1.6, runes: 1.6, darkplan: 1.6,
  complex: 1.6, tome: 1.6, candles: 1.6, pentagram: 1.6, altar: 1.6, gate: 1.6, nameless: 1.6
};
for (const id of Object.keys(LATE_GROW)) { const u = UPS.find(x => x.id === id); if (u) u.grow = LATE_GROW[id]; }
/* Ступени полировки. Чтобы добавить новую — допиши запись в конец списка:
   n — название, c — цвет металла, sp — сколько пятен ржавчины осталось (из 12), sh — блеск (0–1), g — цвет свечения (необязательно). */
const MULT = 1.1;
const TIERS = [
  {n:"ржавая", c:"#6e3416", sp:12, sh:0},
  {n:"потёртая", c:"#85502e", sp:9, sh:0},
  {n:"очищенная", c:"#8f8478", sp:5, sh:.1},
  {n:"железная", c:"#736A64", sp:3, sh:.2},
  {n:"стальная", c:"#8e99a3", sp:2, sh:.3},
  {n:"полированная", c:"#cdd6df", sp:0, sh:.8},
  {n:"медная", c:"#c8693a", sp:0, sh:.6},
  {n:"латунная", c:"#d6a93a", sp:0, sh:.65},
  {n:"серебряная", c:"#e3e7ec", sp:0, sh:.9},
  {n:"золотая", c:"#f2c230", sp:0, sh:.8, g:"#ffd24a"},
  {n:"титановая", c:"#6f7f94", sp:0, sh:.55},
  {n:"рубиновая", c:"#d4183c", sp:0, sh:.6, g:"#ff4d6d"},
  {n:"алмазная", c:"#bff0ff", sp:0, sh:1, g:"#7fe3ff"},
  {n:"кислотная", c:"#7dff2a", sp:0, sh:.5, g:"#9bff4d"},
  {n:"вулканическая", c:"#A83E40", sp:0, sh:.6, g:"#F74E27"},
  {n:"хрендостаниумная", c:"#227850", sp:0, sh:.4, g:"#3DFF73"},
  {n:"космическая", c:"#3b1f9e", sp:0, sh:.7, g:"#9b6bff"},
  {n:"чудовищная", c:"#2b0a14", sp:0, sh:.4, g:"#ff2a4a"},
  {n:"инопланетная", c:"#9E55B3", sp:0, sh:.3, g:"#E279FF"},
  {n:"темноматериальная", c:"#3C3C3C", sp:0, sh:.4, g:"#FFFFFF"},
  {n:"межпространственная", c:"#FFFFFF", sp:0, sh:.9, g:"#FFFFFF"}
];
{ const pu = UPS.find(u => u.id === "polish"); pu.max = TIERS.length - 1; pu.grow = 6; }
