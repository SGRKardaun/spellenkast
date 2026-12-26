// De spellenkast op het grote scherm: spelers verzamelen, samen een spel kiezen, spel openen.
import './polyfills.js';
import { maakBackend, LOKAAL } from './backend.js';
import { $, h, avatar, geluid, wacht, isTv } from './gedeeld.js';
import { SPELLEN, spelVan } from '../spellen/index.js';
import qrcode from 'qrcode-generator';

const app = $('#app'), terug = $('#terug');
const MAX = 10;
const KLEUREN = ['#ff5d8f', '#4cc9f0', '#ffd166', '#7ae582', '#b388ff', '#ff9f43', '#2ec4b6', '#f28482', '#a0c4ff', '#d4e157'];
const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schrijf = (k, v) => localStorage.setItem(k, JSON.stringify(v));

// Gezinscode en kamer delen we met ganzenbord (zelfde adres), dus één keer invoeren is genoeg.
let sleutel = localStorage.getItem('gz-sleutel') ?? '';
let kamer = localStorage.getItem('gz-kamer');
if (!kamer) {
  const t = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  kamer = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => t[b % t.length]).join('');
  localStorage.setItem('gz-kamer', kamer);
}
let kast = lees('sk-kast', { spelers: [], spel: null, keuze: null, stemmen: {}, staat: null });
if (kast.spel && !spelVan(kast.spel)) kast.spel = null;
let backend, kanaal, profielen = new Map(), bezig = null;   // bezig = het geopende spel

const bewaar = () => schrijf('sk-kast', kast);
const gekozen = () => {
  if (kast.keuze) return kast.keuze;
  const tel = {};
  for (const id of Object.values(kast.stemmen)) tel[id] = (tel[id] ?? 0) + 1;
  return Object.keys(tel).sort((a, b) => tel[b] - tel[a])[0] ?? null;
};
const telFout = spel => !kast.spelers.length ? 'Er doet nog niemand mee' : kast.spelers.length < spel.min ? `Vanaf ${spel.min} spelers` : kast.spelers.length > spel.max ? `Tot ${spel.max} spelers` : null;

// ---------------------------------------------------------------- opstarten
function fout(tekst, e) {
  console.error(e);
  app.replaceChildren(h('div', { class: 'midden kaart' }, h('h1', {}, tekst), h('p', { class: 'klein' }, String(e?.message ?? '')),
    h('button', { class: 'knop', onclick: () => location.reload() }, 'Opnieuw proberen')));
}
function vraagSleutel(nieuw) {
  const invoer = h('input', { type: 'password', placeholder: 'Gezinscode', autocomplete: 'off' }), melding = h('p', { class: 'melding' });
  app.replaceChildren(h('form', { class: 'midden kaart', onsubmit: async e => {
    e.preventDefault();
    const code = invoer.value.trim();
    if (code.length < 8) { melding.textContent = 'Gebruik minstens 8 tekens.'; return; }
    try {
      if (nieuw) await backend.instellen(code);
      if (await backend.status(code) !== 'ok') { melding.textContent = 'Die code klopt niet.'; return; }
      sleutel = code; localStorage.setItem('gz-sleutel', code); await verbind();
    } catch (err) { melding.textContent = err.message; }
  } }, h('div', { class: 'groot-emoji' }, '🕹️'), h('h1', {}, 'Spellenkast'),
    h('p', {}, nieuw ? 'Kies een gezinscode. Telefoons krijgen die vanzelf via de QR-code.' : 'Typ jullie gezinscode. Dat is dezelfde als bij Ganzenbord.'),
    invoer, melding, h('button', { class: 'knop groot' }, 'Verder')));
  invoer.focus();
}
async function laadProfielen() { profielen = new Map((await backend.profielen(sleutel)).map(p => [p.id, p])); }

