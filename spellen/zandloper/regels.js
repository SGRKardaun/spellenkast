// Spelregels van Zandloper: leg in 30 seconden zoveel mogelijk woorden uit. Pure logica, zonder scherm.
import { WOORDEN } from './woorden.js';

export const NIVEAUS = {
  plaatjes:  { naam: 'Plaatjes', emoji: '🧸', uitleg: 'Voor wie nog niet kan lezen' },
  makkelijk: { naam: 'Makkelijk', emoji: '🙂', uitleg: 'Voor kinderen' },
  moeilijk:  { naam: 'Moeilijk', emoji: '🧠', uitleg: 'Voor volwassenen' },
};
export const TEAMS = [
  { naam: 'Team Zon', emoji: '☀️', kleur: '#ffd166' },
  { naam: 'Team Maan', emoji: '🌙', kleur: '#4cc9f0' },
  { naam: 'Team Komeet', emoji: '☄️', kleur: '#ff5d8f' },
  { naam: 'Team Blad', emoji: '🍀', kleur: '#7ae582' },
];
export const LENGTES = {
  kort: { naam: 'Kort', doel: 12, beurten: 4 }, normaal: { naam: 'Normaal', doel: 20, beurten: 8 }, lang: { naam: 'Lang', doel: 30, beurten: 12 },
};
export const TIJDEN = [30, 45, 60];
export const PER_BEURT = 5;

export function nieuw(ids, niveaus = {}) {
  const s = { fase: 'opzet', modus: ids.length < 4 ? 'samen' : 'teams', lengte: 'normaal', tijd: 30, aantalTeams: 2,
    niveaus: { ...niveaus }, teams: [], beurt: 0, gespeeld: 0, woorden: [], eind: 0, winnaar: null };
  verdeel(s, ids);
  return s;
}

/** Verdeelt iedereen opnieuw; laat je de volgorde weg, dan blijven de teams zoveel mogelijk gelijk. */
export function verdeel(s, ids) {
  if (s.modus === 'teams' && ids.length < 4) s.modus = 'samen';
  s.aantalTeams = Math.max(2, Math.min(s.aantalTeams, TEAMS.length, Math.floor(ids.length / 2)));
  const n = s.modus === 'samen' ? 1 : s.aantalTeams;
  s.teams = Array.from({ length: n }, (_, i) => ({ ...(s.modus === 'samen' ? { naam: 'Samen', emoji: '🤝', kleur: '#b388ff' } : TEAMS[i]), leden: [], punten: 0, volgende: 0 }));
  ids.forEach((id, i) => s.teams[i % n].leden.push(id));
}

export function verplaats(s, id) {
  if (s.fase !== 'opzet' || s.teams.length < 2) return;
  const i = s.teams.findIndex(t => t.leden.includes(id));
  if (i < 0) return;
  s.teams[i].leden = s.teams[i].leden.filter(x => x !== id);
  s.teams[(i + 1) % s.teams.length].leden.push(id);
}

/** Wat houdt het starten nog tegen? null = klaar om te beginnen. */
export function waaromNiet(s, spelers) {
  if (spelers.length < 2) return 'Je hebt minstens twee spelers nodig.';
  if (!spelers.some(p => !p.gast)) return 'Er moet minstens één telefoon meedoen.';
  if (s.modus === 'teams' && s.teams.some(t => t.leden.length < 2)) return 'Elk team heeft minstens twee spelers nodig.';
  return null;
}

export const niveauVan = (s, id) => s.niveaus[id] ?? 'makkelijk';
export const team = s => s.teams[s.beurt];
export const uitlegger = s => { const t = team(s); return t?.leden[t.volgende % t.leden.length]; };

/** Op wiens telefoon staan de woorden? Heeft de uitlegger er geen, dan leent hij die van een teamgenoot. */
export function houder(s, spelers) {
  const wie = uitlegger(s), metTelefoon = id => spelers.some(p => p.id === id && !p.gast);
  if (metTelefoon(wie)) return wie;
  return team(s).leden.find(metTelefoon) ?? spelers.find(p => !p.gast)?.id ?? null;
}

