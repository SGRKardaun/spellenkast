// Eén laag voor opslag + live verbinding. Supabase online, of een lokale
// testmodus (localStorage + BroadcastChannel) als er geen config is.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { createClient } from '@supabase/supabase-js';

export const LOKAAL = !SUPABASE_URL || new URLSearchParams(location.search).has('lokaal');

export async function maakBackend() {
  return LOKAAL ? lokaleBackend() : await supabaseBackend();
}

// ---------- Supabase ----------
async function supabaseBackend() {
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const rpc = async (fn, args) => {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw new Error(error.message);
    return data;
  };
  return {
    soort: 'supabase',
    status: sleutel => rpc('gz_status', { p_sleutel: sleutel }),
    instellen: sleutel => rpc('gz_instellen', { p_sleutel: sleutel }),
    profielen: sleutel => rpc('gz_profielen', { p_sleutel: sleutel }),
    bewaarProfiel: (sleutel, p) => rpc('gz_bewaar_profiel', {
      p_sleutel: sleutel, p_id: p.id ?? null, p_naam: p.naam, p_foto: p.foto ?? null }),
    bewaarPotje: (sleutel, potje) => rpc('sk_bewaar_potje', { p_sleutel: sleutel, p_potje: potje }),
    potjes: sleutel => rpc('sk_potjes', { p_sleutel: sleutel }),
    kanaal(kamer) {
      const ch = sb.channel('sk-' + kamer, { config: { broadcast: { self: false } } });
      const luisteraars = {};
      ch.on('broadcast', { event: '*' }, ({ event, payload }) => luisteraars[event]?.forEach(f => f(payload)));
      let klaarRes;
      const klaar = new Promise(r => (klaarRes = r));
      const verbonden = { waarde: false, bij: () => {} };
      ch.subscribe(st => {
        verbonden.waarde = st === 'SUBSCRIBED';
        verbonden.bij(verbonden.waarde);
        if (st === 'SUBSCRIBED') klaarRes();
      });
      return {
        klaar,
        bijVerbinding: f => (verbonden.bij = f),
        stuur: (event, payload) => ch.send({ type: 'broadcast', event, payload }),
        op: (event, f) => (luisteraars[event] ??= []).push(f),
      };
    },
  };
}

// ---------- Lokale testmodus ----------
function lokaleBackend() {
  const lees = (k, d) => JSON.parse(localStorage.getItem('gzlok-' + k) ?? 'null') ?? d;
  const schrijf = (k, v) => localStorage.setItem('gzlok-' + k, JSON.stringify(v));
  const hash = async s => {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ganzenbord:' + s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  };
  const controleer = async sleutel => {
    const h = lees('sleutel', null);
    if (!h) return 'nieuw';
    return h === await hash(sleutel) ? 'ok' : 'fout';
  };
  const eis = async sleutel => { if (await controleer(sleutel) !== 'ok') throw new Error('Geen toegang'); };
  const STATS = ['gespeeld', 'gewonnen', 'verloren', 'worpen', 'max_worpen', 'stappen', 'ganzen',
                 'keer_dood', 'keer_vast', 'keer_herberg', 'keer_geruild', 'keer_nogmaals'];

  return {
    soort: 'lokaal',
    status: controleer,
    async instellen(sleutel) {
      if (lees('sleutel', null)) return false;
      schrijf('sleutel', await hash(sleutel));
      return true;
    },
    async profielen(sleutel) {
      await eis(sleutel);
      return lees('profielen', []);
    },
    async bewaarProfiel(sleutel, p) {
      await eis(sleutel);
      const lijst = lees('profielen', []);
      let prof = lijst.find(x => x.id === p.id);
      if (!prof) {
        prof = { id: crypto.randomUUID(), snelste_winst: null };
        STATS.forEach(k => (prof[k] = 0));
        lijst.push(prof);
      }
      prof.naam = p.naam;
      if (p.foto === '') prof.foto = null; else if (p.foto) prof.foto = p.foto;
      schrijf('profielen', lijst);
      return prof;
    },
    async bewaarPotje(sleutel, potje) {
      await eis(sleutel);
      const lijst = lees('potjes', []);
      if (!lijst.some(p => p.id === potje.id)) schrijf('potjes', [potje, ...lijst].slice(0, 500));
      return true;
    },
    async potjes(sleutel) { await eis(sleutel); return lees('potjes', []); },
    kanaal(kamer) {
      const bc = new BroadcastChannel('sk-' + kamer);
      const luisteraars = {};
      bc.onmessage = ({ data }) => luisteraars[data.event]?.forEach(f => f(data.payload));
      return {
        klaar: Promise.resolve(),
        bijVerbinding: f => f(true),
        stuur: (event, payload) => bc.postMessage({ event, payload }),
        op: (event, f) => (luisteraars[event] ??= []).push(f),
      };
    },
  };
}
