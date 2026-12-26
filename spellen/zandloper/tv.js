// Zandloper op het grote scherm: spelleider, tijd en stand. De woorden verschijnen hier pas na de beurt.
import { h, avatar, geluid } from '../../js/gedeeld.js';
import * as R from './regels.js';

const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schrijf = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function maakTv(ctx) {
  const ids = () => ctx.spelers().map(p => p.id);
  let s = ctx.staat ?? R.nieuw(ids(), lees('sk-zandloper-niveaus', {}));
  ctx.staat = s;
  const gebruikt = lees('sk-zandloper-gebruikt', {});
  const naam = id => ctx.spelers().find(p => p.id === id)?.naam ?? '?';
  let klok = null, laatsteTik = null, refs = {};

  const verder = () => { ctx.bewaar(); ctx.ververs(); };
  const start = () => {
    if (R.waaromNiet(s, ctx.spelers())) return;
    R.begin(s); geluid.toverij(); verder();
  };
  const startBeurt = () => {
    if (s.fase !== 'klaar') return;
    R.startBeurt(s, gebruikt); schrijf('sk-zandloper-gebruikt', gebruikt);
    laatsteTik = null; geluid.woesj(); loop(); verder();
  };
  const bevestig = () => {
    if (s.fase !== 'controle') return;
    R.bevestig(s);
    if (s.fase === 'einde') { afronden(); geluid.fanfare(); } else geluid.plop();
    verder();
  };
  function afronden() {
    const samen = s.modus === 'samen';
    if (samen) {
      const key = `sk-zandloper-record-${s.lengte}-${s.tijd}`, oud = lees(key, 0);
      s.record = { oud, nieuw: s.teams[0].punten > oud };
      if (s.record.nieuw) schrijf(key, s.teams[0].punten);
    }
    ctx.klaar({ id: s.id, samen, spelers: s.teams.flatMap((t, i) => t.leden.map(id => ({ id, gewonnen: !samen && i === s.winnaar, punten: t.punten }))) });
  }

  function loop() {
    clearInterval(klok);
    if (s.fase !== 'bezig') return;
    klok = setInterval(() => {
      if (s.fase !== 'bezig') return clearInterval(klok);
      const rest = Math.max(0, s.eind - Date.now()), sec = Math.ceil(rest / 1000);
      if (rest === 0) { R.tijdOp(s); clearInterval(klok); geluid.oei(); return verder(); }
      if (sec !== laatsteTik) { laatsteTik = sec; if (sec <= 5) geluid.stap(); }
      tekenKlok(rest);
    }, 100);
  }
  function tekenKlok(rest) {
    if (!refs.tijd) return;
    const deel = rest / (s.tijd * 1000);
    refs.tijd.textContent = Math.ceil(rest / 1000);
    refs.tijd.classList.toggle('haast', rest <= 5000);
    refs.boven.setAttribute('y', 20 + 78 * (1 - deel)); refs.boven.setAttribute('height', 78 * deel);
    refs.onder.setAttribute('y', 180 - 78 * (1 - deel)); refs.onder.setAttribute('height', 78 * (1 - deel));
    refs.straal.style.opacity = rest > 0 ? 1 : 0;
  }
  function zandloper() {
    const d = h('div', { class: 'zl-glas' });
    d.innerHTML = `<svg viewBox="0 0 140 200" aria-hidden="true"><defs>
      <clipPath id="zl-b"><path d="M24 20H116C116 62 78 78 74 100H66C62 78 24 62 24 20Z"/></clipPath>
      <clipPath id="zl-o"><path d="M66 100H74C78 122 116 138 116 180H24C24 138 62 122 66 100Z"/></clipPath></defs>
      <path d="M24 20H116C116 62 78 78 74 100C78 122 116 138 116 180H24C24 138 62 122 66 100C62 78 24 62 24 20Z" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
      <rect class="b" clip-path="url(#zl-b)" x="20" width="100" y="20" height="78" fill="#ffd166"/>
      <rect class="o" clip-path="url(#zl-o)" x="20" width="100" y="180" height="0" fill="#ffd166"/>
      <line class="s" x1="70" x2="70" y1="96" y2="180" stroke="#ffd166" stroke-width="3" stroke-dasharray="5 3"/>
      <rect x="12" y="8" width="116" height="12" rx="6" fill="#c98a3c"/><rect x="12" y="180" width="116" height="12" rx="6" fill="#c98a3c"/></svg>`;
    refs.boven = d.querySelector('.b'); refs.onder = d.querySelector('.o'); refs.straal = d.querySelector('.s');
    return d;
  }

  const keuzeRij = (label, opties, gekozen, kies) => h('div', { class: 'keuzerij' }, h('span', {}, label), h('div', {},
    opties.map(([id, tekst]) => h('button', { class: 'keuze-knop' + (id === gekozen ? ' gekozen' : ''), onclick: () => { kies(id); verder(); } }, tekst))));

  const NIV = Object.keys(R.NIVEAUS);
  function zetNiveau(id, niveau) {
    if (!R.NIVEAUS[niveau]) return;
    s.niveaus[id] = niveau;
    schrijf('sk-zandloper-niveaus', { ...lees('sk-zandloper-niveaus', {}), ...s.niveaus });
  }

  function opzet() {
    const n = ctx.spelers().length, reden = R.waaromNiet(s, ctx.spelers());
    return h('div', { class: 'zl-opzet' },
      h('header', {}, h('h1', {}, '⏳ Zandloper'), h('p', {}, 'Eén speler legt woorden uit, de rest van het team raadt. Je mag het woord zelf niet zeggen.')),
      h('div', { class: 'zl-teams' }, s.teams.map(t => h('section', { class: 'kaart zl-team', style: { '--kleur': t.kleur } },
        h('h2', {}, `${t.emoji} ${t.naam}`),
        t.leden.map(id => h('div', { class: 'zl-lid' }, avatar(ctx.profiel(id), t.kleur, 'l'), h('strong', {}, naam(id)),
          h('button', { class: 'knop zacht klein', title: 'Ander woordniveau', onclick: () => { zetNiveau(id, NIV[(NIV.indexOf(R.niveauVan(s, id)) + 1) % 3]); verder(); } },
            `${R.NIVEAUS[R.niveauVan(s, id)].emoji} ${R.NIVEAUS[R.niveauVan(s, id)].naam}`),
          s.teams.length > 1 && h('button', { class: 'knop zacht klein', title: 'Naar ander team', onclick: () => { R.verplaats(s, id); verder(); } }, '⇄')))))),
      h('section', { class: 'kaart zl-instel' },
        n >= 4 && keuzeRij('Hoe spelen we?', [['teams', 'Teams'], ['samen', 'Samen']], s.modus, v => { s.modus = v; R.verdeel(s, ids()); }),
        s.modus === 'teams' && n >= 6 && keuzeRij('Aantal teams', [2, 3, 4].filter(x => x <= n / 2).map(x => [x, x]), s.aantalTeams, v => { s.aantalTeams = v; R.verdeel(s, ids()); }),
        keuzeRij(s.modus === 'samen' ? 'Hoeveel beurten?' : 'Spelen tot', Object.entries(R.LENGTES).map(([id, l]) => [id, s.modus === 'samen' ? `${l.beurten}` : `${l.doel} punten`]), s.lengte, v => (s.lengte = v)),
        keuzeRij('Tijd per beurt', R.TIJDEN.map(t => [t, `${t} sec`]), s.tijd, v => (s.tijd = v))),
      h('footer', {}, reden && h('p', {}, reden), h('button', { class: 'knop groot', disabled: !!reden, onclick: start }, 'Beginnen')));
  }

  const stand = () => {
    const samen = s.modus === 'samen', L = R.LENGTES[s.lengte];
    return h('aside', { class: 'zl-stand' }, s.teams.map((t, i) => h('div', { class: 'zl-baan' + (i === s.beurt ? ' aan' : ''), style: { '--kleur': t.kleur } },
      h('div', { class: 'zl-baankop' }, h('strong', {}, `${t.emoji} ${t.naam}`), h('b', {}, String(t.punten))),
      h('div', { class: 'zl-balk' }, h('i', { style: { width: Math.min(100, (samen ? s.gespeeld / L.beurten : t.punten / L.doel) * 100) + '%' } })),
      h('div', { class: 'zl-koppen' }, t.leden.map(id => avatar(ctx.profiel(id), t.kleur, 's'))))),
      h('p', { class: 'klein' }, samen ? `Beurt ${Math.min(s.gespeeld + 1, L.beurten)} van ${L.beurten}` : `Eerste team met ${L.doel} punten wint. Iedereen krijgt evenveel beurten.`));
  };

  function midden() {
    const wie = R.uitlegger(s), t = R.team(s), leen = R.houder(s, ctx.spelers());
    if (s.fase === 'klaar') return h('div', { class: 'zl-midden' },
      avatar(ctx.profiel(wie), t.kleur, 'xxl'),
      h('h1', {}, `${naam(wie)} legt uit`),
      h('p', { class: 'zl-sub' }, s.modus === 'samen' ? 'De rest raadt.' : `${t.naam} raadt.`),
      leen && leen !== wie && h('p', { class: 'zl-tip' }, `📱 ${naam(wie)} mag de telefoon van ${naam(leen)} lenen.`),
      h('p', { class: 'zl-tip' }, 'Tik op de telefoon op Start als je klaar bent.'));
    if (s.fase === 'bezig') {
      const el = h('div', { class: 'zl-midden' }, h('div', { class: 'zl-klok' }, zandloper(), refs.tijd = h('div', { class: 'zl-tijd' }, '')),
        h('h2', {}, `${naam(wie)} legt uit`),
        h('div', { class: 'zl-bollen' }, s.woorden.map((_, i) => h('i', { class: i < R.score(s) ? 'vol' : '' }, i < R.score(s) ? '✓' : ''))));
      tekenKlok(Math.max(0, s.eind - Date.now()));
      return el;
    }
    return h('div', { class: 'zl-midden' }, h('h1', {}, R.score(s) === 5 ? 'Alle vijf goed!' : `${R.score(s)} goed`),
      h('ul', { class: 'zl-woorden' }, s.woorden.map(w => h('li', { class: w.goed ? 'goed' : '' }, h('span', {}, w.goed ? '✓' : '–'), `${w.e ? w.e + ' ' : ''}${w.w}`))),
      h('p', { class: 'zl-tip' }, `Klopt het? ${naam(leen)} kan het op de telefoon nog aanpassen.`),
      h('button', { class: 'knop groot', onclick: bevestig }, 'Klopt, volgende'));
  }

  function einde() {
    const samen = s.modus === 'samen', win = s.teams[samen ? 0 : s.winnaar];
    const stand = [...s.teams].sort((a, b) => b.punten - a.punten);
    return h('div', { class: 'zl-einde' },
      h('div', { class: 'groot-emoji' }, samen ? '🤝' : '🏆'),
      h('h1', {}, samen ? `Samen ${win.punten} punten!` : `${win.naam} wint!`),
      h('div', { class: 'zl-winnaars' }, win.leden.map(id => h('div', {}, avatar(ctx.profiel(id), win.kleur, 'xl'), h('strong', {}, naam(id))))),
      samen ? h('p', { class: 'zl-sub' }, s.record?.nieuw ? 'Een nieuw record!' : `Jullie record is ${s.record?.oud ?? 0} punten.`)
        : h('p', { class: 'zl-sub' }, stand.map(t => `${t.emoji} ${t.punten}`).join('   ')),
      h('div', { class: 'knoppen' }, h('button', { class: 'knop groot', onclick: opnieuw }, 'Nog een potje'), h('button', { class: 'knop groot zacht', onclick: ctx.naarKast }, 'Ander spel')));
  }
  const opnieuw = () => { if (s.fase !== 'einde') return; s.fase = 'opzet'; s.teams.forEach(t => { t.punten = 0; t.volgende = 0; }); R.syncSpelers(s, ids()); verder(); };

  loop();
  return {
    render() {
      refs = {};
      if (s.fase === 'opzet') return opzet();
      if (s.fase === 'einde') return einde();
      return h('div', { class: 'zl-spel' }, h('main', {}, midden()), stand());
    },
    /** Wat de telefoons moeten weten. `rest` in plaats van een kloktijd, want klokken lopen niet gelijk. */
    voorTelefoon: () => ({ ...s, rest: Math.max(0, s.eind - Date.now()), uitlegger: s.fase === 'opzet' ? null : R.uitlegger(s),
      houder: s.fase === 'opzet' ? null : R.houder(s, ctx.spelers()), reden: s.fase === 'opzet' ? R.waaromNiet(s, ctx.spelers()) : null }),
    bericht(soort, d, van) {
      const isHouder = s.fase !== 'opzet' && R.houder(s, ctx.spelers()) === van;
      if (soort === 'begin') start();
      else if (soort === 'wissel') { R.verplaats(s, van); verder(); }
      else if (soort === 'niveau') { zetNiveau(van, d.niveau); verder(); }
      else if (soort === 'opnieuw') opnieuw();
      else if (soort === 'startBeurt' && isHouder) startBeurt();
      else if (soort === 'vink' && isHouder && d.beurt === s.gespeeld) {
        const was = s.fase; R.vink(s, d.i, d.goed);
        if (d.goed) geluid.plop();
        if (was === 'bezig' && s.fase === 'controle') geluid.fanfare();
        verder();
      } else if (soort === 'bevestig' && isHouder && d.beurt === s.gespeeld) bevestig();
    },
    spelersGewijzigd() { R.syncSpelers(s, ids()); ctx.bewaar(); },
    stop() { clearInterval(klok); },
  };
}