export function begin(s) {
  s.fase = 'klaar'; s.beurt = 0; s.gespeeld = 0; s.winnaar = null; s.woorden = [];
  s.id = crypto.randomUUID();
  s.teams.forEach(t => { t.punten = 0; t.volgende = 0; });
}

/** Trekt woorden die nog niet geweest zijn; `gebruikt` = { niveau: [woorden] } en wordt bijgewerkt. */
export function trek(niveau, gebruikt, aantal = PER_BEURT, kans = Math.random) {
  const alle = WOORDEN[niveau];
  let over = alle.filter(x => !(gebruikt[niveau] ?? []).includes(x.w));
  if (over.length < aantal) { gebruikt[niveau] = []; over = [...alle]; }
  const uit = [];
  while (uit.length < aantal) uit.push(over.splice(Math.floor(kans() * over.length), 1)[0]);
  gebruikt[niveau] = [...(gebruikt[niveau] ?? []), ...uit.map(x => x.w)];
  return uit.map(x => ({ ...x, goed: false }));
}

export function startBeurt(s, gebruikt, nu = Date.now()) {
  if (s.fase !== 'klaar') return;
  s.woorden = trek(niveauVan(s, uitlegger(s)), gebruikt);
  s.fase = 'bezig';
  s.eind = nu + s.tijd * 1000;
}

export function vink(s, i, goed = !s.woorden[i]?.goed) {
  if (!['bezig', 'controle'].includes(s.fase) || !s.woorden[i]) return;
  s.woorden[i].goed = !!goed;
  if (s.fase === 'bezig' && s.woorden.every(w => w.goed)) s.fase = 'controle';
}
export function tijdOp(s) { if (s.fase === 'bezig') s.fase = 'controle'; }
export const score = s => s.woorden.filter(w => w.goed).length;

/** Punten bijschrijven en de beurt doorgeven. Iedereen krijgt evenveel beurten; bij gelijkspel gaat het door. */
export function bevestig(s) {
  if (s.fase !== 'controle') return;
  const t = team(s);
  t.punten += score(s);
  s.woorden = [];
  t.volgende = t.leden.length ? (t.volgende + 1) % t.leden.length : 0;
  s.gespeeld++;
  s.beurt = (s.beurt + 1) % s.teams.length;
  s.fase = 'klaar';
  if (s.modus === 'samen') {
    if (s.gespeeld >= LENGTES[s.lengte].beurten) s.fase = 'einde';
  } else if (s.beurt === 0) {
    const hoogste = Math.max(...s.teams.map(x => x.punten));
    const top = s.teams.filter(x => x.punten === hoogste);
    if (hoogste >= LENGTES[s.lengte].doel && top.length === 1) { s.fase = 'einde'; s.winnaar = s.teams.indexOf(top[0]); }
  }
}

/** Houdt de teams gelijk met wie er nu meedoet (iemand erbij of weg, ook tijdens het spel). */
export function syncSpelers(s, ids) {
  if (s.fase === 'opzet') {
    const nu = s.teams.flatMap(t => t.leden);
    if (nu.length !== ids.length || ids.some(id => !nu.includes(id))) {
      if (nu.length < 4 && ids.length >= 4) s.modus = 'teams';
      verdeel(s, ids);
    }
    return;
  }
  if (s.fase === 'einde') return;
  const vorige = uitlegger(s);
  for (const t of s.teams) {
    const wie = t.leden[t.volgende % (t.leden.length || 1)];
    t.leden = t.leden.filter(id => ids.includes(id));
    const plek = t.leden.indexOf(wie);
    t.volgende = plek >= 0 ? plek : t.volgende % (t.leden.length || 1);
  }
  for (const id of ids) if (!s.teams.some(t => t.leden.includes(id)))
    [...s.teams].sort((a, b) => a.leden.length - b.leden.length)[0].leden.push(id);
  // Te weinig over om verder te spelen: terug naar de opzet.
  if (ids.length < 2 || s.teams.some(t => !t.leden.length)) { s.fase = 'opzet'; verdeel(s, ids); return; }
  if (uitlegger(s) !== vorige && s.fase === 'bezig') { s.fase = 'klaar'; s.woorden = []; }
}
