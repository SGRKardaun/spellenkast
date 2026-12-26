// Weetwiel op het grote scherm: rad, vraag en stand.
import { h, avatar, geluid } from '../../js/gedeeld.js';
import * as R from './regels.js';
import { taart } from './taart.js';

const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schrijf = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function maakTv(ctx) {
  const ids = () => ctx.spelers().map(p => p.id), sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const s = ctx.staat ?? R.nieuw(ids(), lees('sk-weetwiel-niveaus', {}));
  ctx.staat = s;
  const gebruikt = lees('sk-weetwiel-gebruikt', {});
  let klok = null, balk = null, tik = null;
  const verder = () => { ctx.bewaar(); ctx.ververs(); };

  const begin = () => { if (s.fase !== 'opzet' || !ids().length) return; R.begin(s, ids()); geluid.toverij(); verder(); };
  const draai = () => { if (s.fase !== 'klaar') return; R.draai(s, R.niveauVan(s, sp(R.aanBeurt(s))), gebruikt); schrijf('sk-weetwiel-gebruikt', gebruikt); geluid.rol(); geluid.woesj(); loop(); verder(); };
  const antwoord = i => { if (s.fase !== 'vraag') return; R.antwoord(s, i); R.isGoed(s) ? geluid.toverij() : geluid.oei(); verder(); };
  const volgende = () => {
    if (s.fase !== 'antwoord') return;
    R.volgende(s);
    if (s.fase === 'einde') afronden();
    verder();
  };
  function afronden() {
    geluid.fanfare();
    ctx.klaar({ id: s.id, spelers: s.volgorde.map(id => ({ id, gewonnen: s.winnaars.includes(id), punten: s.punten[id].length })) });
  }
  const opnieuw = () => { if (s.fase !== 'einde') return; s.fase = 'opzet'; R.syncSpelers(s, ids()); verder(); };
  const zetNiveau = (id, n) => { if (!R.NIVEAUS[n]) return; s.niveaus[id] = n; schrijf('sk-weetwiel-niveaus', { ...lees('sk-weetwiel-niveaus', {}), ...s.niveaus }); verder(); };

  function loop() {
    clearInterval(klok);
    klok = setInterval(() => {
      if (!['draai', 'vraag'].includes(s.fase)) return clearInterval(klok);
      const rest = s.eind - Date.now();
      if (rest <= 0) { if (s.fase === 'draai') { R.toonVraag(s); geluid.plop(); verder(); } else antwoord(null); return; }
      if (s.fase !== 'vraag') return;
      if (balk) balk.style.width = rest / (R.TIJD * 10) + '%';
      const sec = Math.ceil(rest / 1000);
      if (sec !== tik) { tik = sec; if (sec <= 5) geluid.stap(); }
    }, 100);
  }
  loop();

  function opzet() {
    return h('div', { class: 'ww-opzet' },
      h('header', {}, h('h1', {}, '🎡 Weetwiel'), h('p', {}, 'Draai om de beurt aan het rad. Elk goed antwoord geeft een gekleurde punt.')),
      h('section', { class: 'kaart ww-spelers' }, ctx.spelers().map(p => { const n = R.niveauVan(s, p); return h('div', {}, avatar(ctx.profiel(p.id), p.kleur, 'xl'), h('strong', {}, p.naam),
        h('button', { class: 'knop zacht klein', title: 'Andere vragen', onclick: () => zetNiveau(p.id, n === 'kind' ? 'groot' : 'kind') }, `${R.NIVEAUS[n].emoji} ${R.NIVEAUS[n].naam}`)); })),
      h('div', { class: 'keuzerij' }, h('span', {}, 'Hoeveel punten heb je nodig?'), h('div', {}, Object.entries(R.LENGTES).map(([id, l]) =>
        h('button', { class: 'keuze-knop' + (s.lengte === id ? ' gekozen' : ''), onclick: () => { s.lengte = id; verder(); } }, `${l.naam}: ${l.doel}`)))),
      h('footer', {}, h('button', { class: 'knop groot', disabled: !ids().length, onclick: begin }, 'Beginnen')));
  }

  function midden() {
    const p = sp(R.aanBeurt(s));
    if (s.fase === 'klaar' || s.fase === 'draai') {
      const rad = taart(R.CATEGORIEEN.map(c => c.id), true);
      rad.classList.add('ww-rad');
      if (s.fase === 'draai') {
        const i = R.CATEGORIEEN.findIndex(c => c.id === s.vraag.cat);
        rad.style.setProperty('--eind', 1800 - i * 60 + 'deg');
        rad.style.animationDelay = -(R.DRAAITIJD - Math.max(0, s.eind - Date.now())) + 'ms';   // loopt door na verversen
        rad.classList.add('draait');
      }
      return h('div', { class: 'ww-midden' }, h('h1', {}, `${p.naam} is aan de beurt`), h('div', { class: 'ww-radvak' }, h('i', { class: 'ww-wijzer' }), rad),
        h('button', { class: 'knop groot', style: { visibility: s.fase === 'draai' ? 'hidden' : 'visible' }, onclick: draai }, 'Draai aan het rad'));
    }
    const q = s.vraag, c = R.cat(q.cat), klaar = s.fase === 'antwoord';
    balk = h('i', { style: { width: Math.max(0, s.eind - Date.now()) / (R.TIJD * 10) + '%' } });
    return h('div', { class: 'ww-midden ww-vraag', style: { '--kleur': c.kleur } },
      h('p', { class: 'ww-cat' }, `${c.emoji} ${c.naam}`), h('h1', {}, q.v),
      klaar ? h('p', { class: 'ww-uitslag' }, R.isGoed(s) ? `Goed zo, ${p.naam}! Je hebt er een punt bij.` : q.gekozen == null ? 'De tijd is op.' : 'Helaas, dat is het niet.') : h('div', { class: 'ww-tijd' }, balk),
      h('div', { class: 'ww-opties' }, q.opties.map((o, i) => h('button', { class: klaar ? (i === q.goed ? 'goed' : i === q.gekozen ? 'fout' : 'uit') : '', disabled: klaar, onclick: () => antwoord(i) }, h('b', {}, 'ABCD'[i]), o))),
      h('button', { class: 'knop groot', style: { visibility: klaar ? 'visible' : 'hidden' }, onclick: volgende }, 'Volgende'));
  }

  function einde() {
    return h('div', { class: 'zl-einde' }, h('div', { class: 'groot-emoji' }, '🏆'),
      h('h1', {}, s.winnaars.length > 1 ? 'Gedeelde winst!' : `${sp(s.winnaars[0]).naam} wint!`),
      h('div', { class: 'zl-winnaars' }, s.winnaars.map(id => h('div', {}, avatar(ctx.profiel(id), sp(id).kleur, 'xl'), h('strong', {}, sp(id).naam), taart(s.punten[id])))),
      h('div', { class: 'knoppen' }, h('button', { class: 'knop groot', onclick: opnieuw }, 'Nog een potje'), h('button', { class: 'knop groot zacht', onclick: ctx.naarKast }, 'Ander spel')));
  }

  return {
    render() {
      balk = null;
      if (s.fase === 'opzet') return opzet();
      if (s.fase === 'einde') return einde();
      return h('div', { class: 'zl-spel' }, h('main', {}, midden()), h('aside', { class: 'ww-stand' }, s.volgorde.map(id => h('div', { class: id === R.aanBeurt(s) ? 'aan' : '', style: { '--kleur': sp(id).kleur } },
        avatar(ctx.profiel(id), sp(id).kleur, s.volgorde.length > 6 ? 's' : ''), h('strong', {}, sp(id).naam), taart(s.punten[id])))));
    },
    // Het goede antwoord gaat pas mee als er geantwoord is.
    voorTelefoon: () => ({ ...s, vraag: s.vraag && { ...s.vraag, goed: s.fase === 'antwoord' ? s.vraag.goed : null }, aan: R.aanBeurt(s) ?? null }),
    bericht(soort, d, van) {
      // Heeft de speler geen telefoon, dan mag iedereen met een telefoon het antwoord intikken.
      const mag = s.fase !== 'opzet' && (R.aanBeurt(s) === van || sp(R.aanBeurt(s)).gast);
      if (soort === 'begin') begin();
      else if (soort === 'niveau') zetNiveau(van, d.niveau);
      else if (soort === 'opnieuw') opnieuw();
      else if (d.nr !== s.nr || !mag) return;
      else if (soort === 'draai') draai();
      else if (soort === 'antwoord' && s.vraag?.opties[d.i] != null) antwoord(d.i);
      else if (soort === 'volgende') volgende();
    },
    spelersGewijzigd() { const was = s.fase; R.syncSpelers(s, ids()); if (was !== 'einde' && s.fase === 'einde') afronden(); ctx.bewaar(); },
    stop() { clearInterval(klok); },
  };
}
