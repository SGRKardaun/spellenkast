// Teken iets op de telefoon: tekenen, inleveren en sterren geven.
import { h, avatar } from '../../js/gedeeld.js';
import { maakDoek } from './doek.js';

const GEREEDSCHAP = [['potlood', '✏️', 'Potlood'], ['stift', '🖊️', 'Stift'], ['kwast', '🖌️', 'Kwast'], ['marker', '🖍️', 'Marker'], ['krijt', '🧂', 'Krijt'], ['spuit', '💨', 'Spuitbus'], ['neon', '💡', 'Neon'], ['regenboog', '🌈', 'Kleurmix'],
  ['gum', '🧽', 'Gum'], ['vul', '🪣', 'Vullen'], ['pipet', '💧', 'Pipet'], ['vorm', '🔷', 'Vormen'], ['tekst', '🔤', 'Tekst'], ['knip', '✂️', 'Verplaats']];
const VORMEN = [['lijn', '╱', 'Lijn'], ['pijl', '↗', 'Pijl'], ['rechthoek', '▭', 'Rechthoek'], ['ovaal', '◯', 'Cirkel'], ['driehoek', '△', 'Driehoek'], ['ster', '☆', 'Ster'], ['hart', '♡', 'Hart']];
const KLEUREN = ['#000000', '#5c5c66', '#b4b4be', '#ffffff', '#6b3a1e', '#b5713a', '#f2c9a0', '#ffe3cc', '#c1121f', '#ff3b3b', '#ff7a1a', '#ffb703', '#ffe83d', '#b6e03a', '#35b44a', '#0b6b3a', '#1fc8b4', '#7fdcff', '#2f8bff', '#1a3fb0', '#5b2bc4', '#a855f7', '#ff5fb7', '#ffb8dc'];
export const komma = x => x.toFixed(1).replace('.', ',');

