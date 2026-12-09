# WORKFLOW.md — как работать с кодом «Старого цеха»

Файл для разработчика и для ИИ-ассистента. Цель: любая правка без полного
разбора проекта. Обновляйте этот файл вместе с каждым патчем.

Текущая версия: **0.0.16** (лор «Три слоя», слой 1: сюжетные диалоги Петровича
с триггерами, сплетни капёрки, квитанции «владельца» при срыве квоты).
Запуск: двойной щелчок по `index.html`. Сборщики, ES-модули, зависимости — не использовать.

---

## 1. Карта файлов (что где искать)

### CSS (подключены в `<head>`, порядок важен)
| Файл | Содержимое |
|---|---|
| `css/main.css` | темы (`:root`), каркас, списки улучшений, квота, окно смены/навыков, Debug-стили |
| `css/rooms.css` | лента комнат `.rooms`, точки-переключатели `.dots` |
| `css/animations.css` | все `@keyframes` и `@media (prefers-reduced-motion)` для элементов из main.css |
| `css/effects.css` | опасности `.hz/.hzfx`, хорроры `.scare`, бонусы, тьма `.dark`, всплывающий `.pop`. Здесь же media-блоки reduced-motion для ЭТИХ элементов (иначе при порядке ссылок main→rooms→animations→effects базовые правила перекрывали бы переопределения) |

### JS — data (чистые данные, без побочных эффектов)
| Файл | Содержимое |
|---|---|
| `js/data/config.js` | журнал `dlog/LOG`, утилиты `fmt/fmtD/setText/el`, `GAME_VERSION`, `RUB_PER_10MIN`, `safeStep/INIT_ERRORS` (0.0.15). Грузится ПЕРВЫМ — сюда кладут всё, что нужно остальным на этапе загрузки |
| `js/data/rooms.js` | палитры, таблица `ROOMS`, цветовые утилиты `hex/mix` |
| `js/data/save.js` | ключ `crystal-clicker-v1`, `MAXN`, функция `save()`. Чтение localStorage — в `core/state.js` (рядом с созданием `S`) |

### JS — core (инфраструктура)
| Файл | Содержимое |
|---|---|
| `js/core/state.js` | состояние `S`: создание, загрузка из localStorage, `sanitize()` |
| `js/core/events.js` | интервалы событий `EVT`, `rnd`, общая пауза `quietUntil` |
| `js/core/game.js` | игровой цикл: `FPS_OPTIONS`, `GAME`, `gameFrame/every/stopEvery`, главный тик экономики (`every(0, ...)`) |
| `js/core/selfcheck.js` | самопроверка загрузки (0.0.15): список `SELF_NEED` (ключевые глобалы по слоям), `selfHas()`, экранное сообщение об ошибках. Подключён ПОСЛЕДНИМ — должен выполниться даже если `main.js` упал (см. п. 3) |

### JS — systems (игровая логика)
| Файл | Содержимое |
|---|---|
| `js/systems/economy.js` | цены `cost`, кэш `base()`, `perClick/perSec`, квота `Q`/`qStart`/`settle`/`qUpdate`, офлайн-доход `AWAY_*`/`grantAway`, квитанции «владельца» `OWNER_NOTES` (0.0.16) |
| `js/systems/upgrades.js` | `UPS`, таблицы `WORKSHOP/AUTOMATION`, `ICONS`, ступени `TIERS`, кнопки списков, `clampOwn` |
| `js/systems/hazards.js` | `HAZARDS`, состояние `hz`, спавн/очистка, мини-игры `MINI`, тикер `every(1000)` |
| `js/systems/bonuses.js` | `BONUSES`, бафф `buff`, иммунитет `immuneUntil`, `bonusDue/spawnBonus`, тикер `every(500)`, спрайт `HAT_SVG` |
| `js/systems/shifts.js` | смены: `PERMS`, `permLvl`, кулдауны `skillCd`, `useSkill`, `shiftReward`, `commitShift/startNewShift` |
| `js/systems/basement.js` | подвал: `BSM_AT`, `openBasement`, пульс/аритмия `pulseUntil/arhUntil`, тьма `S.dark`, `feedHeart`, очередь диалогов `queueDlg` |
| `js/systems/horror.js` | `HORRORS`, скримеры, `spawnHorror/clearHorror`, `hrTog`, спрайты `HR_SVG/FACE_SVG/SHADOW_SVG` (живут здесь — файл дополняет их на загрузке) |
| `js/systems/petrovich.js` | `DIALOGS`, движок диалогов (`startDialog/showNode/typed/endDialog`), приветствие, сюжетные триггеры `LORE_TRIGGERS` и сплетни `GOSSIP` (0.0.16) |

