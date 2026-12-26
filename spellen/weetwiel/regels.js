// Spelregels van Weetwiel: draai aan het rad, beantwoord de vraag en verzamel punten uit verschillende categorieën.
import { VRAGEN } from './vragen.js';

export const CATEGORIEEN = [
  { id: 'wereld', naam: 'Wereld', emoji: '🌍', kleur: '#4cc9f0' },
  { id: 'dieren', naam: 'Dieren en natuur', emoji: '🐾', kleur: '#7ae582' },
  { id: 'vroeger', naam: 'Vroeger', emoji: '🏺', kleur: '#ffd166' },
  { id: 'wetenschap', naam: 'Weten en rekenen', emoji: '🔬', kleur: '#b388ff' },
  { id: 'vermaak', naam: 'Film, boek en muziek', emoji: '🎬', kleur: '#ff5d8f' },
  { id: 'sport', naam: 'Sport en eten', emoji: '⚽', kleur: '#ff9f43' },
];
export const NIVEAUS = { kind: { naam: 'Kinderen', emoji: '🧒' }, groot: { naam: 'Volwassenen', emoji: '🧠' } };
export const LENGTES = { kort: { naam: 'Kort', doel: 3 }, normaal: { naam: 'Normaal', doel: 4 }, lang: { naam: 'Lang', doel: 6 } };
export const TIJD = 30, DRAAITIJD = 3500;
export const cat = id => CATEGORIEEN.find(c => c.id === id);

export const nieuw = (ids, niveaus = {}) => ({ fase: 'opzet', lengte: 'normaal', niveaus: { ...niveaus }, volgorde: [...ids], punten: {}, beurt: 0, nr: 0, vraag: null, eind: 0, winnaars: [] });
export const niveauVan = (s, p) => s.niveaus[p.id] ?? (p.gast ? 'kind' : 'groot');
export const aanBeurt = s => s.volgorde[s.beurt];
export const doel = s => LENGTES[s.lengte].doel;

export function begin(s, ids) {
  Object.assign(s, { fase: 'klaar', volgorde: [...ids], punten: Object.fromEntries(ids.map(id => [id, []])), beurt: 0, nr: 0, vraag: null, winnaars: [], id: crypto.randomUUID() });
}
const schud = (l, kans) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(kans() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Kiest een categorie die deze speler nog mist, met een vraag die nog niet geweest is. */
export function draai(s, niveau, gebruikt, nu = Date.now(), kans = Math.random) {
  if (s.fase !== 'klaar') return;
  const mist = CATEGORIEEN.filter(c => !s.punten[aanBeurt(s)].includes(c.id));
  const c = mist[Math.floor(kans() * mist.length)].id, key = c + '-' + niveau, alle = VRAGEN[c][niveau];
  let over = alle.filter(q => !(gebruikt[key] ?? []).includes(q.v));
  if (!over.length) { gebruikt[key] = []; over = alle; }
  const q = over[Math.floor(kans() * over.length)];
  gebruikt[key] = [...(gebruikt[key] ?? []), q.v];
  const opties = schud([q.goed, ...q.fout], kans);
  s.vraag = { cat: c, v: q.v, opties, goed: opties.indexOf(q.goed), gekozen: null };
  s.fase = 'draai'; s.eind = nu + DRAAITIJD;
}
export function toonVraag(s, nu = Date.now()) { if (s.fase === 'draai') { s.fase = 'vraag'; s.eind = nu + TIJD * 1000; } }

/** i = gekozen antwoord, of null als de tijd op is. */
export function antwoord(s, i) {
  if (s.fase !== 'vraag') return;
  s.vraag.gekozen = i; s.fase = 'antwoord';
  if (i === s.vraag.goed) s.punten[aanBeurt(s)].push(s.vraag.cat);
}
export const isGoed = s => s.vraag?.gekozen === s.vraag?.goed;

export function volgende(s) {
  if (s.fase !== 'antwoord') return;
  s.vraag = null; s.nr++;
  s.beurt = (s.beurt + 1) % s.volgorde.length;
  s.fase = 'klaar';
  eindeRonde(s);
}
// Pas aan het eind van een ronde kijken we wie er klaar is: iedereen heeft dan evenveel beurten gehad.
function eindeRonde(s) {
  if (s.beurt !== 0) return;
  s.winnaars = s.volgorde.filter(id => s.punten[id].length >= doel(s));
  if (s.winnaars.length) s.fase = 'einde';
}

export function syncSpelers(s, ids) {
  if (s.fase === 'opzet') { s.volgorde = [...ids]; return; }
  if (s.fase === 'einde') return;
  if (!ids.length) { s.fase = 'opzet'; s.volgorde = []; return; }
  const wie = aanBeurt(s), weg = !ids.includes(wie);
  const ervoor = s.volgorde.slice(0, s.beurt).filter(id => ids.includes(id)).length;
  s.volgorde = s.volgorde.filter(id => ids.includes(id));
  s.beurt = ervoor;
  for (const id of ids) if (!s.volgorde.includes(id)) {
    // Wie later instapt, begint gelijk met de speler die het minst heeft.
    const minst = [...s.volgorde].sort((a, b) => s.punten[a].length - s.punten[b].length)[0];
    s.punten[id] ??= minst ? [...s.punten[minst]] : [];
    s.volgorde.push(id);
  }
  if (weg) {
    s.vraag = null; s.fase = 'klaar';
    if (s.beurt >= s.volgorde.length) { s.beurt = 0; eindeRonde(s); }
  }
}
