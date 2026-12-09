/* hazardSprites.js — SVG-спрайты опасностей (чистые данные).
   Подключён ПЕРЕД systems/hazards.js: hazards.js дополняет HAZ_SVG прямым присваиванием на этапе
   загрузки (HAZ_SVG.drunk/burn), поэтому таблица спрайтов обязана существовать к этому моменту.
   Спрайты хорроров живут в systems/horror.js по той же причине. */

const HAZ_SVG = {
  water:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6C50 6 18 44 18 64a32 32 0 0 0 64 0C82 44 50 6 50 6z" fill="#3fa9f5" stroke="#1e6fb8" stroke-width="3"/><ellipse cx="38" cy="62" rx="6" ry="12" fill="#fff" opacity=".45" transform="rotate(20 38 62)"/><circle cx="88" cy="30" r="5" fill="#3fa9f5"/><circle cx="12" cy="30" r="4" fill="#3fa9f5"/><circle cx="92" cy="54" r="3" fill="#3fa9f5"/></svg>',
  fire:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4C56 22 80 32 80 60a30 30 0 0 1-60 0C20 44 32 38 36 22C42 30 46 22 50 4z" fill="#ff5a1f"/><path d="M50 36C54 48 66 52 66 66a16 16 0 0 1-32 0C34 56 42 54 44 46C46 50 48 44 50 36z" fill="#ffb02e"/><path d="M50 62c3 5 8 6 8 12a8 8 0 0 1-16 0c0-4 3-5 4-8 2 2 3-1 4-4z" fill="#ffe27a"/></svg>',
  spark:'<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="58,4 22,56 46,56 38,96 80,40 54,40" fill="#ffd21f" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M14 20l8 6M86 20l-8 8M10 70l10-4M90 72l-10-4" stroke="#ffd21f" stroke-width="4" stroke-linecap="round"/></svg>',
  oil:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 22C74 18 92 36 88 56C84 76 64 88 46 84C26 80 10 68 14 50C18 32 32 24 50 22z" fill="#1c1410" stroke="#3a2a1d" stroke-width="3"/><ellipse cx="38" cy="44" rx="14" ry="6" fill="#7a5a3a" opacity=".55" transform="rotate(-20 38 44)"/><path d="M50 4C50 4 40 16 40 20a10 10 0 0 0 20 0C60 16 50 4 50 4z" fill="#1c1410"/></svg>'
};