### JS — visual (чистые данные и отрисовка)
| Файл | Содержимое |
|---|---|
| `js/visual/hazardSprites.js` | таблица спрайтов `HAZ_SVG`. Подключён ПЕРЕД `systems/hazards.js` (тот дополняет её на загрузке) |
| `js/visual/factory.js` | отрисовка шестерни: `drawFinish`, `drawMinis`, `involuteGear`, `drawGear` |
| `js/visual/machines.js` | вращение: `gearClick`, `spinLoop`, `autoRaw` |
| `js/visual/effects.js` | счётчик CPS/режим ×2, тряска экрана `shakeLoop` |

### JS — ui
| Файл | Содержимое |
|---|---|
| `js/ui/interface.js` | `render()`, клик по `#gem`, кнопка `#fpstog` |
| `js/ui/shop.js` | панель навыков `#skillbar` (`SKILL_ICONS/skb/drawSkillBar`), окно смены `openShift/closeShift/drawShift` |
| `js/ui/popups.js` | очередь тостов `showToast/note` |
| `js/ui/navigation.js` | комнаты: `applyTheme`, точки, свайпы (`swipeFrom/swipeSettle`), ресайз |
| `js/ui/debug.js` | панель Debug (блок DEBUG-START/END), `DBG` |

### Точка входа
| Файл | Содержимое |
|---|---|
| `js/main.js` | инициализация после загрузки всех файлов: одноразовые вызовы ЧЕРЕЗ `safeStep` (0.0.15), автосохранение, офлайн-начисление, флаг `window.__CEKH_INIT_OK`, `startGameLoop()`, `render()`, журнал правок [1]–[15] |

---

## 2. Порядок подключения скриптов (index.html)

```
data/config.js → data/rooms.js → data/save.js → core/state.js → core/events.js
→ core/game.js → systems/economy.js → systems/upgrades.js
→ visual/hazardSprites.js → systems/hazards.js          ← исключение из шаблона, см. п.3
→ systems/bonuses.js → systems/shifts.js → systems/basement.js
→ systems/horror.js → systems/petrovich.js
→ ui/interface.js → ui/shop.js → ui/popups.js → ui/navigation.js → ui/debug.js
→ visual/factory.js → visual/machines.js → visual/effects.js → main.js
→ core/selfcheck.js                                      ← всегда последним, см. п.3
```

Общий принцип: **data → core → systems → ui → visual → main**.
Новый файл вставляйте в свой слой; если его данные нужны на загрузке раньше —
либо переносите данные в `data/config.js`, либо (как с hazardSprites.js)
документируете исключение здесь и в шапке `index.html`.

---

## 3. Жёсткие зависимости загрузки (не нарушать!)

1. `config.js` первым: `dlog`, `fmt/fmtD`, `setText`, `el`, `safeStep` используются почти всеми.
2. `hazardSprites.js` ДО `hazards.js`: `hazards.js` делает `HAZ_SVG.drunk = …` на загрузке (иначе `ReferenceError: HAZ_SVG is not defined`, игра встаёт).
3. Спрайты хорроров — внутри `horror.js` (он же дополняет их на загрузке).
4. `HAT_SVG` — в `bonuses.js`, потому что `shop.js` (`SKILL_ICONS`) читает его на загрузке, а shop грузится позже bonuses.
5. `save.js` даёт `KEY/MAXN` для `state.js` → save.js раньше state.js.
6. Одноразовые вызовы (`clampOwn`, офлайн-начисление, старт цикла) — только в `main.js` (последним из игровых), через `safeStep`; прямых обращений к `S`/функциям вне `safeStep` там нет — иначе обрыв убил бы файл раньше самопроверки.
7. Таблицы (`UPS`, `HAZARDS`, `HORRORS`, `BONUSES`, `DIALOGS`) дополняются `Object.assign`/`UPS.push` в своих же файлах — новые записи добавляйте в тот же файл, где таблица.
8. `core/selfcheck.js` — ПОСЛЕДНИМ, после `main.js`: его задача — выполниться ДАЖЕ если `main.js` (или любой другой файл) упал, и показать диагноз. Внутри только чтение глобалов, никаких зависимостей от состояния игры.

