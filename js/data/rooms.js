/* rooms.js — данные комнат: палитры, таблица ROOMS, цветовые утилиты hex/mix */

/* КОМНАТЫ. Чтобы добавить новую: 1) добавь запись сюда в нужном порядке (слева направо),
   2) добавь <section class="room"> в том же месте в #rooms, 3) добавь svg-фон с id из поля bg.
   Цвета задаются отдельно для светлой и тёмной темы и плавно перетекают при свайпе. */
const BASEMENT_PAL = {bg:"#08080b", surface:"#14141b", line:"#2b2b38", muted:"#8b8b9c", accent:"#c0414f", gem:"#e0555f", ink:"#e8e6ee", "on-accent":"#ffffff"};
const DEBUG_PAL = {bg:"#101410", surface:"#1a201a", line:"#2f3b2f", muted:"#8fa88f", accent:"#7dff7d", gem:"#7dff7d", ink:"#d6f5d6", "on-accent":"#06200a"};
const ROOMS = [
  { name: "Мастерская", bg: "bgL",
    light: {bg:"#f4ebdf", surface:"#fffaf3", line:"#e2d2bd", muted:"#7a6650", accent:"#4f6d8a", gem:"#b0541f"},
    dark:  {bg:"#1e1710", surface:"#2b2117", line:"#46372a", muted:"#b8a48c", accent:"#7fa3c4", gem:"#ff9a55"} },
  { name: "Цех", bg: "bgC", home: true,
    light: {bg:"#efeaff", surface:"#ffffff", line:"#d8d0f5", muted:"#6a6290", accent:"#6a45f0", gem:"#b86200"},
    dark:  {bg:"#150f33", surface:"#211a4d", line:"#352c70", muted:"#a99fd6", accent:"#8b6cff", gem:"#ffb23e"} },
  { name: "Автоматика", bg: "bgR",
    light: {bg:"#e4f1ef", surface:"#f8fffe", line:"#bcdcd7", muted:"#4f7872", accent:"#0e8f86", gem:"#0b7a55"},
    dark:  {bg:"#0c1f20", surface:"#12302f", line:"#1f4a48", muted:"#8cc2bb", accent:"#3fd1c5", gem:"#7cf5a8"} },
  { name: "Каптёрка", bg: "bgK",
    light: {bg:"#f3e7d3", surface:"#fff6e6", line:"#dfc9a6", muted:"#7d6849", accent:"#a9702f", gem:"#b0541f"},
    dark:  {bg:"#221a11", surface:"#2e2418", line:"#4a3b28", muted:"#c2ab8c", accent:"#d99a4e", gem:"#ff9a55"} },
  { name: "Подвал", bg: "bgB", sec: "secB", lock: true, light: BASEMENT_PAL, dark: BASEMENT_PAL },
  { name: "Debug", bg: "bgD", sec: "secD", dbg: true, light: DEBUG_PAL, dark: DEBUG_PAL }
];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, f) => { const x = hex(a), y = hex(b); return "rgb(" + x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(",") + ")"; };