export function maakTelefoon(ctx) {
  let s = null, eind = 0, teken = null, sterren = null, gestemd = '', beeld = null, origineel = null;   // beeld = wat de tv krijgt, origineel = om zelf te bewaren
  const o = { gereedschap: 'stift', vorm: 'rechthoek', gevuld: false, kleur: '#000000', dikte: 14, dekking: 1, spiegel: false };
  const sp = id => ctx.spelers().find(p => p.id === id) ?? { id, naam: ctx.profiel(id)?.naam ?? '?' };
  const groot = (...x) => h('div', { class: 'zt-groot' }, x.flat());
  const stuur = (soort, d = {}) => ctx.stuur(soort, { ronde: s.ronde, ...d });
  const doeMee = () => s.deelnemers.includes(ctx.ik());
  const tijdTekst = () => { const r = Math.max(0, Math.ceil((eind - Date.now()) / 1000)); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; };

  const klok = setInterval(() => {
    if (s?.fase !== 'tekenen') return;
    const haast = eind - Date.now() <= 15000;
    document.querySelectorAll('.ti-tijd').forEach(x => { x.textContent = tijdTekst(); x.classList.toggle('haast', haast); });
    if (Date.now() >= eind) teken?.doek.zetSlot(true);
  }, 200);

  // ---------- tekening bewaren, zodat verversen of een telefoontje niets kost ----------
  const sleutel = () => `sk-tekening-${ctx.ik()}`;
  const bewaar = () => { if (!teken) return; clearTimeout(teken.wacht); teken.wacht = setTimeout(() => { try { localStorage.setItem(sleutel(), JSON.stringify({ ronde: teken.ronde, beeld: teken.doek.bewaarbeeld() })); } catch {} }, 1200); };
  const ruimOp = () => { if (!teken) return; clearTimeout(teken.wacht); teken.doek.stop(); document.querySelector('.ti-vraag')?.remove(); teken = null; };

  function vraagTekst() {
    return new Promise(klaar => {
      const inp = h('input', { placeholder: 'Typ je tekst', maxlength: 30, autocomplete: 'off' }), sluit = t => { dlg.remove(); klaar(t); };
      const dlg = h('div', { class: 'dialoog ti-vraag' }, h('form', { class: 'kaart', onsubmit: e => { e.preventDefault(); sluit(inp.value.trim()); } },
        h('h2', {}, 'Wat wil je schrijven?'), inp, h('button', { class: 'knop' }, 'Zet op de tekening'), h('button', { type: 'button', class: 'knop zacht', onclick: () => sluit('') }, 'Annuleren')));
      document.body.append(dlg); inp.focus();
    });
  }

  function maakEditor() {
    let vorig = 'stift';
    const doek = maakDoek(o, {
      vraagTekst,
      bijWijziging() { bewaar(); knopStand(); },
      bijKleur(k) { o.kleur = k; o.gereedschap = vorig; stand(); },
      bijZoom(z) { uit.hidden = z === 1; uit.textContent = `${komma(z)}× terug`; },
    });
    const uit = h('button', { class: 'ti-zoom', hidden: true, onclick: () => doek.zoomUit() });
    const undo = h('button', { class: 'ti-rond', 'aria-label': 'Ongedaan maken', onclick: () => { doek.undo(); knopStand(); } }, '↶'), redo = h('button', { class: 'ti-rond', 'aria-label': 'Opnieuw', onclick: () => { doek.redo(); knopStand(); } }, '↷');
    const knopStand = () => { const k = doek.kan(); undo.disabled = !k.undo && o.gereedschap !== 'knip'; redo.disabled = !k.redo; };
    const kies = id => { doek.land(); if (id !== 'pipet' && id !== 'gum') vorig = id; else if (!['pipet', 'gum'].includes(o.gereedschap)) vorig = o.gereedschap; o.gereedschap = id; stand(); };
    const knop = (emoji, naam, doe) => h('button', { class: 'ti-knop', onclick: doe }, h('span', {}, emoji), h('small', {}, naam));
    const knoppen = GEREEDSCHAP.map(([id, e, n]) => [id, knop(e, n, () => kies(id))]);
    const spiegel = knop('🦋', 'Spiegel', () => { o.spiegel = !o.spiegel; stand(); });
    let zeker = 0;
    const wis = knop('🗑️', 'Alles weg', () => { if (Date.now() - zeker > 2500) { zeker = Date.now(); wis.lastChild.textContent = 'Zeker?'; setTimeout(() => (wis.lastChild.textContent = 'Alles weg'), 2500); return; } zeker = 0; wis.lastChild.textContent = 'Alles weg'; doek.wis(); });
    const vormen = VORMEN.map(([id, e, n]) => [id, h('button', { class: 'ti-vormknop', 'aria-label': n, onclick: () => { o.vorm = id; stand(); } }, e)]);
    const gevuld = h('button', { class: 'ti-vormknop breed', onclick: () => { o.gevuld = !o.gevuld; stand(); } });
    const vormrij = h('div', { class: 'ti-vormen' }, vormen.map(v => v[1]), gevuld);
    const stalen = KLEUREN.map(k => [k, h('button', { class: 'ti-kleur', style: { background: k }, 'aria-label': `Kleur ${k}`, onclick: () => neemKleur(k) })]);
    const eigen = h('input', { type: 'color', value: '#ff9f43', 'aria-label': 'Eigen kleur' });
    eigen.addEventListener('input', () => neemKleur(eigen.value));
    const neemKleur = k => { o.kleur = k; if (['gum', 'pipet'].includes(o.gereedschap)) { o.gereedschap = ['gum', 'pipet'].includes(vorig) ? 'stift' : vorig; } stand(); };
    const proef = h('i'), schuif = (min, max, waarde, label, doe) => { const i = h('input', { type: 'range', min, max, value: waarde, 'aria-label': label }); i.addEventListener('input', () => { doe(+i.value); stand(); }); return i; };
    // Kwadratisch: fijn regelbaar bij dunne lijnen.
    const dikte = schuif(0, 100, Math.sqrt((o.dikte - 2) / 118) * 100, 'Dikte', v => (o.dikte = 2 + 118 * (v / 100) ** 2)), dekking = schuif(10, 100, 100, 'Dekking', v => (o.dekking = v / 100));
    function stand() {
      knoppen.forEach(([id, k]) => { k.classList.toggle('aan', o.gereedschap === id); k.setAttribute('aria-pressed', String(o.gereedschap === id)); });
      spiegel.classList.toggle('aan', o.spiegel); spiegel.setAttribute('aria-pressed', String(o.spiegel));
      doek.el.classList.toggle('gespiegeld', o.spiegel);
      vormrij.hidden = o.gereedschap !== 'vorm';
      vormen.forEach(([id, k]) => k.classList.toggle('aan', o.vorm === id));
      gevuld.textContent = o.gevuld ? '■ Gevuld' : '□ Omlijnd';
      stalen.forEach(([k, b]) => b.classList.toggle('aan', o.kleur === k));
      eigen.parentNode?.classList.toggle('aan', !KLEUREN.includes(o.kleur));
      const m = Math.max(3, Math.min(34, o.dikte * .36));
      Object.assign(proef.style, { width: m + 'px', height: m + 'px', background: o.gereedschap === 'gum' ? '#fff' : o.kleur, opacity: o.dekking });
      knopStand();
    }
    const el = h('div', { class: 'ti-teken' },
      h('header', {}, undo, redo, h('strong', {}, s.thema), h('b', { class: 'ti-tijd' }, tijdTekst()), h('button', { class: 'knop klein', onclick: () => lever(true) }, 'Klaar')),
      h('div', { class: 'ti-midden' }, doek.el, uit),
      h('footer', {}, vormrij, h('div', { class: 'ti-gereedschap' }, knoppen.map(k => k[1]), spiegel, wis),
        h('div', { class: 'ti-kleuren' }, h('label', { class: 'ti-kleur eigen' }, eigen), stalen.map(k => k[1])),
        h('div', { class: 'ti-schuiven' }, h('span', { class: 'ti-proef' }, proef), h('label', {}, 'Dikte', dikte), h('label', {}, 'Dekking', dekking))));
    stand();
    teken = { ronde: s.ronde, doek, el, klaar: false };
    try { const oud = JSON.parse(localStorage.getItem(sleutel())); if (oud?.ronde === s.ronde) doek.herstel(oud.beeld); } catch {}
  }
  function lever(zelf) {
    if (!teken) return;
    if (!beeld || zelf) { beeld = teken.doek.exporteer(); origineel = teken.doek.bewaarbeeld(); }
    teken.doek.zetSlot(true); teken.klaar = true;
    stuur('tekening', { beeld });
    if (zelf) ctx.ververs();
  }

  // ---------- schermen ----------
  function tekenen() {
    if (!doeMee()) return groot(h('div', { class: 'groot-emoji' }, '👀'), h('h1', {}, 'Er wordt getekend'), h('p', {}, 'Je doet mee vanaf de volgende ronde.'));
    return groot(h('img', { class: 'ti-voorbeeld', src: beeld, alt: 'Jouw tekening' }), h('h1', {}, 'Ingeleverd!'), h('p', {}, 'Nog ', h('b', { class: 'ti-tijd' }, tijdTekst()), '. Laat niemand zien wat je gemaakt hebt.'),
      h('button', { class: 'knop zacht', onclick: () => { stuur('verder'); teken.klaar = false; teken.doek.zetSlot(false); ctx.ververs(); } }, 'Toch nog even verder tekenen'));
  }
  function stemmen() {
    const mijn = s.maker === ctx.ik(), klaar = gestemd === `${s.ronde}-${s.nu}` || s.gestemd.includes(ctx.ik()), titel = h('p', { class: 'klein' }, `Tekening ${s.nu + 1} van ${s.totaal}`);
    if (!doeMee()) return groot(titel, h('h1', {}, 'Kijk op het grote scherm'), h('p', {}, 'Je doet mee vanaf de volgende ronde.'));
    if (klaar) return groot(titel, h('div', { class: 'groot-emoji' }, '🤫'), h('h1', {}, 'Wachten op de rest'));
    return groot(titel, h('h1', {}, mijn ? 'Deze is van jou' : 'Hoeveel sterren?'), h('p', {}, mijn ? 'Tik voor de schijn gewoon mee. Jouw sterren tellen hier niet.' : 'Bekijk de tekening op het grote scherm.'),
      h('div', { class: 'ti-sterren' }, [1, 2, 3, 4, 5].map(n => h('button', { class: n <= (sterren ?? 0) ? 'aan' : '', 'aria-label': `${n} ${n === 1 ? 'ster' : 'sterren'}`, onclick: () => { sterren = n; navigator.vibrate?.(20); ctx.ververs(); } }, '★'))),
      h('button', { class: 'knop zacht klein' + (sterren === 0 ? ' ti-nul' : ''), onclick: () => { sterren = 0; ctx.ververs(); } }, 'Geen sterren'),
      h('button', { class: 'knop groot', disabled: sterren === null, onclick: () => { if (!mijn) stuur('stem', { nu: s.nu, sterren }); gestemd = `${s.ronde}-${s.nu}`; sterren = null; ctx.ververs(); } }, sterren === null ? 'Kies je sterren' : sterren === 1 ? 'Geef 1 ster' : `Geef ${sterren} sterren`));
  }
  function uitslag() {
    const ik = ctx.ik(), u = s.uitslag.find(x => x.id === ik), win = s.rondewinnaars.includes(ik);
    return groot(h('div', { class: 'groot-emoji' }, win ? '🎉' : '🎨'), h('h1', {}, win ? 'Jij wint deze ronde!' : u ? `Je kreeg ${komma(u.gem)} ★` : 'Kijk op het grote scherm'), win && h('p', {}, `Gemiddeld ${komma(u.gem)} sterren.`),
      beeld && h('a', { class: 'knop zacht ti-link', href: origineel, download: `teken-iets-ronde-${s.nr}.jpg` }, 'Bewaar mijn tekening'),
      h('button', { class: 'knop groot', onclick: () => stuur('volgende') }, s.nr >= s.rondes ? 'Naar de einduitslag' : 'Volgende ronde'));
  }
  function inhoud() {
    if (s.fase === 'opzet') return groot(h('div', { class: 'groot-emoji' }, '🎨'), h('h1', {}, 'Teken iets'), h('p', {}, s.genoeg ? 'Kies de instellingen op het grote scherm.' : 'Je hebt minstens drie spelers met een telefoon nodig.'), h('button', { class: 'knop groot', disabled: !s.genoeg, onclick: () => stuur('begin') }, 'Beginnen'));
    if (s.fase === 'thema') return groot(h('p', {}, 'Het thema is'), h('h1', {}, s.thema), h('p', {}, `Je krijgt ${s.tijd} minuten.`), h('button', { class: 'knop groot', onclick: () => stuur('start') }, 'Start met tekenen'), h('button', { class: 'knop zacht', onclick: () => stuur('ander', { thema: s.thema }) }, 'Ander thema'));
    if (s.fase === 'tekenen') return tekenen();
    if (s.fase === 'inleveren') return groot(h('div', { class: 'groot-emoji' }, '⏰'), h('h1', {}, 'De tijd is om!'), h('p', {}, 'De tekeningen gaan naar het grote scherm.'));
    if (s.fase === 'stemmen') return stemmen();
    if (s.fase === 'uitslag') return uitslag();
    const win = s.winnaars.includes(ctx.ik());
    return groot(win || !s.winnaars.length ? h('div', { class: 'groot-emoji' }, win ? '🏆' : '🎨') : s.winnaars.map(id => avatar(ctx.profiel(id), sp(id).kleur, 'xl')), h('h1', {}, win ? 'Jij wint!' : s.winnaars.length ? `${s.winnaars.map(id => sp(id).naam).join(' en ')} ${s.winnaars.length > 1 ? 'winnen' : 'wint'}` : 'Geen winnaar'),
      h('button', { class: 'knop groot', onclick: () => stuur('opnieuw') }, 'Nog een potje'), h('button', { class: 'knop zacht', onclick: ctx.naarKast }, 'Ander spel'));
  }
  return {
    staat(n) {
      const vers = n.ronde !== s?.ronde, start = n.fase === 'tekenen' && s?.fase !== 'tekenen';
      if (vers) { ruimOp(); beeld = null; }
      if (vers || n.nu !== s?.nu) sterren = null;
      s = n; eind = Date.now() + (s.rest ?? 0);
      if (s.fase === 'tekenen' && doeMee()) {
        if (!teken) maakEditor();
        if (start) navigator.vibrate?.([80, 60, 80]);
        if (!teken.klaar && Date.now() < eind) teken.doek.zetSlot(false);
        // Ingeleverd, maar niet aangekomen: nog een keer sturen.
        if (teken.klaar && !s.binnen.includes(ctx.ik()) && Date.now() - (teken.laatst ?? 0) > 2500) { teken.laatst = Date.now(); lever(false); }
      }
      if (s.fase === 'inleveren' && doeMee() && !s.binnen.includes(ctx.ik())) { if (!teken) maakEditor(); if (!teken.klaar) beeld = null; lever(false); }
      if (!['tekenen', 'inleveren'].includes(s.fase)) ruimOp();
    },
    // Tijdens het tekenen steeds hetzelfde element, anders breekt je lijn af als er een bericht binnenkomt.
    render() { return s.fase === 'tekenen' && teken && !teken.klaar ? teken.el : h('div', { class: 'pagina' }, inhoud()); },
    stop() { clearInterval(klok); ruimOp(); },
  };
}