---

## 4. Куда класть новый код

1. Новая глобальная константа/настройка → `data/config.js`.
2. Новое улучшение → запись в таблицу в `systems/upgrades.js` (логика списков сама подхватит).
3. Новая опасность → `HAZARDS` + спрайт в `visual/hazardSprites.js` + (если есть) мини-игра в `hazards.js` (`MINI`).
4. Новый хоррор → `horror.js` (`HORRORS` + спрайт там же).
5. Новый бонус → `BONUSES` + обработчик в `BONUS_RUN` в `bonuses.js`.
6. Новый диалог → `DIALOGS` в `petrovich.js`, запуск через `queueDlg("id")` (сюжетные диалоги 0.0.16 идут через триггеры `LORE_TRIGGERS` там же).
7. Новый навык → `PERMS` в `shifts.js`; влияние на игру — читать `permLvl("id")` в нужном месте (см. примеры `handsMult`, `darkGainMult`, `useSkill`).
8. Новая комната → `ROOMS` в `data/rooms.js` + `<section class="room">` в index.html + SVG-фон.
9. Переменные/функции/ID не переименовывать без необходимости; ключ сохранения `crystal-clicker-v1` — никогда.

---

## 5. Сохранения и совместимость

1. Ключ: `crystal-clicker-v1`. Структура объекта `S` расширяется, но не ломается: новые поля появляются через `sanitize()` в `core/state.js` (образец — миграция `skillCh/skillCd` из 0.0.13).
2. Добавили новое поле в `S` → сразу добавьте его проверку/дефолт в `sanitize()`.
3. Старые сейвы должны открываться без потерь — это пункт обязательного теста.

---

## 6. Протокол тестирования (обязательный минимум для приёмки патча)

Автотест: свежий браузер, мобильный экран 390×844, запуск через `file://`.

1. Загрузка `index.html` — 0 ошибок консоли.
2. Диалог приветствия проходится до конца.
3. 3 клика по шестерне = ровно +3 (без улучшений).
4. Покупка улучшения — списание точное по формуле цены.
5. Переключение комнат точками; свайп листает не больше одной комнаты.
6. Debug: пауза включается/снимается, панель построена.
7. Смена: награда = `floor(секунд/6)` ₽; «Начать новую смену» обнуляет детали.
8. Подвал (Debug → «подвал» или `S.total ≥ 25000`): открывается, диалог Петровича проходится, кормление сердца даёт +18% тьмы и пульс ×2.
9. F5 после `save()` — прогресс на месте.
10. Сейв от предыдущей версии загружается без потерь.
11. Самопроверка (0.0.15): из рабочей КОПИИ проекта убрать один `<script>` (например, `js/systems/bonuses.js`) → при перезагрузке игра показывает «Игра загрузилась не полностью» со списком недостающих глобалов, а не молчит; в исправной копии сообщения нет, в журнале Debug запись «самопроверка загрузки: OK».

Дополнительно для 0.0.16 (лор): сюжетные диалоги (`owner`, `valera`, `zina`, `gudok`)
проходятся выборами до конца; сплетни видны как тост «Капёрка: …» (в логе Debug —
записи `DLG сплетня: …`); при срыве квоты текст — «Квота не выплачена!» + случайная
квитанция «владельца».

Полный прогон всех 11 пунктов — на релизные версии. Для промежуточных правок —
только затронутые пункты + п. 1, 2, 9.

---

## 7. Формат запроса на правку (для работы с ИИ)

```
Патч 0.0.X.
Файлы: js/systems/…, js/ui/…        ← какие, по-вашему, затронуты
Задача: <одна конкретная механика>
Приёмка: <измеримый критерий>
Журнал: пункт [N]
```

Правила: одна задача = один патч; якоря вместо перепечатывания кода;
крупные фичи дробить на «логика → UI → баланс».

---

## 8. Чек-лист перед релизом версии

1. Все пункты п. 6 — пройдены.
2. `GAME_VERSION` в `data/config.js` увеличен на один патч.
3. Журнал в `js/main.js` дописан: [N] что/зачем/как проверить.
4. `WORKFLOW.md` обновлён: новые файлы в карту, новые зависимости в п. 3.
5. Запись в `CHANGELOG.md`.
6. Коммит: сообщение `0.0.X: <задача>`, один патч = один коммит.
7. Проект перепакован в ZIP (`Старый цех 0.0.X.zip`).
