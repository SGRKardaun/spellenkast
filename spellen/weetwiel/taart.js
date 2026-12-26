import { h } from '../../js/gedeeld.js';
import { CATEGORIEEN } from './regels.js';
const punt = (hoek, r) => [50 + r * Math.sin(hoek), 50 - r * Math.cos(hoek)].map(x => x.toFixed(2)).join(' ');
/** Rond bord met zes punten; `vol` = lijst met categorieën die gekleurd zijn. */
export function taart(vol, emoji = false) {
  const el = h('div', { class: 'ww-taart' }), stap = Math.PI / 3;
  el.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="${vol.length} van 6">` + CATEGORIEEN.map((c, i) => {
    const m = i * stap, [x, y] = punt(m, 33).split(' ');
    return `<path d="M50 50L${punt(m - stap / 2, 48)}A48 48 0 0 1 ${punt(m + stap / 2, 48)}Z" fill="${vol.includes(c.id) ? c.kleur : 'rgba(255,255,255,.1)'}" stroke="#1d1150" stroke-width="2"/>` +
      (emoji ? `<text x="${x}" y="${y}" font-size="13" text-anchor="middle" dominant-baseline="central" transform="rotate(${i * 60} ${x} ${y})">${c.emoji}</text>` : '');
  }).join('') + '</svg>';
  return el;
}
