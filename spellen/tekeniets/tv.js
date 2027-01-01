// Teken iets op het grote scherm: thema, klok, de tekeningen zonder naam, en dan de uitslag.
import { h, avatar, geluid } from '../../js/gedeeld.js';
import * as R from './regels.js';
const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schrijf = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const komma = x => x.toFixed(1).replace('.', ',');
const JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

export function maakTv(ctx) {
  const ids = () => ctx.spelers().map(p => p.id), tekenaars = () => ctx.spelers().filter(p => !p.gast).map(p => p.id);   // tekenen kan alleen met een eigen telefoon
  const sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const s = ctx.staat ?? R.nieuw(), gebruikt = lees('sk-tekeniets-gebruikt', []);
  ctx.staat = s;
  // De tekeningen staan los van de stand en elk apart opgeslagen: zo blijft elk bericht klein, ook voor trage tv's.
  const VOOR = 'sk-teken-', plaatjes = new Map();
  let klok = null, tijd = null, tik = null, laatstGevraagd = 0;
  const naam = (id, nr = s.nr) => `${VOOR}${s.id}-${nr}-${id}`;
  const ruimOp = blijf => Object.keys(localStorage).filter(k => k.startsWith(VOOR) && !blijf.includes(k)).concat([...plaatjes.keys()].filter(k => !blijf.includes(k))).forEach(k => { localStorage.removeItem(k); plaatjes.delete(k); });
  const zetBeeld = (id, url) => { const k = naam(id); plaatjes.set(k, h('img', { src: url, alt: '' })); try { localStorage.setItem(k, url); } catch {} };
  const beeld = (id, nr) => { const k = naam(id, nr); if (!plaatjes.has(k)) plaatjes.set(k, h('img', { src: localStorage.getItem(k), alt: '' })); return plaatjes.get(k); };
  const verder = () => { ctx.bewaar(); ctx.ververs(); };
  const namen = l => l.map(id => sp(id).naam).join(' en ');
  const kop = (id, maat, ...extra) => h('div', { class: 'im-kop' }, avatar(ctx.profiel(id), sp(id).kleur, maat), h('strong', {}, sp(id).naam), extra);
  const klokTekst = () => { const r = Math.max(0, Math.ceil((s.eind - Date.now()) / 1000)); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; };

  function loop() {
    clearInterval(klok);
    if (!['tekenen', 'inleveren'].includes(s.fase)) return;
    klok = setInterval(() => {
      const rest = s.eind - Date.now(), sec = Math.ceil(rest / 1000);
      if (s.fase === 'tekenen') {
        if (rest <= 0) { R.tijdOp(s); geluid.oei(); laatstGevraagd = Date.now(); return verder(); }
        if (tijd) { tijd.textContent = klokTekst(); tijd.classList.toggle('haast', rest <= 15000); }
        if (sec !== tik) { tik = sec; if (sec <= 10) geluid.stap(); }
      } else if (s.fase === 'inleveren') {
        if (rest <= 0) { naarStemmen(); return; }
        if (Date.now() - laatstGevraagd > 3000) { laatstGevraagd = Date.now(); ctx.ververs(); }   // vraagt ontbrekende tekeningen nog eens op
      } else clearInterval(klok);
    }, 250);
  }
  const themaklaar = () => { schrijf('sk-tekeniets-gebruikt', gebruikt); geluid.toverij(); verder(); };
  const begin = () => { if (s.fase !== 'opzet' || tekenaars().length < R.MIN) return; R.begin(s, tekenaars(), gebruikt); s.galerij = []; ruimOp([]); themaklaar(); };
  const ander = () => { if (s.fase !== 'thema') return; R.anderThema(s, gebruikt); themaklaar(); };
  const start = () => { if (s.fase !== 'thema' || tekenaars().length < R.MIN) return; R.startTekenen(s, tekenaars()); ruimOp(s.galerij.map(w => naam(w.id, w.nr))); tik = null; geluid.woesj(); loop(); verder(); };
  const naarStemmen = () => { R.naarStemmen(s); naStap('tekenen'); };
  function naStap(was) {
    if (s.fase === 'uitslag' && was !== 'uitslag') { s.rondewinnaars.length ? geluid.fanfare() : geluid.oei(); s.rondewinnaars.forEach(id => s.galerij.push({ id, nr: s.nr, thema: s.thema })); }
    else if (s.fase === 'stemmen' && was !== 'stemmen') geluid.toverij(); else geluid.plop();
    loop(); verder();
  }
  const sla = () => { if (s.fase !== 'stemmen') return; R.volgendeTekening(s); naStap('stemmen'); };
  const volgende = () => {
    if (s.fase !== 'uitslag') return;
    R.volgende(s, tekenaars(), gebruikt);
    if (s.fase !== 'einde') return themaklaar();
    geluid.fanfare();
    ctx.klaar({ id: s.id, spelers: R.stand(s, ids()).map(id => ({ id, gewonnen: s.winnaars.includes(id), punten: s.punten[id] })) });
    verder();
  };
  const opnieuw = () => { if (s.fase !== 'einde') return; s.fase = 'opzet'; verder(); };
  const rij = (label, opties, gekozen, kies) => h('div', { class: 'keuzerij' }, h('span', {}, label), h('div', {}, opties.map(([id, t]) =>
    h('button', { class: 'keuze-knop' + (id === gekozen ? ' gekozen' : ''), onclick: () => { kies(id); verder(); } }, t))));

  function opzet() {
    const n = tekenaars().length, gasten = ctx.spelers().filter(p => p.gast);
    return h('div', { class: 'ww-opzet' }, h('header', {}, h('h1', {}, '🎨 Teken iets'), h('p', {}, 'Iedereen tekent hetzelfde thema op zijn telefoon. Daarna geef je elkaars tekeningen sterren, zonder te weten van wie ze zijn.')),
      h('section', { class: 'kaart ww-spelers' }, tekenaars().map(id => kop(id, n > 7 ? 'l' : 'xl'))),
      h('div', { class: 'im-instel' }, rij("Thema's", Object.entries(R.NIVEAUS).map(([id, x]) => [id, `${x.emoji} ${x.naam}`]), s.niveau, v => (s.niveau = v)),
        rij('Tekentijd', [2, 3, 5, 8].map(x => [x, `${x} min`]), s.tijd, v => (s.tijd = v)), rij('Rondes', [1, 2, 3, 5].map(x => [x, x]), s.rondes, v => (s.rondes = v))),
      h('footer', {}, n < R.MIN ? h('p', {}, 'Je hebt minstens drie spelers met een telefoon nodig.') : gasten.length > 0 && h('p', {}, `${namen(gasten.map(p => p.id))} ${gasten.length > 1 ? 'kijken' : 'kijkt'} mee: tekenen gaat op een eigen telefoon.`),
        h('button', { class: 'knop groot', disabled: n < R.MIN, onclick: begin }, 'Beginnen')));
  }
  const status = () => h('div', { class: 'im-rij' }, s.deelnemers.map(id => { const k = kop(id, 'l', h('span', {}, s.binnen.includes(id) ? '✓' : '…')); if (!s.binnen.includes(id)) k.classList.add('wacht'); return k; }));
  function midden() {
    const rondje = h('p', { class: 'zl-sub' }, `Ronde ${s.nr} van ${s.rondes}`);
    if (s.fase === 'thema') return [rondje, h('h1', { class: 'ti-thema' }, s.thema), h('p', { class: 'zl-tip' }, `Jullie krijgen ${s.tijd} minuten.`),
      h('div', { class: 'knoppen' }, h('button', { class: 'knop groot', onclick: start }, 'Start met tekenen'), h('button', { class: 'knop groot zacht', onclick: ander }, 'Ander thema'))];
    if (s.fase === 'tekenen') return [h('h1', { class: 'ti-thema klein-thema' }, s.thema), tijd = h('div', { class: 'ti-klok' + (s.eind - Date.now() <= 15000 ? ' haast' : '') }, klokTekst()), status(),
      h('button', { class: 'knop zacht', onclick: () => { if (s.fase === 'tekenen') { s.eind = Date.now(); } } }, 'Nu al inleveren')];
    return [h('h1', {}, 'De tijd is om!'), h('p', { class: 'zl-sub' }, 'De tekeningen komen binnen.'), status()];
  }
  function stemmen() {
    const n = Object.keys(s.stemmen[R.aanDeBeurt(s)] ?? {}).length, m = R.stemmers(s).length;
    return h('div', { class: 'ti-stem' }, h('div', { class: 'ti-lijst' }, beeld(R.aanDeBeurt(s))), h('div', {}, h('p', { class: 'zl-sub' }, `Tekening ${s.nu + 1} van ${s.volgorde.length}`), h('h1', {}, s.thema),
      h('p', { class: 'ti-uitleg' }, 'Geef op je telefoon nul tot vijf sterren.'), h('div', { class: 'ti-stipjes' }, Array.from({ length: m }, (_, i) => h('i', { class: i < n ? 'aan' : '' }, '★'))),
      h('p', { class: 'zl-tip' }, `${n} van ${m} hebben gestemd`), h('button', { class: 'knop zacht', onclick: sla }, 'Verder zonder de rest')));
  }
  function uitslag() {
    const win = s.rondewinnaars, kaart = (u, groot) => h('figure', { class: 'ti-werk' + (win.includes(u.id) ? ' winnaar' : '') }, h('div', { class: 'ti-lijst' }, beeld(u.id)),
      h('figcaption', {}, avatar(ctx.profiel(u.id), sp(u.id).kleur, groot ? '' : 's'), h('strong', {}, sp(u.id).naam), h('b', {}, `${komma(u.gem)} ★`)));
    // Eén of twee winnaars hangen groot; bij meer winnaars hangt alles even groot naast elkaar.
    const gelijk = win.length > 2, top = gelijk ? [] : s.uitslag.filter(u => win.includes(u.id)), rest = s.uitslag.filter(u => gelijk || !win.includes(u.id));
    return h('div', { class: 'ti-uitslag' }, h('header', {}, h('h1', {}, gelijk ? `Gelijkspel: ${win.length} winnaars!` : win.length ? `${namen(win)} ${win.length > 1 ? 'winnen' : 'wint'} de ronde!` : 'Deze ronde wint niemand'), h('p', { class: 'zl-tip' }, `${s.thema}, ronde ${s.nr} van ${s.rondes}`)),
      h('div', { class: 'ti-werken' }, top.length > 0 && h('div', { class: 'ti-top n' + top.length }, top.map(u => kaart(u, true))), rest.length > 0 && h('div', { class: 'ti-rest' + (gelijk ? ' gelijk' : '') + (rest.length > 3 ? ' veel' : '') }, rest.map(u => kaart(u, false)))),
      h('footer', {}, h('button', { class: 'knop groot', onclick: volgende }, s.nr >= s.rondes ? 'Naar de einduitslag' : 'Volgende ronde')));
  }
  const punten = id => `${s.punten[id]}× gewonnen, ${komma(s.sterren[id])} ★`;
  const einde = () => h('div', { class: 'zl-einde ti-einde' + (ids().length > 5 ? ' druk' : '') }, h('h1', {}, !s.winnaars.length ? 'Geen winnaar' : s.winnaars.length > 1 ? 'Gedeelde winst!' : `🏆 ${namen(s.winnaars)} wint!`),
    s.galerij.length > 0 && h('div', { class: 'ti-galerij' }, s.galerij.slice(0, 6).map(w => h('figure', { class: 'ti-werk' }, h('div', { class: 'ti-lijst' }, beeld(w.id, w.nr)), h('figcaption', {}, h('strong', {}, sp(w.id).naam), h('span', {}, w.thema))))),
    h('div', { class: 'ti-eindstand' }, R.stand(s, ids()).map(id => h('div', { class: s.winnaars.includes(id) ? 'win' : '' }, avatar(ctx.profiel(id), sp(id).kleur, 's'), h('strong', {}, sp(id).naam), h('span', {}, punten(id))))),
    h('div', { class: 'knoppen' }, h('button', { class: 'knop groot', onclick: opnieuw }, 'Nog een potje'), h('button', { class: 'knop groot zacht', onclick: ctx.naarKast }, 'Ander spel')));

  loop();
  return {
    render() {
      tijd = null;
      if (s.fase === 'opzet') return opzet();
      if (s.fase === 'stemmen') return stemmen();
      if (s.fase === 'uitslag') return uitslag();
      if (s.fase === 'einde') return einde();
      return h('div', { class: 'zl-midden ti-vol' }, midden());
    },
    voorTelefoon() {
      const stem = s.fase === 'stemmen', maker = stem ? R.aanDeBeurt(s) : null;
      return { fase: s.fase, ronde: R.ronde(s), nr: s.nr, rondes: s.rondes, tijd: s.tijd, thema: s.thema, deelnemers: s.deelnemers, binnen: s.binnen, genoeg: tekenaars().length >= R.MIN, rest: s.fase === 'tekenen' ? Math.max(0, s.eind - Date.now()) : 0,
        nu: s.nu, totaal: s.volgorde.length, maker, gestemd: stem ? Object.keys(s.stemmen[maker] ?? {}) : [], uitslag: s.uitslag, rondewinnaars: s.rondewinnaars, winnaars: s.winnaars };
    },
    bericht(soort, d, van) {
      if (d.ronde !== R.ronde(s)) return;   // bericht uit een vorige ronde
      if (soort === 'begin') begin();
      else if (soort === 'ander') { if (d.thema === s.thema) ander(); }
      else if (soort === 'start') start();
      else if (soort === 'volgende') volgende();
      else if (soort === 'opnieuw') opnieuw();
      else if (soort === 'verder') { R.verderTekenen(s, van); verder(); }
      else if (soort === 'tekening') {
        if (!['tekenen', 'inleveren'].includes(s.fase) || !s.deelnemers.includes(van) || typeof d.beeld !== 'string' || d.beeld.length > 300000 || !JPEG.test(d.beeld)) return;
        zetBeeld(van, d.beeld);
        const was = s.fase; R.lever(s, van); naStap(was);
      } else if (soort === 'stem' && d.nu === s.nu && R.stem(s, van, d.sterren)) naStap('stemmen');
    },
    spelersGewijzigd() { const was = s.fase; R.syncSpelers(s, tekenaars()); if (was !== s.fase) naStap(was); else ctx.bewaar(); },
    stop() { clearInterval(klok); ruimOp([]); },
  };
}
