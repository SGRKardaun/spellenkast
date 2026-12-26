import { h, avatar } from '../../js/gedeeld.js';
import * as R from './regels.js';
import { taart } from './taart.js';

export function maakTelefoon(ctx) {
  let s = null;
  const sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const stuur = (soort, d = {}) => ctx.stuur(soort, { nr: s.nr, ...d });
  const groot = (...x) => h('div', { class: 'zt-groot' }, x.flat());

  function inhoud() {
    const ik = ctx.ik();
    if (s.fase === 'opzet') return [h('h1', { class: 'titel' }, '🎡 Weetwiel'),
      h('section', { class: 'kaart' }, h('h2', {}, 'Welke vragen wil jij?'), h('div', { class: 'zt-niveaus' }, Object.entries(R.NIVEAUS).map(([id, n]) =>
        h('button', { class: 'keuze-knop' + (R.niveauVan(s, sp(ik)) === id ? ' gekozen' : ''), onclick: () => stuur('niveau', { niveau: id }) }, h('strong', {}, `${n.emoji} ${n.naam}`))))),
      h('button', { class: 'knop groot', onclick: () => stuur('begin') }, 'Beginnen')];
    if (s.fase === 'einde') return groot(h('div', { class: 'groot-emoji' }, s.winnaars.includes(ik) ? '🏆' : '👏'),
      h('h1', {}, s.winnaars.includes(ik) ? 'Jij wint!' : `${s.winnaars.map(id => sp(id).naam).join(' en ')} wint`), taart(s.punten[ik] ?? []),
      h('button', { class: 'knop groot', onclick: () => stuur('opnieuw') }, 'Nog een potje'), h('button', { class: 'knop zacht', onclick: ctx.naarKast }, 'Ander spel'));
    const p = sp(s.aan), mijn = s.aan === ik, mag = mijn || p.gast, wie = mijn ? 'Jij bent aan de beurt' : `${p.naam} is aan de beurt`;
    if (!mag) return groot(avatar(ctx.profiel(p.id), p.kleur, 'xxl'), h('h1', {}, wie), h('p', {}, 'Niet voorzeggen!'), h('p', { class: 'klein' }, 'Jouw punten'), taart(s.punten[ik] ?? []));
    if (s.fase === 'klaar') return groot(avatar(ctx.profiel(p.id), p.kleur, 'xxl'), h('h1', {}, wie), !mijn && h('p', {}, `Tik hier samen met ${p.naam}.`),
      h('button', { class: 'knop groot zt-start', onclick: () => stuur('draai') }, 'Draai'), mijn && taart(s.punten[ik]));
    if (s.fase === 'draai') return groot(h('div', { class: 'groot-emoji' }, '🎡'), h('h1', {}, 'Het rad draait…'));
    const q = s.vraag, c = R.cat(q.cat), klaar = s.fase === 'antwoord';
    return [h('p', { class: 'ww-tcat', style: { color: c.kleur } }, `${c.emoji} ${c.naam}`), h('h1', { class: 'titel' }, q.v),
      h('div', { class: 'zt-woorden' }, q.opties.map((o, i) => h('button', { class: 'zt-woord ww-optie' + (klaar ? (i === q.goed ? ' goed' : i === q.gekozen ? ' fout' : '') : ''), disabled: klaar,
        onclick: () => { navigator.vibrate?.(30); stuur('antwoord', { i }); } }, o))),
      klaar && h('button', { class: 'knop groot', onclick: () => stuur('volgende') }, R.isGoed(s) ? 'Goed! Volgende' : 'Helaas. Volgende')];
  }
  return {
    staat(n) { if (n.fase === 'klaar' && n.aan === ctx.ik() && (s?.nr !== n.nr || s.fase !== 'klaar')) navigator.vibrate?.([80, 60, 80]); s = n; },
    render: () => h('div', { class: 'pagina' }, inhoud()),
    stop() {},
  };
}