async function verbind() {
  await laadProfielen();
  kanaal = backend.kanaal(kamer);
  kanaal.op('hallo', stuur);
  kanaal.op('meedoen', async ({ id }) => {
    if (!profielen.has(id)) await laadProfielen().catch(() => {});
    if (profielen.has(id)) voegToe(profielen.get(id), false);
    stuur();
  });
  kanaal.op('verlaat', ({ id }) => verwijder(id));
  kanaal.op('profiel', async () => {
    await laadProfielen().catch(() => {});
    kast.spelers.forEach(p => (p.naam = profielen.get(p.id)?.naam ?? p.naam));
    ververs();
  });
  kanaal.op('stem', ({ id, spel }) => {
    if (kast.spel || !spelVan(spel) || !kast.spelers.some(p => p.id === id)) return;
    kast.stemmen[id] = spel; kast.keuze = null; geluid.plop(); ververs();
  });
  kanaal.op('open', ({ id, spel }) => { if (!kast.spel && spel === gekozen() && kast.spelers.some(p => p.id === id)) open(spel); });
  kanaal.op('kast', ({ id }) => { if (kast.spelers.some(p => p.id === id)) naarKast(); });
  kanaal.op('spel', ({ id, soort, data }) => { if (kast.spelers.some(p => p.id === id)) bezig?.bericht?.(soort, data ?? {}, id); });
  await kanaal.klaar;
  houdWakker();
  if (kast.spel) hervat();
  ververs();
  leegWachtrij();
}
function houdWakker() {
  const vraag = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
  vraag();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') vraag(); });
}

// ---------------------------------------------------------------- spelers
function voegToe(p, gast) {
  const al = kast.spelers.find(x => x.id === p.id);
  if (al) { if (al.gast && !gast) { al.gast = false; ververs(); } return; }
  if (kast.spelers.length >= MAX) return;
  const bezet = kast.spelers.map(x => x.kleur);
  kast.spelers.push({ id: p.id, naam: p.naam, kleur: KLEUREN.find(k => !bezet.includes(k)), gast });
  geluid.plop();
  bezig?.spelersGewijzigd?.();
  ververs();
}
function verwijder(id) {
  kast.spelers = kast.spelers.filter(p => p.id !== id);
  delete kast.stemmen[id];
  bezig?.spelersGewijzigd?.();
  ververs();
}
function kiesGast() {
  const over = [...profielen.values()].filter(p => !kast.spelers.some(s => s.id === p.id));
  const naam = h('input', { placeholder: 'Naam', maxlength: 24 }), sluit = () => dlg.remove();
  const dlg = h('div', { class: 'dialoog', onclick: e => e.target === dlg && sluit() }, h('div', { class: 'kaart' },
    h('h2', {}, 'Wie speelt mee zonder telefoon?'), h('p', { class: 'klein' }, 'Handig voor kinderen: zij lenen op hun beurt een telefoon.'),
    over.length > 0 && h('div', { class: 'profiel-raster' }, over.map(p => h('button', { class: 'profiel-knop', onclick: () => { voegToe(p, true); sluit(); } }, avatar(p, '#b388ff', 'l'), h('span', {}, p.naam)))),
    h('form', { class: 'nieuw-rij', onsubmit: async e => {
      e.preventDefault();
      if (!naam.value.trim()) return;
      try { const p = await backend.bewaarProfiel(sleutel, { naam: naam.value.trim() }); profielen.set(p.id, p); voegToe(p, true); sluit(); }
      catch (err) { naam.value = ''; naam.placeholder = err.message; }
    } }, naam, h('button', { class: 'knop' }, 'Toevoegen')),
    h('button', { class: 'knop zacht', onclick: sluit }, 'Annuleren')));
  document.body.append(dlg);
}

