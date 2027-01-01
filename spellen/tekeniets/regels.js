// Spelregels van Teken iets: thema, tekenen, sterren geven, uitslag per ronde.
import { THEMAS } from './themas.js';
export const MIN = 3;
export const NIVEAUS = { gewoon: { naam: 'Gewoon', emoji: '🏠' }, gek: { naam: 'Gek', emoji: '🤪' }, alles: { naam: 'Alles', emoji: '🎲' } };
export const INLEVERTIJD = 15000;   // zo lang wacht de tv na afloop nog op tekeningen die onderweg zijn

export const nieuw = () => ({ fase: 'opzet', niveau: 'alles', tijd: 5, rondes: 3, id: null, nr: 0, thema: null, eind: 0, deelnemers: [], binnen: [],
  volgorde: [], nu: 0, stemmen: {}, punten: {}, sterren: {}, uitslag: [], rondewinnaars: [], winnaars: [], galerij: [] });

const schud = (l, kans) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(kans() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Trekt een thema dat nog niet geweest is; is alles op, dan begint de lijst opnieuw. */
export function trekThema(niveau, gebruikt, kans = Math.random) {
  const alle = niveau === 'alles' ? Object.values(THEMAS).flat() : THEMAS[niveau];
  let over = alle.filter(t => !gebruikt.includes(t));
  if (!over.length) { const laatst = gebruikt[gebruikt.length - 1]; gebruikt.splice(0, gebruikt.length, ...gebruikt.filter(t => !alle.includes(t))); over = alle.filter(t => t !== laatst); }
  const t = over[Math.floor(kans() * over.length)];
  gebruikt.push(t);
  return t;
}
export const aanDeBeurt = s => s.volgorde[s.nu];
/** Herkent een tekening van precies deze ronde. */
export const ronde = s => `${s.id}-${s.nr}`;

export function begin(s, ids, gebruikt, kans) {
  if (ids.length < MIN) return;
  Object.assign(s, { id: crypto.randomUUID(), nr: 0, punten: {}, sterren: {}, winnaars: [] });
  nieuweRonde(s, gebruikt, kans);
}
function nieuweRonde(s, gebruikt, kans) {
  Object.assign(s, { fase: 'thema', nr: s.nr + 1, thema: trekThema(s.niveau, gebruikt, kans), deelnemers: [], binnen: [], volgorde: [], nu: 0, stemmen: {}, uitslag: [], rondewinnaars: [] });
}
export function anderThema(s, gebruikt, kans) { if (s.fase === 'thema') s.thema = trekThema(s.niveau, gebruikt, kans); }
export function startTekenen(s, ids, nu = Date.now()) {
  if (s.fase !== 'thema' || ids.length < MIN) return;
  ids.forEach(id => { s.punten[id] ??= 0; s.sterren[id] ??= 0; });
  Object.assign(s, { fase: 'tekenen', deelnemers: [...ids], eind: nu + s.tijd * 60000 });
}
export function lever(s, id, kans) {
  if (!['tekenen', 'inleveren'].includes(s.fase) || !s.deelnemers.includes(id)) return false;
  if (!s.binnen.includes(id)) s.binnen.push(id);
  if (s.binnen.length === s.deelnemers.length) naarStemmen(s, kans);
  return true;
}
export function verderTekenen(s, id) { if (s.fase === 'tekenen') s.binnen = s.binnen.filter(x => x !== id); }
export function tijdOp(s, nu = Date.now()) { if (s.fase === 'tekenen') { s.fase = 'inleveren'; s.eind = nu + INLEVERTIJD; } }
export function naarStemmen(s, kans = Math.random) {
  if (!['tekenen', 'inleveren'].includes(s.fase)) return;
  // Geschud: de volgorde verraadt niet wie het eerst klaar was.
  Object.assign(s, { volgorde: schud(s.binnen, kans), nu: 0, stemmen: {}, fase: 'stemmen' });
  if (!s.volgorde.length) telOp(s);
}
/** Wie mag nu sterren geven: alle tekenaars die er nog zijn, behalve de maker. */
export const stemmers = s => s.deelnemers.filter(id => id !== aanDeBeurt(s));
export function stem(s, van, sterren) {
  if (s.fase !== 'stemmen' || !Number.isInteger(sterren) || sterren < 0 || sterren > 5 || !stemmers(s).includes(van)) return false;
  (s.stemmen[aanDeBeurt(s)] ??= {})[van] = sterren;
  controleer(s);
  return true;
}
function controleer(s) { const v = s.stemmen[aanDeBeurt(s)] ?? {}; if (stemmers(s).every(id => id in v)) volgendeTekening(s); }
export function volgendeTekening(s) {
  if (s.fase !== 'stemmen') return;
  if (++s.nu >= s.volgorde.length) telOp(s);
}
function telOp(s) {
  // Het gemiddelde telt, zodat een gemiste stem niemand benadeelt.
  s.uitslag = s.volgorde.map(id => {
    const v = Object.values(s.stemmen[id] ?? {}), som = v.reduce((a, b) => a + b, 0);
    return { id, gem: v.length ? Math.round(som / v.length * 1000) / 1000 : 0 };
  }).sort((a, b) => b.gem - a.gem);
  const top = s.uitslag.length ? s.uitslag[0].gem : 0;
  s.rondewinnaars = top > 0 ? s.uitslag.filter(u => u.gem === top).map(u => u.id) : [];
  s.rondewinnaars.forEach(id => s.punten[id]++);
  s.uitslag.forEach(u => { s.sterren[u.id] = Math.round((s.sterren[u.id] + u.gem) * 1000) / 1000; });
  s.fase = 'uitslag';
}
/** Meeste gewonnen rondes wint; bij gelijkspel tellen alle sterren samen. */
export const stand = (s, ids) => ids.filter(id => id in s.punten).sort((a, b) => s.punten[b] - s.punten[a] || s.sterren[b] - s.sterren[a]);
export function volgende(s, ids, gebruikt, kans) {
  if (s.fase !== 'uitslag') return;
  if (s.nr < s.rondes && ids.length >= MIN) return nieuweRonde(s, gebruikt, kans);
  s.fase = 'einde';
  const r = stand(s, ids), a = r[0];
  s.winnaars = a && s.sterren[a] > 0 ? r.filter(id => s.punten[id] === s.punten[a] && s.sterren[id] === s.sterren[a]) : [];
}
/** Iemand weg: de rest gaat door. Een tekening die al binnen is blijft meedoen. Nieuwe spelers tekenen vanaf de volgende ronde. */
export function syncSpelers(s, ids) {
  if (!['tekenen', 'inleveren', 'stemmen'].includes(s.fase)) return;
  const over = s.deelnemers.filter(id => ids.includes(id));
  if (over.length === s.deelnemers.length) return;
  s.deelnemers = over;
  if (s.fase === 'stemmen') return controleer(s);
  s.binnen = s.binnen.filter(id => ids.includes(id));
  if (over.length < MIN) s.fase = 'opzet';
  else if (s.binnen.length === over.length) naarStemmen(s);
}
