// Spelregels van Pionnenjacht. Positie van een pion: -1 = thuis, 0-39 = stappen vanaf de eigen start, 40-43 = eindhok.
export const KLEUREN = ['#ff4d6d', '#3fa9f5', '#ffd166', '#5fd068'];
export const PIONNEN = { 2: 'Kort: 2 pionnen', 3: 'Normaal: 3 pionnen', 4: 'Lang: 4 pionnen' };
export const MAX = 4, STAP = 230, ROL = 900;

const draai = ([x, y], n) => { for (let i = 0; i < n; i++) [x, y] = [10 - y, x]; return [x, y]; };
const KWART = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0]];
/** De 40 vakken op een raster van 11 bij 11. */
export const BAAN = [0, 1, 2, 3].flatMap(n => KWART.map(p => draai(p, n)));
export const hok = plek => [1, 2, 3, 4].map(x => draai([x, 5], plek));
export const thuis = plek => [[1, 1], [2, 1], [1, 2], [2, 2]].map(p => draai(p, plek));
export const vak = (plek, pos) => (plek * 10 + pos) % 40;
export const plaats = (plek, pion, pos) => pos < 0 ? thuis(plek)[pion] : pos < 40 ? BAAN[vak(plek, pos)] : hok(plek)[pos - 40];

export const nieuw = () => ({ fase: 'opzet', pionnen: 3, spelers: [], beurt: 0, nr: 0, worp: null, pogingen: 0, eind: 0, zet: null, winnaar: null });
const PLEKKEN = { 1: [0], 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };

export function begin(s, ids) {
  const wie = ids.slice(0, MAX);
  Object.assign(s, { fase: 'klaar', beurt: 0, nr: 0, worp: null, pogingen: 0, zet: null, winnaar: null, id: crypto.randomUUID(),
    spelers: wie.map((id, i) => ({ id, plek: PLEKKEN[wie.length][i], pos: Array(s.pionnen).fill(-1), geslagen: 0 })) });
}
export const aan = s => s.spelers[s.beurt];

/** Alle zetten die mogen met deze worp: { pion, naar, slaat }. */
export function zetten(s, worp = s.worp) {
  const p = aan(s), uit = [];
  p.pos.forEach((van, pion) => {
    const naar = van < 0 ? (worp === 6 ? 0 : null) : van + worp;
    if (naar == null || naar > 43 || p.pos.includes(naar)) return;
    // Pionnen die thuis staan zijn gelijk; één keuze is genoeg.
    if (van < 0 && uit.some(z => p.pos[z.pion] < 0)) return;
    const raak = naar < 40 && s.spelers.find(a => a !== p && a.pos.some(q => q >= 0 && q < 40 && vak(a.plek, q) === vak(p.plek, naar)));
    uit.push({ pion, van, naar, slaat: raak ? raak.id : null });
  });
  return uit;
}

export function gooi(s, worp = 1 + Math.floor(Math.random() * 6), nu = Date.now()) {
  if (s.fase !== 'klaar') return;
  s.worp = worp; s.zet = null; s.pogingen++; s.nr++;
  s.fase = 'rolt'; s.eind = nu + ROL;
}

/** De dobbelsteen ligt stil: kiezen, meteen zetten of de beurt voorbij. */
export function uitgerold(s, nu = Date.now()) {
  if (s.fase !== 'rolt') return;
  const z = zetten(s);
  if (z.length > 1) { s.fase = 'kies'; return; }
  if (z.length === 1) { s.fase = 'kies'; zet(s, z[0].pion, nu); return; }
  s.fase = 'niets'; s.eind = nu + 1300;
}

export function zet(s, pion, nu = Date.now()) {
  if (s.fase !== 'kies') return false;
  const z = zetten(s).find(x => x.pion === pion);
  if (!z) return false;
  const p = aan(s);
  s.zet = { ...z, speler: p.id, slagPion: null };
  p.pos[pion] = z.naar;
  if (z.slaat) {
    const a = s.spelers.find(x => x.id === z.slaat), i = a.pos.findIndex(q => q >= 0 && q < 40 && vak(a.plek, q) === vak(p.plek, z.naar));
    s.zet.slagPion = i; s.zet.slagVan = a.pos[i];
    a.pos[i] = -1; p.geslagen++;
  }
  s.fase = 'loopt';
  s.eind = nu + (z.van < 0 ? 1 : s.worp) * STAP + 450 + (z.slaat ? 700 : 0);
  return true;
}

/** Na het lopen (of als er niets kon): winst, nog eens gooien of de volgende. */
export function verder(s) {
  if (!['loopt', 'niets'].includes(s.fase)) return;
  const p = aan(s), niets = s.fase === 'niets';
  if (p.pos.every(q => q >= 40)) { s.fase = 'einde'; s.winnaar = p.id; return; }
  s.fase = 'klaar';
  // Zes = nog een keer. Niemand op de baan = drie pogingen om een zes te gooien.
  const nogEens = s.worp === 6 || (niets && s.pogingen < 3 && p.pos.every(q => q < 0 || q >= 40));
  if (s.worp === 6) s.pogingen = 0;
  if (!nogEens) { s.beurt = (s.beurt + 1) % s.spelers.length; s.pogingen = 0; s.worp = null; }
}

export function syncSpelers(s, ids) {
  if (['opzet', 'einde'].includes(s.fase)) return;
  const wie = aan(s).id, over = s.spelers.filter(p => ids.includes(p.id));
  if (over.length < 2) { s.fase = 'opzet'; s.spelers = []; return; }
  const ervoor = s.spelers.slice(0, s.beurt).filter(p => ids.includes(p.id)).length;
  s.spelers = over;
  s.beurt = ervoor % over.length;
  if (!ids.includes(wie)) { s.fase = 'klaar'; s.worp = null; s.pogingen = 0; s.zet = null; }
  for (const id of ids) if (s.spelers.length < MAX && !s.spelers.some(p => p.id === id)) {
    const plek = [0, 1, 2, 3].find(x => !s.spelers.some(p => p.plek === x)), nu = aan(s);
    s.spelers.push({ id, plek, pos: Array(s.pionnen).fill(-1), geslagen: 0 });
    s.spelers.sort((a, b) => a.plek - b.plek);
    s.beurt = s.spelers.indexOf(nu);
  }
}