// ---------------------------------------------------------------- spel openen en sluiten
function open(id, bordId) {
  const spel = spelVan(id);
  if (!spel || telFout(spel)) return;
  geluid.ontgrendel(); geluid.toverij();
  kast.spel = id; kast.staat = null;
  kast.bord = spel.extern ? (spel.extern.borden.find(b => b.id === bordId) ?? spel.extern.borden.find(b => !!b.tv === isTv)).id : null;
  hervat(); ververs();
}
function hervat() {
  const spel = spelVan(kast.spel);
  if (spel.extern) {
    const bord = spel.extern.borden.find(b => b.id === kast.bord) ?? spel.extern.borden[0];
    const raam = h('iframe', { class: 'extern', src: bord.url + (LOKAAL ? '?lokaal' : ''), allow: 'fullscreen; autoplay; screen-wake-lock; accelerometer; gyroscope' });
    // De startpagina-knop in het spel zelf brengt je terug naar de kast.
    raam.addEventListener('load', () => { try { if (/\/(index\.html)?$/.test(raam.contentWindow.location.pathname)) naarKast(); } catch {} });
    bezig = { raam, stop() { raam.remove(); } };
    return;
  }
  bezig = spel.maakTv({
    get staat() { return kast.staat; }, set staat(v) { kast.staat = v; },
    spelers: () => kast.spelers, profiel: id => profielen.get(id) ?? kast.spelers.find(p => p.id === id),
    bewaar, ververs, naarKast,
    klaar: r => bewaarPotje({ ...r, spel: spel.id, geeindigd: new Date().toISOString() }),
  });
}
function naarKast() {
  if (!kast.spel) return;
  bezig?.stop?.(); bezig = null;
  kast.spel = null; kast.staat = null; kast.stemmen = {}; kast.keuze = null;
  laadProfielen().catch(() => {}).then(ververs);
  ververs();
}
function vraagTerug() {
  if (['opzet', 'einde'].includes(kast.staat?.fase)) return naarKast();
  const sluit = () => dlg.remove();
  const dlg = h('div', { class: 'dialoog' }, h('div', { class: 'kaart' }, h('h2', {}, 'Terug naar de spellenkast?'), h('p', {}, 'Dit potje stopt dan en telt niet mee.'),
    h('button', { class: 'knop', onclick: () => { sluit(); naarKast(); } }, 'Naar de spellenkast'), h('button', { class: 'knop zacht', onclick: sluit }, 'Doorspelen')));
  document.body.append(dlg); dlg.querySelector('button').focus();
}
terug.onclick = vraagTerug;

// ---------------------------------------------------------------- scores
// Lukt opslaan online niet, dan blijft het potje hier wachten tot het wel lukt.
async function bewaarPotje(p) { schrijf('sk-wachtrij', [...lees('sk-wachtrij', []), p]); await leegWachtrij(); }
let leegt = false;
async function leegWachtrij() {
  if (leegt) return;
  leegt = true;
  try {
    for (let rij = lees('sk-wachtrij', []); rij.length; rij = lees('sk-wachtrij', [])) {
      await backend.bewaarPotje(sleutel, rij[0]);
      schrijf('sk-wachtrij', lees('sk-wachtrij', []).slice(1));
    }
  } catch (e) { console.warn('Score blijft op dit scherm bewaard:', e.message); }
  leegt = false;
}
async function eregalerij() {
  const [online] = await Promise.all([backend.potjes(sleutel).catch(() => []), laadProfielen().catch(() => {})]);
  const wacht = lees('sk-wachtrij', []).filter(p => !online.some(o => o.id === p.id));
  const tel = new Map([...profielen.values()].map(p => [p.id, { p, per: { ganzenbord: p.gewonnen ?? 0 }, gespeeld: p.gespeeld ?? 0 }]));
  for (const potje of [...online, ...wacht]) for (const s of potje.spelers ?? []) {
    const t = tel.get(s.id);
    if (!t) continue;
    t.gespeeld++;
    if (s.gewonnen) t.per[potje.spel] = (t.per[potje.spel] ?? 0) + 1;
  }
  const rijen = [...tel.values()].filter(t => t.gespeeld).map(t => ({ ...t, som: Object.values(t.per).reduce((a, b) => a + b, 0) })).sort((a, b) => b.som - a.som || a.gespeeld - b.gespeeld);
  const sluit = () => dlg.remove();
  const dlg = h('div', { class: 'dialoog', onclick: e => e.target === dlg && sluit() }, h('div', { class: 'kaart ere' }, h('h2', {}, '🏆 Eregalerij'),
    rijen.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Speler'), SPELLEN.map(s => h('th', {}, `${s.emoji} ${s.naam}`)), h('th', {}, 'Gewonnen'), h('th', {}, 'Gespeeld'))),
      h('tbody', {}, rijen.map(r => h('tr', {}, h('td', {}, avatar(r.p, '#b388ff', 's')), h('td', {}, r.p.naam), SPELLEN.map(s => h('td', {}, String(r.per[s.id] ?? 0))), h('td', {}, h('b', {}, String(r.som))), h('td', {}, String(r.gespeeld))))))
      : h('p', {}, 'Nog geen potjes gespeeld.'),
    h('button', { class: 'knop', onclick: sluit }, 'Sluiten')));
  document.body.append(dlg); dlg.querySelector('button').focus();
}

