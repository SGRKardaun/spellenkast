// Imposter op het grote scherm. Het geheime woord staat hier nooit in beeld voordat er gestemd is.
import { h, avatar, geluid } from '../../js/gedeeld.js';
import * as R from './regels.js';
const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function maakTv(ctx) {
  const ids = () => ctx.spelers().map(p => p.id), sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const s = ctx.staat ?? R.nieuw(), gebruikt = lees('sk-imposter-gebruikt', {});
  ctx.staat = s;
  const verder = () => { try { localStorage.setItem('sk-imposter-gebruikt', JSON.stringify(gebruikt)); } catch {} ctx.bewaar(); ctx.ververs(); };
  const kop = (id, maat, ...extra) => h('div', { class: 'im-kop' }, avatar(ctx.profiel(id), sp(id).kleur, maat), h('strong', {}, sp(id).naam), extra);
  const namen = l => l.map(id => sp(id).naam).join(' en ');

  const begin = () => { if (s.fase !== 'opzet' || ids().length < R.MIN) return; R.begin(s, ids(), gebruikt); geluid.toverij(); verder(); };
  const hint = () => { if (s.fase !== 'hints') return; R.hintGegeven(s); s.fase === 'stemmen' ? geluid.tiktak() : geluid.plop(); verder(); };
  const volgende = () => {
    if (s.fase !== 'uitslag') return;
    R.volgende(s, ids(), gebruikt);
    if (s.fase === 'einde') {
      geluid.fanfare();
      ctx.klaar({ id: s.id, spelers: ids().filter(id => id in s.punten).map(id => ({ id, gewonnen: s.winnaars.includes(id), punten: s.punten[id] })) });
    } else geluid.toverij();
    verder();
  };
  const opnieuw = () => { if (s.fase !== 'einde') return; s.fase = 'opzet'; verder(); };
  const rij = (label, opties, gekozen, kies) => h('div', { class: 'keuzerij' }, h('span', {}, label), h('div', {}, opties.map(([id, t]) =>
    h('button', { class: 'keuze-knop' + (id === gekozen ? ' gekozen' : ''), onclick: () => { kies(id); verder(); } }, t))));

  function opzet() {
    const n = ids().length;
    return h('div', { class: 'ww-opzet' }, h('header', {}, h('h1', {}, '🕵️ Imposter'), h('p', {}, 'Iedereen krijgt een geheim woord te zien, behalve de imposter. Omschrijf het om de beurt met één woord en ontmasker de imposter.')),
      h('section', { class: 'kaart ww-spelers' }, ids().map(id => kop(id, 'xl'))),
      h('div', { class: 'im-instel' }, rij('Woorden', Object.entries(R.NIVEAUS).map(([id, x]) => [id, `${x.emoji} ${x.naam}`]), s.niveau, v => (s.niveau = v)),
        rij('Hintrondes', [1, 2, 3].map(x => [x, x]), s.rondes, v => (s.rondes = v)), rij('Aantal woorden', [3, 5, 8].map(x => [x, x]), s.woorden, v => (s.woorden = v)),
        n >= 6 && rij('Imposters', [1, 2].map(x => [x, x]), R.aantalImposters(s, n), v => (s.aantal = v))),
      h('footer', {}, n < R.MIN && h('p', {}, 'Je hebt minstens drie spelers nodig.'), h('button', { class: 'knop groot', disabled: n < R.MIN, onclick: begin }, 'Beginnen')));
  }
  function midden() {
    const twee = s.imposters.length > 1, status = klaar => h('div', { class: 'im-rij' }, s.deelnemers.map(id => { const k = kop(id, 'xl', h('span', {}, klaar(id) ? '✓' : '…')); if (!klaar(id)) k.classList.add('wacht'); return k; }));
    if (s.fase === 'kijken') return [h('h1', {}, 'Bekijk stiekem je kaart'), h('p', { class: 'zl-sub' }, `Op je telefoon. ${twee ? 'Twee spelers zijn' : 'Eén speler is'} de imposter.`), status(id => s.gezien.includes(id)),
      s.deelnemers.some(id => sp(id).gast) && h('p', { class: 'zl-tip' }, 'Geen telefoon? Leen er een van iemand die al gekeken heeft.')];
    if (s.fase === 'hints') return [h('p', { class: 'zl-sub' }, `Hintronde ${s.ronde} van ${s.rondes}`), avatar(ctx.profiel(R.aan(s)), sp(R.aan(s)).kleur, 'xxl'), h('h1', {}, `${sp(R.aan(s)).naam}, zeg één woord`),
      h('p', { class: 'zl-tip' }, 'Niet te makkelijk, want de imposter luistert mee.'), h('button', { class: 'knop groot', onclick: hint }, 'Gezegd, volgende')];
    if (s.fase === 'stemmen') return [h('h1', {}, twee ? 'Wie zijn de imposters?' : 'Wie is de imposter?'), h('p', { class: 'zl-sub' }, 'Overleg samen en stem op je telefoon.'), status(id => !!s.stemmen[id])];
    const u = s.uitslag;
    return [h('h1', {}, u.groep ? 'Ontmaskerd!' : 'De imposter ontsnapt!'), h('div', { class: 'im-rij' }, s.imposters.map(id => kop(id, 'xxl'))),
      h('p', { class: 'zl-sub' }, `${namen(s.imposters)} ${twee ? 'waren de imposters' : 'was de imposter'}. Het woord was `, h('b', { class: 'im-woord' }, `${s.woord.e ? s.woord.e + ' ' : ''}${s.woord.w}`)),
      h('p', { class: 'zl-tip' }, u.groep ? 'Alle anderen krijgen een punt.' : `Een punt voor ${namen(s.imposters.filter(id => !u.gepakt.includes(id)))}.`),
      h('div', { class: 'im-stemmen' }, [...s.deelnemers].sort((a, b) => u.tel[b] - u.tel[a]).filter(id => u.tel[id]).map(id => h('span', {}, avatar(ctx.profiel(id), sp(id).kleur, 's'), `${sp(id).naam}: ${u.tel[id]} ${u.tel[id] === 1 ? 'stem' : 'stemmen'}`))),
      h('button', { class: 'knop groot', onclick: volgende }, s.nr >= s.woorden ? 'Naar de einduitslag' : 'Volgend woord')];
  }
  const einde = () => h('div', { class: 'zl-einde' }, h('div', { class: 'groot-emoji' }, '🏆'), h('h1', {}, s.winnaars.length > 1 ? 'Gedeelde winst!' : `${namen(s.winnaars)} wint!`),
    h('div', { class: 'zl-winnaars' }, s.winnaars.map(id => kop(id, 'xl', h('span', {}, `${s.punten[id]} ${s.punten[id] === 1 ? 'punt' : 'punten'}`)))),
    h('div', { class: 'knoppen' }, h('button', { class: 'knop groot', onclick: opnieuw }, 'Nog een potje'), h('button', { class: 'knop groot zacht', onclick: ctx.naarKast }, 'Ander spel')));

  return {
    render() {
      if (s.fase === 'opzet') return opzet();
      if (s.fase === 'einde') return einde();
      return h('div', { class: 'zl-spel' }, h('main', {}, h('div', { class: 'zl-midden' }, midden())), h('aside', { class: 'im-stand' }, h('p', { class: 'klein' }, `Woord ${s.nr} van ${s.woorden}`),
        ids().filter(id => id in s.punten).sort((a, b) => s.punten[b] - s.punten[a]).map(id => h('div', {}, avatar(ctx.profiel(id), sp(id).kleur, 's'), h('span', {}, sp(id).naam), h('strong', {}, String(s.punten[id]))))));
    },
    voorTelefoon: () => ({ ...s, aan: s.fase === 'hints' ? R.aan(s) : null }),
    bericht(soort, d, van) {
      if (soort === 'begin') return begin();
      if (soort === 'opnieuw') return opnieuw();
      if (d.nr !== s.nr) return;
      const voor = d.voor ?? van;
      if (voor !== van && !sp(voor).gast) return;   // alleen spelers zonder telefoon lenen er een
      if (soort === 'gezien') { R.gezien(s, voor); geluid.plop(); verder(); }
      else if (soort === 'hint' && d.ronde === s.ronde && d.beurt === s.beurt && R.aan(s) === voor) hint();
      else if (soort === 'stem') { R.stem(s, voor, d.op); if (s.fase === 'uitslag') s.uitslag.groep ? geluid.fanfare() : geluid.oei(); else geluid.plop(); verder(); }
      else if (soort === 'volgende') volgende();
    },
    spelersGewijzigd() { R.syncSpelers(s, ids(), gebruikt); ctx.bewaar(); },
    stop() {},
  };
}
