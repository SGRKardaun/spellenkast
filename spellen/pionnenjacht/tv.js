// Pionnenjacht op het grote scherm. Het bord blijft staan tussen verversingen, zodat pionnen vloeiend lopen.
import { h, avatar, dobbelsteen, geluid } from '../../js/gedeeld.js';
import * as R from './regels.js';

export function maakTv(ctx) {
  const ids = () => ctx.spelers().map(p => p.id), sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const s = ctx.staat ?? R.nieuw();
  ctx.staat = s;
  let wekker = null, stappen = [], scherm = null, zij = null, pionnen = {}, potje = null;
  const verder = () => { plan(); ctx.bewaar(); ctx.ververs(); };

  function plan() {
    clearTimeout(wekker);
    if (!['rolt', 'loopt', 'niets'].includes(s.fase)) return;
    wekker = setTimeout(() => {
      if (s.fase === 'rolt') { R.uitgerold(s); if (s.fase === 'loopt') loop(); if (s.fase === 'niets' && s.worp !== 6) geluid.plop(); }
      else { R.verder(s); if (s.fase === 'einde') afronden(); }
      verder();
    }, Math.max(0, s.eind - Date.now()));
  }
  function afronden() {
    geluid.fanfare();
    ctx.klaar({ id: s.id, spelers: s.spelers.map(p => ({ id: p.id, gewonnen: p.id === s.winnaar, punten: p.pos.filter(q => q >= 40).length, geslagen: p.geslagen })) });
  }
  const begin = () => { if (s.fase !== 'opzet' || ids().length < 2) return; R.begin(s, ids()); geluid.toverij(); verder(); };
  const gooi = () => { if (s.fase !== 'klaar') return; R.gooi(s); geluid.rol(); verder(); };
  const kies = i => { if (R.zet(s, i)) { loop(); verder(); } };
  const opnieuw = () => { if (s.fase !== 'einde') return; s.fase = 'opzet'; s.spelers = []; verder(); };

  // ---------- pionnen neerzetten en laten lopen
  const zetNeer = (p, i, pos) => {
    const el = pionnen[p.id]?.[i];
    if (!el) return;
    const [x, y] = R.plaats(p.plek, i, pos);
    el.style.left = (x + .5) / 11 * 100 + '%'; el.style.top = (y + .5) / 11 * 100 + '%';
  };
  function loop() {
    stappen.forEach(clearTimeout); stappen = [];
    const z = s.zet, p = R.aan(s), a = z.slaat && s.spelers.find(x => x.id === z.slaat);
    const pad = z.van < 0 ? [0] : Array.from({ length: z.naar - z.van }, (_, k) => z.van + k + 1);
    pad.forEach((pos, k) => stappen.push(setTimeout(() => { zetNeer(p, z.pion, pos); geluid.stap(); }, k * R.STAP)));
    stappen.push(setTimeout(() => {
      if (a) { zetNeer(a, z.slagPion, -1); geluid.poef(); } else if (z.naar >= 40) geluid.toverij();
      stappen = [];
    }, pad.length * R.STAP + 150));
  }

  function bouw() {
    potje = s.id + s.spelers.map(p => p.id).join();
    pionnen = {};
    const vakje = ([x, y], klas, kleur) => h('i', { class: klas, style: { left: (x + .5) / 11 * 100 + '%', top: (y + .5) / 11 * 100 + '%', '--kleur': kleur } });
    const bord = h('div', { class: 'pj-bord' });
    R.KLEUREN.forEach((k, plek) => { const [a, , , d] = R.thuis(plek); bord.append(vakje([(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], 'pj-thuis', k)); });
    R.BAAN.forEach((v, i) => bord.append(vakje(v, 'pj-vak' + (i % 10 ? '' : ' start'), i % 10 ? '#fff8ef' : R.KLEUREN[i / 10])));
    R.KLEUREN.forEach((k, plek) => { R.hok(plek).forEach(v => bord.append(vakje(v, 'pj-vak hok', k))); R.thuis(plek).forEach(v => bord.append(vakje(v, 'pj-vak plek', k))); });
    for (const p of s.spelers) pionnen[p.id] = p.pos.map((pos, i) => {
      const el = h('button', { class: 'pj-pion', style: { '--kleur': R.KLEUREN[p.plek] }, title: `${sp(p.id).naam}, pion ${i + 1}`, onclick: () => { if (R.aan(s) === p) kies(i); } },
        avatar(ctx.profiel(p.id), R.KLEUREN[p.plek]), h('b', {}, String(i + 1)));
      bord.append(el);
      return el;
    });
    s.spelers.forEach(p => p.pos.forEach((pos, i) => zetNeer(p, i, pos)));
    scherm = h('div', { class: 'pj-spel' }, h('main', {}, bord), zij = h('aside', {}));
  }

  const TEKST = {
    klaar: p => s.worp === 6 ? 'Zes! Nog een keer gooien.' : s.pogingen ? `Poging ${s.pogingen + 1} van 3: gooi een zes.` : p.pos.every(q => q < 0) ? 'Gooi een zes om naar buiten te mogen.' : 'Gooi de dobbelsteen.',
    rolt: () => 'Daar gaat hij…', kies: () => 'Kies een pion, hier of op je telefoon.', niets: () => 'Helaas, geen zet mogelijk.',
    loopt: () => s.zet.slaat ? `${sp(s.zet.slaat).naam} wordt teruggestuurd!` : s.zet.naar >= 40 ? 'Veilig binnen!' : s.zet.van < 0 ? 'Naar buiten!' : 'Lopen maar!',
  };
  function werkBij() {
    if (!scherm || potje !== s.id + s.spelers.map(p => p.id).join()) bouw();
    const p = R.aan(s), kan = s.fase === 'kies' ? R.zetten(s).map(z => z.pion) : [];
    s.spelers.forEach(q => q.pos.forEach((pos, i) => {
      const el = pionnen[q.id][i];
      el.classList.toggle('kan', q === p && kan.includes(i));
      if (s.fase !== 'loopt') zetNeer(q, i, pos);
    }));
    const steen = dobbelsteen(s.worp ?? 6);
    if (s.worp == null) steen.classList.add('wacht');
    if (s.fase === 'rolt') { steen.classList.add('rolt'); const v = Math.max(0, s.eind - Date.now() - 150); setTimeout(() => steen.classList.remove('rolt'), v); }
    zij.replaceChildren(
      h('div', { class: 'pj-beurt', style: { '--kleur': R.KLEUREN[p.plek] } }, avatar(ctx.profiel(p.id), R.KLEUREN[p.plek], 'xl'), h('h1', {}, sp(p.id).naam), steen,
        h('p', {}, TEKST[s.fase](p)), h('button', { class: 'knop groot', style: { visibility: s.fase === 'klaar' ? 'visible' : 'hidden' }, onclick: gooi }, 'Gooien')),
      h('div', { class: 'pj-stand' }, s.spelers.map(q => h('div', { class: q === p ? 'aan' : '', style: { '--kleur': R.KLEUREN[q.plek] } }, avatar(ctx.profiel(q.id), R.KLEUREN[q.plek], 's'), h('span', {}, sp(q.id).naam), h('strong', {}, `${q.pos.filter(x => x >= 40).length}/${s.pionnen}`)))));
    return scherm;
  }

  function opzet() {
    const wie = ctx.spelers(), teVeel = wie.length > R.MAX;
    return h('div', { class: 'ww-opzet' }, h('header', {}, h('h1', {}, '🎲 Pionnenjacht'), h('p', {}, 'Gooi zes om naar buiten te gaan. Kom je op het vak van een ander, dan moet die terug naar huis.')),
      h('section', { class: 'kaart ww-spelers' }, wie.map(p => h('div', {}, avatar(ctx.profiel(p.id), p.kleur, 'xl'), h('strong', {}, p.naam)))),
      h('div', { class: 'keuzerij' }, h('span', {}, 'Hoe lang spelen we?'), h('div', {}, Object.entries(R.PIONNEN).map(([n, t]) => h('button', { class: 'keuze-knop' + (s.pionnen === +n ? ' gekozen' : ''), onclick: () => { s.pionnen = +n; verder(); } }, t)))),
      h('footer', {}, (teVeel || wie.length < 2) && h('p', {}, teVeel ? 'Er is plek voor vier. De eerste vier spelen mee.' : 'Je hebt minstens twee spelers nodig.'), h('button', { class: 'knop groot', disabled: wie.length < 2, onclick: begin }, 'Beginnen')));
  }
  function einde() {
    const p = s.spelers.find(x => x.id === s.winnaar), jager = [...s.spelers].sort((a, b) => b.geslagen - a.geslagen)[0];
    return h('div', { class: 'zl-einde' }, h('div', { class: 'groot-emoji' }, '🏆'), h('h1', {}, `${sp(s.winnaar).naam} wint!`), avatar(ctx.profiel(s.winnaar), R.KLEUREN[p.plek], 'xxl'),
      jager.geslagen > 0 && h('p', { class: 'zl-sub' }, `Grootste jager: ${sp(jager.id).naam}, ${jager.geslagen} keer raak`),
      h('div', { class: 'knoppen' }, h('button', { class: 'knop groot', onclick: opnieuw }, 'Nog een potje'), h('button', { class: 'knop groot zacht', onclick: ctx.naarKast }, 'Ander spel')));
  }

  plan();
  return {
    render: () => s.fase === 'opzet' ? opzet() : s.fase === 'einde' ? einde() : werkBij(),
    voorTelefoon: () => ({ ...s, zetten: s.fase === 'kies' ? R.zetten(s) : [], aan: R.aan(s)?.id ?? null }),
    bericht(soort, d, van) {
      if (soort === 'begin') return begin();
      if (soort === 'opnieuw') return opnieuw();
      const p = R.aan(s);
      if (!p || d.nr !== s.nr || (p.id !== van && !sp(p.id).gast)) return;
      if (soort === 'gooi') gooi(); else if (soort === 'zet') kies(d.pion);
    },
    spelersGewijzigd() { R.syncSpelers(s, ids()); plan(); ctx.bewaar(); },
    stop() { clearTimeout(wekker); stappen.forEach(clearTimeout); },
  };
}
