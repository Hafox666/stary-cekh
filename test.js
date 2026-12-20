// test.js — оркестратор автотестов «Старого цеха» (0.0.28).
// Единственная точка входа: npm test, CI. require хелпера, require секций в исходном порядке,
// печать итога и код выхода — КОНТРАКТ, от которого зависит CI:
//   финальная строка — ровно «ИТОГ: N ok, M fail», завершение — process.exit(fail ? 1 : 0).
// Секции (tests/sections/*.js): [1]–[5] каптёрка/портреты · [6]–[12] ночь и стадии Тьмы ·
// [13] артефакты (+регрессия sanitize 0.0.19) · [14] ворота и концовки (+sanitize меты, 0.0.23) ·
// [15]–[17] инварианты проекта (каптёрка/лампы, синтаксис всех js, страж версий).
const H = require("./tests/helpers");
for (const name of ["01-kapt", "02-night", "03-artifacts", "04-endings", "05-project", "06-save"])
  require("./tests/sections/" + name)(H);
console.log(`\nИТОГ: ${H.pass} ok, ${H.fail} fail`);
process.exit(H.fail ? 1 : 0);
