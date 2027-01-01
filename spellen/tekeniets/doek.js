// Het tekenvel: penselen, vormen, vullen, knippen, zoomen en ongedaan maken.
import { h } from '../../js/gedeeld.js';
export const B = 960, H = 1200;            // vast formaat, zodat elke telefoon hetzelfde vel heeft
const MAX_TEKENS = 200000;                 // de live-verbinding laat 256 KB per bericht door
const MAX_STAPPEN = 40, MAX_BYTES = 120e6; // geheugen voor ongedaan maken

const PENSELEN = ['potlood', 'stift', 'kwast', 'marker', 'krijt', 'spuit', 'neon', 'regenboog', 'gum'];
const TIK = ['vul', 'pipet', 'tekst'];
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const klem = (x, a, b) => Math.max(a, Math.min(b, x));

/** o = { gereedschap, vorm, gevuld, kleur, dikte, dekking, spiegel }: leest het doek live uit. */
export function maakDoek(o, { bijWijziging, bijKleur, vraagTekst, bijZoom }) {
  const hoofd = h('canvas', { width: B, height: H }), laag = h('canvas', { width: B, height: H, class: 'ti-laag' });
  const papier = h('div', { class: 'ti-papier' }, hoofd, laag), el = h('div', { class: 'ti-vlak' }, papier);
  const c = hoofd.getContext('2d', { willReadFrequently: true }), l = laag.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, B, H);
  let slot = false, terug = [], vooruit = [], zoom = 1, zx = 0, zy = 0, zweef = null;

  // ---------- passend maken en zoomen ----------
  const pas = () => {
    const r = el.getBoundingClientRect(), k = Math.min(r.width / B, r.height / H);
    if (!k) return;
    papier.style.width = B * k + 'px'; papier.style.height = H * k + 'px';
    zetZoom();
  };
  const zetZoom = () => {
    const mx = papier.offsetWidth * (zoom - 1) / 2, my = papier.offsetHeight * (zoom - 1) / 2;
    zx = klem(zx, -mx, mx); zy = klem(zy, -my, my);
    papier.style.transform = zoom > 1 ? `translate(${zx}px,${zy}px) scale(${zoom})` : '';
    bijZoom(zoom);
  };
  const kijker = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(pas);
  if (kijker) kijker.observe(el); else { window.addEventListener('resize', pas); setTimeout(pas, 50); }
  const punt = e => { const r = hoofd.getBoundingClientRect(); return { x: (e.clientX - r.left) * B / r.width, y: (e.clientY - r.top) * H / r.height, druk: e.pointerType === 'pen' ? e.pressure : 0 }; };

  // ---------- geschiedenis: bewaar alleen het stukje dat verandert ----------
  function wijzig([x0, y0, x1, y1], doe) {
    const x = klem(Math.floor(x0), 0, B), y = klem(Math.floor(y0), 0, H), b = klem(Math.ceil(x1), 0, B) - x, hh = klem(Math.ceil(y1), 0, H) - y;
    if (b <= 0 || hh <= 0) return;
    const voor = c.getImageData(x, y, b, hh);
    c.save(); doe(); c.restore();
    terug.push({ x, y, voor, na: c.getImageData(x, y, b, hh) });
    vooruit = [];
    let som = 0;
    for (let i = terug.length - 1; i >= 0; i--) { som += terug[i].voor.data.length * 2; if (i < terug.length - 1 && (som > MAX_BYTES || terug.length - i > MAX_STAPPEN)) { terug = terug.slice(i + 1); break; } }
    bijWijziging();
  }
  const stap = (van, naar, welk) => { const s = van.pop(); if (!s) return; c.putImageData(s[welk], s.x, s.y); naar.push(s); bijWijziging(); };

  // ---------- penselen ----------
  const beide = f => { f(); if (o.spiegel) { l.save(); l.translate(B, 0); l.scale(-1, 1); f(); l.restore(); } };
  const leegLaag = () => l.clearRect(0, 0, B, H);
  const wolk = (p, straal, n, maat) => beide(() => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = straal * Math.sqrt(Math.random()); l.fillRect(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, maat, maat); } });
  const langs = (a, b, stapje, f) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / stapje)); for (let i = 1; i <= n; i++) f({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }, i / n); };
  let haal = null;   // de lijn die je nu trekt
  function beginHaal(p) {
    const g = o.gereedschap;
    haal = { g, pts: [p], dik: o.dikte, tint: Math.random() * 360, box: [p.x, p.y, p.x, p.y], ruim: o.dikte * (g === 'neon' ? 2 : 1) + 6 };
    leegLaag();
    laag.style.opacity = g === 'gum' ? 1 : g === 'marker' ? o.dekking * .45 : o.dekking;
    laag.style.mixBlendMode = g === 'marker' ? 'multiply' : 'normal';
    l.lineCap = l.lineJoin = 'round';
    l.strokeStyle = l.fillStyle = g === 'gum' ? '#ffffff' : o.kleur;
    l.lineWidth = g === 'marker' ? o.dikte * 1.6 : o.dikte;
    if (g === 'marker') haal.ruim = o.dikte + 6;
    if (g === 'neon') return tekenNeon();
    if (g === 'spuit') { spuit(); haal.klok = setInterval(spuit, 30); return; }
    if (g === 'potlood') return stempelPotlood(p);
    if (g === 'krijt') return wolk(p, o.dikte / 2, 8 + o.dikte * .7, 3);
    if (g === 'regenboog') l.fillStyle = `hsl(${haal.tint},95%,55%)`;
    beide(() => { l.beginPath(); l.arc(p.x, p.y, l.lineWidth / 2, 0, 7); l.fill(); });
  }
  const spuit = () => { const p = haal.pts[haal.pts.length - 1]; wolk(p, o.dikte, 10 + o.dikte * .6, 2.5); };
  function stempelPotlood(p) {
    const r = Math.max(1.2, haal.dik * .22);
    l.globalAlpha = .45;
    beide(() => { l.beginPath(); l.arc(p.x + (Math.random() - .5) * r, p.y + (Math.random() - .5) * r, r * (.7 + Math.random() * .5), 0, 7); l.fill(); });
    l.globalAlpha = 1;
  }
  function tekenNeon() {
    leegLaag();
    const pad = new Path2D(), [a, ...rest] = haal.pts;
    pad.moveTo(a.x, a.y);
    if (!rest.length) pad.lineTo(a.x + .1, a.y);
    rest.forEach((p, i) => { const q = rest[i + 1]; if (q) pad.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2); else pad.lineTo(p.x, p.y); });
    beide(() => {
      for (const [maat, alfa] of [[3.2, .12], [2.4, .18], [1.7, .3], [1, 1]]) { l.globalAlpha = alfa; l.strokeStyle = o.kleur; l.lineWidth = o.dikte * maat; l.stroke(pad); }
      l.strokeStyle = '#fff'; l.globalAlpha = .9; l.lineWidth = o.dikte * .35; l.stroke(pad); l.globalAlpha = 1;
    });
  }
  function verderHaal(p) {
    const k = haal, n = k.pts.length, a = k.pts[n - 1], z = k.pts[n - 2];
    const d = Math.hypot(p.x - a.x, p.y - a.y);
    if (d < 1.5) return;
    k.pts.push(p);
    k.box = [Math.min(k.box[0], p.x), Math.min(k.box[1], p.y), Math.max(k.box[2], p.x), Math.max(k.box[3], p.y)];
    if (k.g === 'neon') return tekenNeon();
    if (k.g === 'spuit') return langs(a, p, o.dikte / 2, q => wolk(q, o.dikte, 5 + o.dikte * .3, 2.5));
    if (k.g === 'potlood') return langs(a, p, 1.6, stempelPotlood);
    if (k.g === 'krijt') return langs(a, p, Math.max(2, o.dikte / 6), q => wolk(q, o.dikte / 2, 3 + o.dikte * .2, 3));
    // Vloeiend: teken van midden naar midden met het vorige punt als bocht.
    const van = z ? { x: (z.x + a.x) / 2, y: (z.y + a.y) / 2 } : a, naar = { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2 };
    if (k.g === 'kwast') {
      const doel = o.dikte * (p.druk ? .25 + p.druk * 1.2 : klem(1.25 - d / 70, .3, 1.15)), was = k.dik;
      k.dik = was + (doel - was) * .25;
      return langs(van, naar, 1.5, (q, t) => beide(() => { l.beginPath(); l.arc(q.x, q.y, (was + (k.dik - was) * t) / 2, 0, 7); l.fill(); }));
    }
    if (k.g === 'regenboog') { k.tint += d * .6; l.strokeStyle = `hsl(${k.tint % 360},95%,55%)`; }
    beide(() => { l.beginPath(); l.moveTo(van.x, van.y); l.quadraticCurveTo(a.x, a.y, naar.x, naar.y); l.stroke(); });
  }
  const spiegelBox = ([a, b, x, d]) => (o.spiegel ? [Math.min(a, B - x), b, Math.max(x, B - a), d] : [a, b, x, d]);
  function legVast(box, ruim) {
    const alfa = +laag.style.opacity, mix = laag.style.mixBlendMode;
    wijzig(spiegelBox([box[0] - ruim, box[1] - ruim, box[2] + ruim, box[3] + ruim]), () => { c.globalAlpha = alfa; c.globalCompositeOperation = mix === 'multiply' ? 'multiply' : 'source-over'; c.drawImage(laag, 0, 0); });
    leegLaag();
  }
  function eindHaal(houden) {
    if (!haal) return;
    clearInterval(haal.klok);
    const k = haal;
    if (houden) {
      // Het laatste halve stukje tot aan de vinger.
      if (['stift', 'marker', 'gum', 'regenboog'].includes(k.g) && k.pts.length > 1) { const p = k.pts[k.pts.length - 1], a = k.pts[k.pts.length - 2]; beide(() => { l.beginPath(); l.moveTo((a.x + p.x) / 2, (a.y + p.y) / 2); l.lineTo(p.x, p.y); l.stroke(); }); }
      legVast(k.box, k.ruim);
    } else leegLaag();
    haal = null;
  }

  // ---------- vormen ----------
  let vorm = null;
  function tekenVorm() {
    const { a, b } = vorm, dx = b.x - a.x, dy = b.y - a.y, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, p = new Path2D(), soort = o.vorm;
    const veel = lijst => { lijst.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y)); p.closePath(); };
    if (soort === 'lijn' || soort === 'pijl') {
      p.moveTo(a.x, a.y); p.lineTo(b.x, b.y);
      if (soort === 'pijl') { const r = Math.atan2(dy, dx), n = Math.max(24, o.dikte * 2.5); for (const s of [2.6, -2.6]) { p.moveTo(b.x, b.y); p.lineTo(b.x + Math.cos(r + s) * n, b.y + Math.sin(r + s) * n); } }
    } else if (soort === 'rechthoek') p.rect(a.x, a.y, dx, dy);
    else if (soort === 'ovaal') p.ellipse(mx, my, Math.abs(dx / 2), Math.abs(dy / 2), 0, 0, 7);
    else if (soort === 'driehoek') veel([[mx, a.y], [b.x, b.y], [a.x, b.y]]);
    else if (soort === 'ster') veel(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .42 : 1, h2 = i * Math.PI / 5 - Math.PI / 2; return [mx + Math.cos(h2) * dx / 2 * r, my + Math.sin(h2) * dy / 2 * r]; }));
    else { const u = (x, y) => [a.x + dx * x, a.y + dy * y]; p.moveTo(...u(.5, .28)); p.bezierCurveTo(...u(.5, 0), ...u(0, 0), ...u(0, .36)); p.bezierCurveTo(...u(0, .65), ...u(.35, .8), ...u(.5, 1)); p.bezierCurveTo(...u(.65, .8), ...u(1, .65), ...u(1, .36)); p.bezierCurveTo(...u(1, 0), ...u(.5, 0), ...u(.5, .28)); p.closePath(); }
    leegLaag();
    laag.style.opacity = o.dekking; laag.style.mixBlendMode = 'normal';
    l.strokeStyle = l.fillStyle = o.kleur; l.lineWidth = o.dikte; l.lineCap = l.lineJoin = 'round';
    beide(() => { if (o.gevuld && soort !== 'lijn' && soort !== 'pijl') l.fill(p); l.stroke(p); });
  }
  function eindVorm(houden) {
    if (!vorm) return;
    const { a, b } = vorm; vorm = null;
    if (houden && Math.hypot(a.x - b.x, a.y - b.y) > 4) legVast([Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y)], o.dikte * 3 + 30); else leegLaag();
  }

  // ---------- vullen, pipet en tekst ----------
  function vul(p) {
    const x0 = Math.floor(p.x), y0 = Math.floor(p.y);
    if (x0 < 0 || y0 < 0 || x0 >= B || y0 >= H) return;
    const beeld = c.getImageData(0, 0, B, H), d = beeld.data, s = (y0 * B + x0) * 4, [r, g, b] = [d[s], d[s + 1], d[s + 2]], nieuw = rgb(o.kleur);
    const zelfde = i => { const j = i * 4; return Math.abs(d[j] - r) + Math.abs(d[j + 1] - g) + Math.abs(d[j + 2] - b) < 90; };
    const masker = new Uint8Array(B * H), rij = [y0 * B + x0];
    let x1 = x0, x2 = x0, y1 = y0, y2 = y0;
    while (rij.length) {
      let i = rij.pop();
      if (masker[i]) continue;
      const y = Math.floor(i / B), begin = y * B, eind = begin + B - 1;
      while (i > begin && !masker[i - 1] && zelfde(i - 1)) i--;
      let op = false, neer = false;
      if (i - begin < x1) x1 = i - begin;
      if (y < y1) y1 = y; if (y > y2) y2 = y;
      for (; i <= eind && !masker[i] && zelfde(i); i++) {
        masker[i] = 1;
        if (y > 0) { const v = !masker[i - B] && zelfde(i - B); if (v && !op) rij.push(i - B); op = v; }
        if (y < H - 1) { const v = !masker[i + B] && zelfde(i + B); if (v && !neer) rij.push(i + B); neer = v; }
      }
      if (i - 1 - begin > x2) x2 = i - 1 - begin;
    }
    // Eén puntje ruimer, dan blijft er geen wit randje langs de lijnen.
    const a = o.dekking, zet = j => { for (let k = 0; k < 3; k++) d[j + k] = d[j + k] * (1 - a) + nieuw[k] * a; };
    x1 = Math.max(0, x1 - 1); y1 = Math.max(0, y1 - 1); x2 = Math.min(B - 1, x2 + 1); y2 = Math.min(H - 1, y2 + 1);
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) { const i = y * B + x; if (masker[i] || (x && masker[i - 1]) || (x < B - 1 && masker[i + 1]) || (y && masker[i - B]) || (y < H - 1 && masker[i + B])) zet(i * 4); }
    wijzig([x1, y1, x2 + 1, y2 + 1], () => c.putImageData(beeld, 0, 0));
  }
  function pipet(p) {
    if (p.x < 0 || p.y < 0 || p.x >= B || p.y >= H) return;
    bijKleur('#' + [...c.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''));
  }
  async function tekst(p) {
    const t = await vraagTekst();
    if (!t || slot) return;
    let maat = Math.max(36, o.dikte * 2.4);
    const letter = () => (c.font = `700 ${maat}px Fredoka, system-ui, sans-serif`);
    c.save(); letter(); while (c.measureText(t).width > B - 30 && maat > 14) { maat *= .92; letter(); }
    const w = c.measureText(t).width; c.restore();
    const x = klem(p.x, w / 2 + 10, B - w / 2 - 10), y = klem(p.y, maat / 2, H - maat / 2);
    wijzig([x - w / 2 - 10, y - maat, x + w / 2 + 10, y + maat], () => { letter(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.kleur; c.globalAlpha = o.dekking; c.fillText(t, x, y); });
  }

  // ---------- knippen en verplaatsen ----------
  let kader = null;
  const streep = (x, y, b, hh) => { l.save(); l.lineWidth = 3; l.setLineDash([12, 8]); l.strokeStyle = '#fff'; l.strokeRect(x, y, b, hh); l.lineDashOffset = 10; l.strokeStyle = '#2b1863'; l.strokeRect(x, y, b, hh); l.restore(); };
  const toonZweef = () => { leegLaag(); laag.style.opacity = 1; laag.style.mixBlendMode = 'normal'; l.drawImage(zweef.stuk, zweef.x, zweef.y); streep(zweef.x, zweef.y, zweef.b, zweef.h); };
  function pakOp() {
    const { a, b } = kader; kader = null; leegLaag();
    const x = Math.round(klem(Math.min(a.x, b.x), 0, B)), y = Math.round(klem(Math.min(a.y, b.y), 0, H)), br = Math.round(klem(Math.max(a.x, b.x), 0, B)) - x, ho = Math.round(klem(Math.max(a.y, b.y), 0, H)) - y;
    if (br < 12 || ho < 12) return;
    const stuk = h('canvas', { width: br, height: ho }), beeld = c.getImageData(x, y, br, ho), d = beeld.data;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 250 && d[i + 1] > 250 && d[i + 2] > 250) d[i + 3] = 0;   // wit papier blijft liggen
    stuk.getContext('2d').putImageData(beeld, 0, 0);
    zweef = { stuk, x, y, b: br, h: ho, x0: x, y0: y, gat: c.getImageData(x, y, br, ho) };
    c.fillStyle = '#fff'; c.fillRect(x, y, br, ho);
    toonZweef();
  }
  /** Legt een opgepakt stuk neer waar het nu hangt. */
  function land() {
    if (!zweef) return;
    const z = zweef; zweef = null; leegLaag();
    c.putImageData(z.gat, z.x0, z.y0);
    if (z.x === z.x0 && z.y === z.y0) return;
    wijzig([Math.min(z.x, z.x0), Math.min(z.y, z.y0), Math.max(z.x, z.x0) + z.b, Math.max(z.y, z.y0) + z.h], () => { c.fillStyle = '#fff'; c.fillRect(z.x0, z.y0, z.b, z.h); c.drawImage(z.stuk, z.x, z.y); });
  }

  // ---------- vingers ----------
  const vingers = new Map();
  let knijp = null, tik = null, sleep = null, start = 0, pen = false;
  function begin(e) {
    const p = punt(e), g = o.gereedschap;
    start = performance.now();
    if (TIK.includes(g)) { tik = p; return; }
    if (g === 'vorm') { vorm = { a: p, b: p }; return; }
    if (g === 'knip') {
      if (zweef && p.x >= zweef.x && p.x <= zweef.x + zweef.b && p.y >= zweef.y && p.y <= zweef.y + zweef.h) { sleep = { x: p.x - zweef.x, y: p.y - zweef.y }; return; }
      land(); kader = { a: p, b: p }; return;
    }
    if (PENSELEN.includes(g)) beginHaal(p);
  }
  function breekAf(houden) { eindHaal(houden); eindVorm(houden); tik = null; sleep = null; if (kader) { kader = null; leegLaag(); } }
  el.addEventListener('pointerdown', e => {
    if (slot || (e.button ?? 0) > 0) return;
    e.preventDefault();
    if (e.pointerType === 'pen') { pen = true; if (vingers.size) { breekAf(false); vingers.clear(); knijp = null; } }
    else if (pen && vingers.size) return;   // hand op het scherm terwijl de pen tekent
    try { el.setPointerCapture(e.pointerId); } catch {}
    vingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (vingers.size === 1) { pen = e.pointerType === 'pen'; return begin(e); }
    if (vingers.size === 2) { breekAf(performance.now() - start > 300); const [a, b] = [...vingers.values()]; knijp = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, zx, zy }; }
  });
  el.addEventListener('pointermove', e => {
    const v = vingers.get(e.pointerId);
    if (!v) return;
    v.x = e.clientX; v.y = e.clientY;
    if (knijp) {
      if (vingers.size < 2) return;
      const [a, b] = [...vingers.values()], r = el.getBoundingClientRect(), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoom = klem(knijp.zoom * Math.hypot(a.x - b.x, a.y - b.y) / knijp.d, 1, 8);
      // Het punt tussen je vingers blijft op zijn plek.
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, f = zoom / knijp.zoom;
      zx = mx - cx - (knijp.mx - cx - knijp.zx) * f; zy = my - cy - (knijp.my - cy - knijp.zy) * f;
      return zetZoom();
    }
    if (haal) { const alle = e.getCoalescedEvents?.() ?? []; (alle.length ? alle : [e]).forEach(x => verderHaal(punt(x))); }
    else if (vorm) { vorm.b = punt(e); tekenVorm(); }
    else if (sleep) { const p = punt(e); zweef.x = Math.round(p.x - sleep.x); zweef.y = Math.round(p.y - sleep.y); toonZweef(); }
    else if (kader) { kader.b = punt(e); leegLaag(); laag.style.opacity = 1; laag.style.mixBlendMode = 'normal'; streep(kader.a.x, kader.a.y, kader.b.x - kader.a.x, kader.b.y - kader.a.y); }
  });
  const los = e => {
    if (!vingers.delete(e.pointerId)) return;
    if (knijp) { if (!vingers.size) knijp = null; return; }
    eindHaal(true); eindVorm(true); sleep = null;
    if (kader) pakOp();
    if (tik) { const p = tik; tik = null; if (e.type === 'pointerup') ({ vul, pipet, tekst })[o.gereedschap]?.(p); }
  };
  el.addEventListener('pointerup', los);
  el.addEventListener('pointercancel', los);

  const klaarMetBezig = () => { breekAf(true); vingers.clear(); knijp = null; land(); };
  return {
    el, land,
    undo() { if (zweef) { const z = zweef; zweef = null; leegLaag(); c.putImageData(z.gat, z.x0, z.y0); return; } stap(terug, vooruit, 'voor'); },
    redo() { land(); stap(vooruit, terug, 'na'); },
    kan: () => ({ undo: terug.length > 0, redo: vooruit.length > 0 }),
    wis() { land(); wijzig([0, 0, B, H], () => { c.fillStyle = '#fff'; c.fillRect(0, 0, B, H); }); },
    zoomUit() { zoom = 1; zx = zy = 0; zetZoom(); },
    zetSlot(dicht) { if (dicht && !slot) klaarMetBezig(); slot = dicht; },
    /** JPEG van hooguit 720×900: past altijd door de live-verbinding en is licht voor de tv. */
    exporteer() {
      klaarMetBezig();
      for (const [schaal, kwaliteit] of [[.75, .85], [.75, .7], [.75, .5], [.6, .5], [.45, .45]]) {
        let bron = hoofd;
        if (schaal < 1) { bron = h('canvas', { width: Math.round(B * schaal), height: Math.round(H * schaal) }); const k = bron.getContext('2d'); k.drawImage(hoofd, 0, 0, bron.width, bron.height); }
        const url = bron.toDataURL('image/jpeg', kwaliteit);
        if (url.length <= MAX_TEKENS) return url;
      }
      return null;
    },
    bewaarbeeld: () => hoofd.toDataURL('image/jpeg', .9),
    herstel(url) { const i = new Image(); i.onload = () => c.drawImage(i, 0, 0, B, H); i.src = url; },
    stop() { breekAf(false); if (kijker) kijker.disconnect(); else window.removeEventListener('resize', pas); },
  };
}
