// Zandloper op de telefoon: alleen wie uitlegt (of zijn telefoon uitleent) ziet de woorden.
import { h, avatar } from '../../js/gedeeld.js';
import { NIVEAUS, niveauVan } from './regels.js';

export function maakTelefoon(ctx) {
  let s = null, eind = 0, balk = null, sec = null, gestart = 0;
  const klok = setInterval(() => {
    if (!s || s.fase !== 'bezig' || !balk) return;
    const rest = Math.max(0, eind - Date.now());
    balk.style.width = rest / (s.tijd * 10) + '%';
    sec.textContent = Math.ceil(rest / 1000);
    balk.parentNode.classList.toggle('haast', rest <= 5000);
  }, 100);
  const naam = id => ctx.spelers().find(p => p.id === id)?.naam ?? '?';

  function opzet() {
    const ik = ctx.ik(), t = s.teams.find(x => x.leden.includes(ik));
    return [h('h1', { class: 'titel' }, '⏳ Zandloper'),
      t && h('section', { class: 'kaart zt-team', style: { '--kleur': t.kleur } }, h('h2', {}, `${t.emoji} ${t.naam}`),
        h('div', { class: 'zt-leden' }, t.leden.map(id => h('div', {}, avatar(ctx.profiel(id), t.kleur, 'l'), h('span', {}, naam(id))))),
        s.teams.length > 1 && h('button', { class: 'knop zacht', onclick: () => ctx.stuur('wissel') }, 'Naar het andere team')),
      h('section', { class: 'kaart' }, h('h2', {}, 'Welke woorden wil jij uitleggen?'),
        h('div', { class: 'zt-niveaus' }, Object.entries(NIVEAUS).map(([id, n]) => h('button', { class: 'keuze-knop' + (niveauVan(s, ik) === id ? ' gekozen' : ''),
          onclick: () => ctx.stuur('niveau', { niveau: id }) }, h('strong', {}, `${n.emoji} ${n.naam}`), h('span', { class: 'klein' }, n.uitleg))))),
      s.reden ? h('p', { class: 'zt-wacht' }, s.reden) : h('button', { class: 'knop groot', onclick: () => ctx.stuur('begin') }, 'Beginnen')];
  }

  function woorden() {
    const bezig = s.fase === 'bezig';
    return h('div', { class: 'zt-woorden' }, s.woorden.map((w, i) => h('button', { class: 'zt-woord' + (w.goed ? ' goed' : ''), 'aria-pressed': String(w.goed),
      onclick: () => { w.goed = !w.goed; navigator.vibrate?.(30); ctx.stuur('vink', { i, goed: w.goed, beurt: s.gespeeld }); ctx.ververs(); } },
      w.e && h('span', { class: 'zt-plaatje' }, w.e), h('span', {}, w.w), h('b', {}, w.goed ? '✓' : ''))),
      bezig && h('p', { class: 'klein' }, 'Tik een woord aan als het geraden is.'));
  }

  function beurt() {
    const ik = ctx.ik(), houder = s.houder === ik, uit = s.uitlegger === ik, leent = houder && !uit;
    const t = s.teams[s.beurt], mee = t.leden.includes(ik);
    if (s.fase === 'klaar') return houder
      ? [h('div', { class: 'zt-groot' }, avatar(ctx.profiel(s.uitlegger), t.kleur, 'xxl'),
          h('h1', {}, leent ? `Geef je telefoon aan ${naam(s.uitlegger)}` : 'Jij legt uit!'),
          h('p', {}, `Je krijgt ${s.tijd} seconden voor vijf woorden. Zeg het woord zelf niet.`),
          h('button', { class: 'knop groot zt-start', onclick: () => { if (Date.now() - gestart < 800) return; gestart = Date.now(); ctx.stuur('startBeurt'); } }, 'Start'))]
      : [h('div', { class: 'zt-groot' }, avatar(ctx.profiel(s.uitlegger), t.kleur, 'xxl'), h('h1', {}, uit ? 'Jij legt uit!' : `${naam(s.uitlegger)} legt uit`),
          h('p', {}, uit ? `Kijk op de telefoon van ${naam(s.houder)}.` : mee ? 'Jij raadt mee. Roep zo hard je kunt!' : 'Het andere team is aan de beurt. Let goed op!'))];
    if (s.fase === 'bezig') {
      const tijd = h('div', { class: 'zt-tijd' }, balk = h('i'), sec = h('b', {}, ''));
      return houder ? [tijd, woorden()]
        : [tijd, h('div', { class: 'zt-groot' }, h('div', { class: 'groot-emoji' }, mee && !uit ? '📣' : '👂'), h('h1', {}, uit ? 'Uitleggen!' : mee ? 'Raden!' : 'Luister mee'))];
    }
    return houder
      ? [h('h1', { class: 'titel' }, `${s.woorden.filter(w => w.goed).length} goed. Klopt dat?`), woorden(),
         h('button', { class: 'knop groot', onclick: () => ctx.stuur('bevestig', { beurt: s.gespeeld }) }, 'Klopt, volgende')]
      : [h('div', { class: 'zt-groot' }, h('h1', {}, `${s.woorden.filter(w => w.goed).length} goed`), h('p', {}, 'Kijk op het grote scherm welke woorden het waren.'))];
  }

  function einde() {
    const samen = s.modus === 'samen', win = samen || s.teams[s.winnaar].leden.includes(ctx.ik());
    return [h('div', { class: 'zt-groot' }, h('div', { class: 'groot-emoji' }, win ? '🏆' : '👏'),
      h('h1', {}, samen ? `Samen ${s.teams[0].punten} punten!` : win ? 'Jullie winnen!' : `${s.teams[s.winnaar].naam} wint`),
      h('button', { class: 'knop groot', onclick: () => ctx.stuur('opnieuw') }, 'Nog een potje'),
      h('button', { class: 'knop zacht', onclick: ctx.naarKast }, 'Ander spel'))];
  }

  return {
    staat(nieuw) {
      const tril = nieuw.fase === 'klaar' && nieuw.houder === ctx.ik() && (s?.fase !== 'klaar' || s.gespeeld !== nieuw.gespeeld);
      s = nieuw; eind = Date.now() + (s.rest ?? 0);
      if (tril) navigator.vibrate?.([80, 60, 80]);
    },
    render() { balk = null; return h('div', { class: 'pagina' }, s.fase === 'opzet' ? opzet() : s.fase === 'einde' ? einde() : beurt()); },
    stop() { clearInterval(klok); },
  };
}