// ---------------------------------------------------------------- weergave
function ververs() { bewaar(); render(); stuur(); }
function stuur() {
  if (!kanaal) return;
  kanaal.stuur('staat', { spelers: kast.spelers, stemmen: kast.stemmen, keuze: gekozen(), spel: kast.spel, max: MAX, s: bezig?.voorTelefoon?.() ?? null });
}
const telefoonUrl = () => `${location.href.replace(/[^/]*([?#].*)?$/, '')}telefoon.html${LOKAAL ? '?lokaal' : ''}#k=${encodeURIComponent(sleutel)}&r=${kamer}`;
function qr() {
  const q = qrcode(0, 'M'); q.addData(telefoonUrl()); q.make();
  const d = h('div', { class: 'qr' }); d.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return d;
}
const kanVolledig = () => document.documentElement.requestFullscreen && !matchMedia('(display-mode: fullscreen)').matches;

function render() {
  terug.hidden = !kast.spel;
  document.body.dataset.spel = kast.spel ?? '';
  if (bezig?.raam) { if (!bezig.raam.isConnected) app.replaceChildren(bezig.raam); return; }
  if (bezig) { const n = bezig.render(); if (app.childNodes.length !== 1 || app.firstChild !== n) app.replaceChildren(n); return; }   // zelfde element laten staan, dan lopen animaties door
  const keuze = gekozen(), spel = keuze && spelVan(keuze), probleem = spel && telFout(spel);
  app.replaceChildren(h('div', { class: 'kast' },
    h('header', {}, h('h1', {}, 'Spellenkast'), h('div', { class: 'knoppen' },
      h('button', { class: 'knop zacht', onclick: eregalerij }, '🏆 Eregalerij'),
      kanVolledig() && h('button', { class: 'knop zacht', onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}) }, '⛶ Volledig scherm'))),
    h('aside', { class: 'kaart mee' }, qr(), h('strong', {}, 'Scan om mee te doen'),
      LOKAAL && h('a', { class: 'klein link', href: telefoonUrl(), target: '_blank' }, 'Testmodus: open een telefoon ↗')),
    h('section', { class: 'plank' + (SPELLEN.length > 3 ? ' vol' : '') }, SPELLEN.map(s => h('button', { class: 'spel' + (s.id === keuze ? ' gekozen' : ''), style: { '--kleur': s.kleur }, onclick: () => { kast.keuze = s.id; geluid.ontgrendel(); ververs(); } },
      h('span', { class: 'spel-emoji' }, s.emoji), h('strong', {}, s.naam), h('span', {}, s.uitleg), h('span', { class: 'klein' }, `${s.min}–${s.max} spelers, ${s.duur}`),
      h('span', { class: 'stemmen' }, kast.spelers.filter(p => kast.stemmen[p.id] === s.id).map(p => avatar(profielen.get(p.id) ?? p, p.kleur, 's')))))),
    h('footer', { class: 'kaart' },
      h('div', { class: 'wie' }, kast.spelers.map(p => h('div', { class: 'speler' }, avatar(profielen.get(p.id) ?? p, p.kleur, 'l'), h('span', {}, p.naam),
        h('button', { class: 'weg', title: `${p.naam} verwijderen`, onclick: () => verwijder(p.id) }, '×'))),
        kast.spelers.length < MAX && h('button', { class: 'speler erbij', onclick: kiesGast }, h('b', {}, '+'), h('span', {}, 'Zonder telefoon'))),
      h('div', { class: 'knoppen' }, !spel ? h('p', {}, kast.spelers.length ? 'Kies een spel, hier of op je telefoon.' : 'Scan de code en kies samen een spel.')
        : probleem ? h('p', {}, `${spel.naam}: ${probleem.toLowerCase()}.`)
        : spel.extern ? spel.extern.borden.map((b, i) => h('button', { class: 'knop groot' + (i ? ' zacht' : ''), onclick: () => open(spel.id, b.id) }, b.naam))
        : h('button', { class: 'knop groot', onclick: () => open(spel.id) }, `Start ${spel.naam}`)))));
}
for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => geluid.ontgrendel(), { once: true });

(async () => {
  try {
    backend = await maakBackend();
    window.__skGestart = true;
    const st = await backend.status(sleutel);
    if (st === 'ok') await verbind(); else vraagSleutel(st === 'nieuw');
  } catch (e) { fout('De spellenkast kan geen verbinding maken.', e); }
})();
