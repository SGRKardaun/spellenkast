import { h, avatar, dobbelsteen } from '../../js/gedeeld.js';
import { maakSchud } from '../../js/schud.js';
import { KLEUREN } from './regels.js';

export function maakTelefoon(ctx) {
  let s = null, gegooid = -1;
  const sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const mag = () => s && s.aan && (s.aan === ctx.ik() || sp(s.aan).gast);
  const gooi = () => { if (!mag() || s.fase !== 'klaar' || gegooid === s.nr) return; gegooid = s.nr; navigator.vibrate?.(120); ctx.stuur('gooi', { nr: s.nr }); setTimeout(() => (gegooid = -1), 2500); };
  // Schudden alleen op je eigen beurt; voor iemand zonder telefoon gebruik je de knop.
  const schud = maakSchud(() => { if (s?.aan === ctx.ik()) gooi(); });
  const groot = (...x) => h('div', { class: 'zt-groot' }, x.flat());

  function inhoud() {
    const ik = ctx.ik();
    if (s.fase === 'opzet') return groot(h('div', { class: 'groot-emoji' }, '🎲'), h('h1', {}, 'Pionnenjacht'), h('p', {}, 'Kies op het grote scherm hoeveel pionnen iedereen krijgt.'),
      h('button', { class: 'knop groot', disabled: ctx.spelers().length < 2, onclick: () => { schud.bijTik(); ctx.stuur('begin'); } }, 'Beginnen'));
    if (s.fase === 'einde') return groot(h('div', { class: 'groot-emoji' }, s.winnaar === ik ? '🏆' : '👏'), h('h1', {}, s.winnaar === ik ? 'Jij wint!' : `${sp(s.winnaar).naam} wint`),
      h('button', { class: 'knop groot', onclick: () => ctx.stuur('opnieuw') }, 'Nog een potje'), h('button', { class: 'knop zacht', onclick: ctx.naarKast }, 'Ander spel'));
    const p = s.spelers.find(x => x.id === s.aan), kleur = KLEUREN[p.plek], mijn = s.aan === ik, kop = mijn ? 'Jij bent aan de beurt' : `${sp(p.id).naam} is aan de beurt`;
    if (!mag()) return groot(avatar(ctx.profiel(p.id), kleur, 'xxl'), h('h1', {}, kop), h('p', {}, s.spelers.some(x => x.id === ik) ? 'Hopelijk gooit die niet te goed.' : 'Jij kijkt dit potje mee.'));
    if (s.fase === 'klaar') return groot(avatar(ctx.profiel(p.id), kleur, 'xl'), h('h1', {}, s.worp === 6 ? 'Zes! Nog een keer' : kop),
      h('button', { class: 'knop groot zt-start', onclick: () => { schud.bijTik(); gooi(); } }, 'Gooi'), mijn && h('p', { class: 'klein' }, 'Schudden met je telefoon mag ook.'));
    if (s.fase === 'kies') return [h('div', { class: 'pj-tworp' }, dobbelsteen(s.worp), h('h1', { class: 'titel' }, 'Welke pion?')),
      h('div', { class: 'zt-woorden' }, s.zetten.map(z => h('button', { class: 'zt-woord', onclick: () => { navigator.vibrate?.(30); ctx.stuur('zet', { nr: s.nr, pion: z.pion }); } },
        h('span', { class: 'pj-nr', style: { '--kleur': kleur } }, String(z.pion + 1)),
        h('span', {}, z.slaat ? `Stuur ${sp(z.slaat).naam} terug!` : z.van < 0 ? 'Naar buiten' : z.naar >= 40 && z.van < 40 ? 'Het eindhok in' : z.naar >= 40 ? 'Doorschuiven in het hok' : `Loop door, nog ${40 - z.naar} tot het hok`))))];
    return groot(s.fase === 'rolt' ? h('div', { class: 'groot-emoji' }, '🎲') : dobbelsteen(s.worp), h('h1', {}, s.fase === 'rolt' ? 'Rollen…' : s.fase === 'niets' ? 'Geen zet mogelijk' : 'Kijk op het grote scherm'));
  }
  return {
    staat(n) {
      if (n.aan === ctx.ik() && n.fase === 'klaar' && (s?.aan !== n.aan || s.fase !== 'klaar')) navigator.vibrate?.([80, 60, 80]);
      if (n.zet?.slaat === ctx.ik() && n.fase === 'loopt' && s?.fase !== 'loopt') navigator.vibrate?.([300, 100, 300]);
      s = n;
    },
    render: () => h('div', { class: 'pagina' }, inhoud()),
    stop() { schud.stop(); },
  };
}
