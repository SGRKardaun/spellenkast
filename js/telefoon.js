// De spellenkast op de telefoon: één keer scannen, daarna volgt de telefoon vanzelf het spel op de tv.
import './polyfills.js';
import { maakBackend, LOKAAL } from './backend.js';
import { $, h, avatar, leesHash, wacht } from './gedeeld.js';
import { snijBij } from './foto.js';
import { SPELLEN, spelVan } from '../spellen/index.js';

const app = $('#app');
const hash = leesHash();
if (hash.k) localStorage.setItem('gz-sleutel', hash.k);
if (hash.r) { sessionStorage.setItem('gz-kamer', hash.r); sessionStorage.removeItem('sk-uit'); }
if (hash.k) history.replaceState(null, '', location.pathname + location.search + (hash.r ? '#r=' + hash.r : ''));
const sleutel = localStorage.getItem('gz-sleutel') ?? '';
const kamer = hash.r ?? sessionStorage.getItem('gz-kamer');
let mijnId = localStorage.getItem('gz-mijn-profiel');
let backend, kanaal, staat = null, profielen = new Map(), spel = null, laatsteMeedoen = 0, bewerken = false;

const scherm = (...x) => app.replaceChildren(...x);
const melding = (emoji, titel, tekst, knop) => scherm(h('div', { class: 'midden kaart' }, h('div', { class: 'groot-emoji' }, emoji), h('h1', {}, titel), h('p', {}, tekst), knop));
const stuur = (soort, d = {}) => kanaal.stuur(soort, { id: mijnId, ...d });
async function laadProfielen() { profielen = new Map((await backend.profielen(sleutel)).map(p => [p.id, p])); }

function kiesProfiel() {
  bewerken = true;
  scherm(h('div', { class: 'pagina' }, h('h1', { class: 'titel' }, 'Wie ben jij?'), h('div', { class: 'profiel-raster' },
    [...profielen.values()].map(p => h('button', { class: 'profiel-knop', onclick: () => kies(p.id) }, avatar(p, '#b388ff', 'l'), h('span', {}, p.naam))),
    h('button', { class: 'profiel-knop', onclick: () => bewerk(null) }, h('div', { class: 'avatar l plus' }, '+'), h('span', {}, 'Nieuw profiel')))));
}
function kies(id) {
  if (kanaal && mijnId && mijnId !== id) stuur('verlaat');
  mijnId = id; localStorage.setItem('gz-mijn-profiel', id); bewerken = false; laatsteMeedoen = 0;
  if (kanaal) { meedoen(); render(); } else verbind();
}
function bewerk(profiel) {
  bewerken = true;
  let foto = profiel?.foto ?? null;
  const naam = h('input', { value: profiel?.naam ?? '', placeholder: 'Je naam', maxlength: 24, autocomplete: 'off' }), fout = h('p', { class: 'melding' });
  const beeld = h('div', { class: 'foto-voorbeeld' }), toon = () => beeld.replaceChildren(avatar({ naam: naam.value || '?', foto }, '#ff5d8f', 'xxl'));
  naam.addEventListener('input', toon); toon();
  const pak = camera => {
    const inp = h('input', { type: 'file', accept: 'image/*', ...(camera ? { capture: 'user' } : {}) });
    inp.onchange = async () => { if (!inp.files[0]) return; try { foto = await snijBij(inp.files[0]) ?? foto; toon(); } catch { fout.textContent = 'Die foto kon ik niet lezen.'; } };
    inp.click();
  };
  scherm(h('form', { class: 'pagina', onsubmit: async e => {
    e.preventDefault();
    if (!naam.value.trim()) { fout.textContent = 'Vul een naam in.'; return; }
    try {
      const p = await backend.bewaarProfiel(sleutel, { id: profiel?.id, naam: naam.value.trim(), foto: foto ?? '' });
      profielen.set(p.id, p);
      if (!profiel) return kies(p.id);
      kanaal?.stuur('profiel', {}); bewerken = false; render();
    } catch (err) { fout.textContent = err.message; }
  } }, h('h1', { class: 'titel' }, profiel ? 'Profiel aanpassen' : 'Nieuw profiel'), beeld,
    h('div', { class: 'twee' }, h('button', { type: 'button', class: 'knop zacht', onclick: () => pak(true) }, '📷 Maak foto'), h('button', { type: 'button', class: 'knop zacht', onclick: () => pak(false) }, '🖼️ Kies foto')),
    naam, fout, h('button', { class: 'knop groot' }, 'Opslaan'),
    h('button', { type: 'button', class: 'knop zacht', onclick: () => { if (profiel) { bewerken = false; render(); } else kiesProfiel(); } }, 'Terug')));
}

const meedoen = () => { laatsteMeedoen = Date.now(); sessionStorage.removeItem('sk-uit'); stuur('meedoen'); };
const ikDoeMee = () => staat?.spelers.some(p => p.id === mijnId && !p.gast);

