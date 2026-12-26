import { h, avatar } from '../../js/gedeeld.js';

export function maakTelefoon(ctx) {
  let s = null, voor = null, open = false, keuze = [], sleutel = '';   // voor = speler zonder telefoon die deze telefoon leent
  const sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const stuur = (soort, d = {}) => ctx.stuur(soort, { nr: s.nr, ...d });
  const groot = (...x) => h('div', { class: 'zt-groot' }, x.flat());
  const zet = f => () => { f(); ctx.ververs(); };
  const leen = klaar => s.deelnemers.filter(id => sp(id).gast && !klaar(id)).map(id => h('button', { class: 'knop zacht', onclick: zet(() => { voor = id; open = false; keuze = []; }) }, `Geef door aan ${sp(id).naam}`));

  function kijken() {
    const ik = ctx.ik(), klaar = id => s.gezien.includes(id), wie = voor ?? ik;
    if (!voor && (klaar(ik) || !s.deelnemers.includes(ik))) return groot(h('div', { class: 'groot-emoji' }, '🤫'), h('h1', {}, s.deelnemers.includes(ik) ? 'Niets verklappen!' : 'Je doet mee vanaf het volgende woord'), leen(klaar));
    if (!open) return groot(avatar(ctx.profiel(wie), sp(wie).kleur, 'xxl'), h('h1', {}, voor ? `Alleen ${sp(voor).naam} mag kijken` : 'Zorg dat niemand meekijkt'), h('button', { class: 'knop groot', onclick: zet(() => (open = true)) }, 'Bekijk de kaart'));
    const imp = s.imposters.includes(wie);
    return groot(h('div', { class: 'it-kaart' }, imp ? [h('span', {}, '🕵️'), h('strong', {}, 'Jij bent de imposter'), h('p', {}, 'Luister goed en doe alsof je het woord kent.')]
      : [s.woord.e && h('span', {}, s.woord.e), h('strong', {}, s.woord.w), h('p', {}, 'Dit is het geheime woord.')]),
      h('button', { class: 'knop groot', onclick: zet(() => { stuur('gezien', { voor: wie }); s.gezien = [...s.gezien, wie]; open = false; voor = null; }) }, 'Verberg de kaart'));
  }
  function stemmen() {
    const ik = ctx.ik(), klaar = id => !!s.stemmen[id], k = s.imposters.length, wie = voor ?? ik;
    if (!voor && (klaar(ik) || !s.deelnemers.includes(ik))) return groot(h('div', { class: 'groot-emoji' }, '🗳️'), h('h1', {}, 'Wachten op de rest'), leen(klaar));
    return [h('h1', { class: 'titel' }, voor ? `${sp(voor).naam}, wie is het?` : k > 1 ? 'Kies twee imposters' : 'Wie is de imposter?'),
      h('div', { class: 'profiel-raster' }, s.deelnemers.filter(id => id !== wie).map(id => h('button', { class: 'profiel-knop it-stem' + (keuze.includes(id) ? ' gekozen' : ''), 'aria-pressed': String(keuze.includes(id)),
        onclick: zet(() => { keuze = keuze.includes(id) ? keuze.filter(x => x !== id) : [...keuze, id].slice(-k); }) }, avatar(ctx.profiel(id), sp(id).kleur, 'l'), h('span', {}, sp(id).naam)))),
      h('button', { class: 'knop groot', disabled: keuze.length !== k, onclick: zet(() => { stuur('stem', { voor: wie, op: keuze }); s.stemmen = { ...s.stemmen, [wie]: keuze }; keuze = []; voor = null; }) }, 'Stem')];
  }
  function inhoud() {
    const ik = ctx.ik();
    if (s.fase === 'opzet') return groot(h('div', { class: 'groot-emoji' }, '🕵️'), h('h1', {}, 'Imposter'), h('p', {}, 'Kies de instellingen op het grote scherm.'), h('button', { class: 'knop groot', disabled: ctx.spelers().length < 3, onclick: () => stuur('begin') }, 'Beginnen'));
    if (s.fase === 'kijken') return kijken();
    if (s.fase === 'stemmen') return stemmen();
    if (s.fase === 'hints') {
      const mijn = s.aan === ik, mag = mijn || sp(s.aan).gast, bekijk = s.deelnemers.includes(ik) && h('button', { class: 'knop zacht', onclick: zet(() => (open = !open)) },
        open ? (s.imposters.includes(ik) ? 'Jij bent de imposter. Verberg' : `${s.woord.e ?? ''} ${s.woord.w}. Verberg`) : 'Mijn kaart nog eens bekijken');
      return groot(avatar(ctx.profiel(s.aan), sp(s.aan).kleur, 'xxl'), h('h1', {}, mijn ? 'Zeg één woord hardop' : `${sp(s.aan).naam} geeft een hint`),
        mag && h('button', { class: 'knop groot', onclick: () => stuur('hint', { voor: s.aan, ronde: s.ronde, beurt: s.beurt }) }, 'Gezegd, volgende'), bekijk);
    }
    if (s.fase === 'uitslag') {
      const imp = s.imposters.includes(ik), punt = s.uitslag.groep ? !imp && s.deelnemers.includes(ik) : imp && !s.uitslag.gepakt.includes(ik);
      return groot(h('div', { class: 'groot-emoji' }, punt ? '🎉' : '😅'), h('h1', {}, punt ? 'Jij krijgt een punt!' : 'Deze keer geen punt'), h('p', {}, `Je hebt er nu ${s.punten[ik] ?? 0}.`), h('button', { class: 'knop groot', onclick: () => stuur('volgende') }, s.nr >= s.woorden ? 'Naar de einduitslag' : 'Volgend woord'));
    }
    const win = s.winnaars.includes(ik);
    return groot(h('div', { class: 'groot-emoji' }, win ? '🏆' : '👏'), h('h1', {}, win ? 'Jij wint!' : `${s.winnaars.map(id => sp(id).naam).join(' en ')} wint`), h('button', { class: 'knop groot', onclick: () => stuur('opnieuw') }, 'Nog een potje'), h('button', { class: 'knop zacht', onclick: ctx.naarKast }, 'Ander spel'));
  }
  return {
    staat(n) {
      const nu = [n.id, n.nr, n.fase].join();
      if (nu !== sleutel) { sleutel = nu; voor = null; open = false; keuze = []; }
      if (n.aan === ctx.ik() && s?.aan !== n.aan) navigator.vibrate?.([80, 60, 80]);
      s = n;
    },
    render: () => h('div', { class: 'pagina' }, inhoud()),
    stop() {},
  };
}
