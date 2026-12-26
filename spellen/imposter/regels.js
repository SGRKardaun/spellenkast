// Spelregels van Imposter: iedereen kent het woord, behalve de imposter.
import { NIVEAUS, trek } from '../zandloper/regels.js';
export { NIVEAUS };
export const MIN = 3;
export const autoAantal = n => (n >= 7 ? 2 : 1);

export const nieuw = () => ({ fase: 'opzet', niveau: 'makkelijk', rondes: 2, woorden: 3, aantal: null, deelnemers: [], imposters: [], woord: null,
  gezien: [], beurt: 0, ronde: 1, stemmen: {}, punten: {}, nr: 0, uitslag: null, winnaars: [] });
/** Twee imposters kan vanaf zes spelers; zonder keuze bepaalt de groepsgrootte het. */
export const aantalImposters = (s, n) => (n < 6 ? 1 : s.aantal ?? autoAantal(n));

const schud = (l, kans) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(kans() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function begin(s, ids, gebruikt, kans = Math.random) {
  if (ids.length < MIN) return;
  s.punten = Object.fromEntries(ids.map(id => [id, 0])); s.nr = 0; s.winnaars = []; s.id = crypto.randomUUID();
  nieuwWoord(s, ids, gebruikt, kans);
}
export function nieuwWoord(s, ids, gebruikt, kans = Math.random) {
  const [{ w, e }] = trek(s.niveau, gebruikt, 1, kans);
  ids.forEach(id => (s.punten[id] ??= 0));
  // Los van elkaar geloot: wie begint zegt dus niets over wie de imposter is.
  Object.assign(s, { fase: 'kijken', woord: { w, e }, deelnemers: schud(ids, kans), imposters: schud(ids, kans).slice(0, aantalImposters(s, ids.length)),
    gezien: [], beurt: 0, ronde: 1, stemmen: {}, uitslag: null, nr: s.nr + 1 });
}
export function gezien(s, id) {
  if (s.fase !== 'kijken' || !s.deelnemers.includes(id) || s.gezien.includes(id)) return;
  s.gezien.push(id);
  if (s.gezien.length === s.deelnemers.length) s.fase = 'hints';
}
export const aan = s => s.deelnemers[s.beurt];
export function hintGegeven(s) {
  if (s.fase !== 'hints') return;
  if (++s.beurt < s.deelnemers.length) return;
  s.beurt = 0;
  if (s.ronde >= s.rondes) s.fase = 'stemmen'; else s.ronde++;
}
export function stem(s, id, op) {
  const k = s.imposters.length, keuze = [...new Set(op ?? [])].filter(x => x !== id && s.deelnemers.includes(x));
  if (s.fase !== 'stemmen' || !s.deelnemers.includes(id) || keuze.length !== k) return;
  s.stemmen[id] = keuze;
  if (s.deelnemers.every(x => s.stemmen[x])) onthul(s);
}
function onthul(s) {
  const tel = Object.fromEntries(s.deelnemers.map(id => [id, 0]));
  Object.values(s.stemmen).flat().forEach(id => tel[id]++);
  // Gepakt = duidelijk bij de meest gekozen spelers (één imposter: de meeste stemmen, twee: de top twee). Bij gelijkspel ontsnapt de imposter.
  const k = s.imposters.length;
  const gepakt = s.imposters.filter(id => tel[id] > 0 && s.deelnemers.filter(x => x !== id && tel[x] >= tel[id]).length < k), groep = gepakt.length === k;
  if (groep) s.deelnemers.forEach(id => { if (!s.imposters.includes(id)) s.punten[id]++; });
  else s.imposters.forEach(id => { if (!gepakt.includes(id)) s.punten[id]++; });
  s.uitslag = { tel, gepakt, groep };
  s.fase = 'uitslag';
}
export function volgende(s, ids, gebruikt, kans) {
  if (s.fase !== 'uitslag') return;
  if (s.nr >= s.woorden || ids.length < MIN) {
    s.fase = 'einde';
    const mee = ids.filter(id => id in s.punten), top = Math.max(...mee.map(id => s.punten[id]));
    s.winnaars = mee.filter(id => s.punten[id] === top);
  } else nieuwWoord(s, ids, gebruikt, kans);
}
/** Iemand weg: verder zonder die speler, of een nieuw woord als het de imposter was. Nieuwe spelers doen mee vanaf het volgende woord. */
export function syncSpelers(s, ids, gebruikt) {
  if (['opzet', 'uitslag', 'einde'].includes(s.fase)) return;
  if (s.deelnemers.every(id => ids.includes(id))) return;
  if (ids.length < MIN) { s.fase = 'opzet'; return; }
  const over = s.deelnemers.filter(id => ids.includes(id));
  if (over.length < MIN || s.imposters.some(id => !ids.includes(id))) { s.nr--; nieuwWoord(s, ids, gebruikt); return; }
  const wie = aan(s), voor = s.deelnemers.slice(0, s.beurt).filter(id => ids.includes(id)).length;
  s.deelnemers = over;
  s.gezien = s.gezien.filter(id => ids.includes(id));
  if (s.fase === 'kijken') { if (s.gezien.length === over.length) s.fase = 'hints'; return; }
  if (s.fase === 'hints') { s.beurt = voor; if (!ids.includes(wie) && voor >= over.length) { s.beurt = over.length - 1; hintGegeven(s); } return; }
  // Tijdens het stemmen: stemmen van of op de vertrokken speler vervallen.
  for (const [id, op] of Object.entries(s.stemmen)) if (!ids.includes(id) || op.some(x => !ids.includes(x))) delete s.stemmen[id];
  if (over.every(x => s.stemmen[x])) onthul(s);
}