async function verbind() {
  if (!kamer) return melding('📷', 'Scan de QR-code', 'Richt je camera op de code op het grote scherm.');
  kanaal = backend.kanaal(kamer);
  kanaal.op('staat', async nieuw => {
    staat = nieuw;
    if (staat.spelers.some(p => !profielen.has(p.id))) await laadProfielen().catch(() => {});
    if (staat !== nieuw) return;   // er kwam intussen al een nieuwere stand binnen
    if (!ikDoeMee() && !sessionStorage.getItem('sk-uit') && !bewerken && staat.spelers.length < staat.max && Date.now() - laatsteMeedoen > 3000) meedoen();
    volgSpel(); render();
  });
  await kanaal.klaar;
  kanaal.stuur('hallo', {});
  (async () => { while (!staat) { await wacht(2500); kanaal.stuur('hallo', {}); } })();
  const wakker = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { kanaal.stuur('hallo', {}); wakker(); } });
  document.addEventListener('pointerdown', wakker, { once: true });
  render();
}

function volgSpel() {
  const id = ikDoeMee() ? staat.spel : null;
  if (spel?.id !== id) {
    spel?.stop?.(); spel = null;
    if (id) {
      const def = spelVan(id);
      if (!def) return;
      if (def.extern) {
        const raam = h('iframe', { class: 'extern', src: `${def.extern.telefoon}${LOKAAL ? '?lokaal' : ''}#k=${encodeURIComponent(sleutel)}&r=${kamer}`, allow: 'accelerometer; gyroscope; camera; fullscreen; screen-wake-lock' });
        spel = { raam, stop() { raam.remove(); } };
      } else spel = def.maakTelefoon({ ik: () => mijnId, spelers: () => staat.spelers, profiel: x => profielen.get(x) ?? staat.spelers.find(p => p.id === x),
        stuur: (soort, data) => stuur('spel', { soort, data }), ververs: render, naarKast: () => stuur('kast') });
      spel.id = id;
    }
  }
  if (spel?.staat && staat.s) spel.staat(staat.s);
}

function render() {
  if (bewerken) return;
  if (!staat) return melding('📺', 'Verbinden…', 'Staat de spellenkast open op het grote scherm?');
  document.body.classList.toggle('in-extern', !!spel?.raam);
  if (spel?.raam) { if (!spel.raam.isConnected) scherm(spel.raam); return; }
  if (spel && staat.s) { const n = spel.render(); if (app.childNodes.length !== 1 || app.firstChild !== n) scherm(n); return; }   // zelfde element laten staan, anders breekt een lijn af tijdens het tekenen
  const ik = profielen.get(mijnId), mij = staat.spelers.find(p => p.id === mijnId);
  if (!ikDoeMee()) return melding('👋', staat.spelers.length >= staat.max ? 'De kast zit vol' : 'Doe je mee?', 'Je bent nu geen speler.', h('button', { class: 'knop groot', onclick: meedoen }, 'Meedoen'));
  const keuze = staat.keuze && spelVan(staat.keuze), genoeg = keuze && staat.spelers.length >= keuze.min && staat.spelers.length <= keuze.max;
  scherm(h('div', { class: 'pagina' },
    h('header', { class: 'ik' }, avatar(ik, mij.kleur, 'l'), h('strong', {}, ik?.naam), h('button', { class: 'knop zacht klein', onclick: () => bewerk(ik) }, 'Aanpassen')),
    h('h1', { class: 'titel' }, 'Wat gaan we spelen?'),
    SPELLEN.map(s => { const stemmers = staat.spelers.filter(p => staat.stemmen[p.id] === s.id); return h('button', { class: 'spelrij' + (staat.stemmen[mijnId] === s.id ? ' gekozen' : ''), onclick: () => { navigator.vibrate?.(20); stuur('stem', { spel: s.id }); } },
      h('span', { class: 'spel-emoji' }, s.emoji), h('span', {}, h('strong', {}, s.naam), h('span', { class: 'klein' }, s.uitleg)), h('span', { class: 'aantal' }, stemmers.length ? String(stemmers.length) : '')); }),
    keuze && (genoeg ? h('button', { class: 'knop groot', onclick: () => stuur('open', { spel: keuze.id }) }, `Start ${keuze.naam}`)
      : h('p', { class: 'klein uitleg' }, `${keuze.naam} speel je met ${keuze.min} tot ${keuze.max} spelers. Jullie zijn met ${staat.spelers.length}.`)),
    h('div', { class: 'twee' }, h('button', { class: 'knop zacht klein', onclick: kiesProfiel }, 'Ander profiel'),
      h('button', { class: 'knop zacht klein', onclick: () => { sessionStorage.setItem('sk-uit', '1'); stuur('verlaat'); } }, 'Stoppen'))));
}

(async () => {
  try {
    if (!sleutel) return melding('📷', 'Scan de QR-code', 'Richt je camera op de code op het grote scherm.');
    backend = await maakBackend();
    if (await backend.status(sleutel) !== 'ok') { localStorage.removeItem('gz-sleutel'); return melding('🔑', 'Code werkt niet meer', 'Scan de QR-code op het grote scherm opnieuw.'); }
    await laadProfielen();
    if (!profielen.has(mijnId)) { mijnId = null; return kiesProfiel(); }
    await verbind();
  } catch (e) { melding('📡', 'Geen verbinding', e.message, h('button', { class: 'knop', onclick: () => location.reload() }, 'Opnieuw')); }
})();
