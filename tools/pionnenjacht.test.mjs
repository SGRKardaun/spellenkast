import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const b = await build({ entryPoints: [fileURLToPath(new URL('../spellen/pionnenjacht/regels.js', import.meta.url))], bundle: true, format: 'esm', write: false });
const R = await import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].contents).toString('base64'));
const start = (n, pionnen = 2) => { const s = R.nieuw(); s.pionnen = pionnen; R.begin(s, ['a', 'b', 'c', 'd'].slice(0, n)); return s; };
const werp = (s, w, pion) => { R.gooi(s, w, 0); R.uitgerold(s, 0); if (s.fase === 'kies') R.zet(s, pion ?? R.zetten(s)[0].pion, 0); R.verder(s); };
test('bord: 40 losse vakken die aansluiten', () => { assert.equal(new Set(R.BAAN.map(String)).size, 40); R.BAAN.forEach(([x, y], i) => { const [a, c] = R.BAAN[(i + 1) % 40]; assert.equal(Math.abs(x - a) + Math.abs(y - c), 1); }); });
test('drie pogingen voor een zes, daarna de volgende', () => { const s = start(2); werp(s, 1); werp(s, 2); assert.equal(R.aan(s).id, 'a'); werp(s, 3); assert.equal(R.aan(s).id, 'b'); });
test('zes: naar buiten en nog eens', () => { const s = start(2); werp(s, 6); assert.deepEqual(s.spelers[0].pos, [0, -1]); assert.equal(R.aan(s).id, 'a'); werp(s, 4); assert.equal(s.spelers[0].pos[0], 4); assert.equal(R.aan(s).id, 'b'); });
test('slaan stuurt terug naar huis', () => { const s = start(2); s.spelers[0].pos = [18, -1]; s.spelers[1].pos = [0, -1]; werp(s, 2); assert.equal(s.spelers[1].pos[0], -1); assert.equal(s.spelers[0].geslagen, 1); });
test('in het hok ben je veilig en je moet passen', () => { const s = start(2); s.spelers[0].pos = [41, 43]; assert.deepEqual(R.zetten(s, 2), []); assert.deepEqual(R.zetten(s, 1).map(z => z.naar), [42]); assert.deepEqual(R.zetten(s, 5), []); });
test('duizend willekeurige potjes lopen goed af', () => {
  const duur = {};
  for (let g = 0; g < 1000; g++) { const n = 2 + g % 3, k = 2 + g % 3 , s = start(n, k); let i = 0;
    while (s.fase !== 'einde') { assert.ok(i++ < 6000); R.gooi(s, undefined, 0); R.uitgerold(s, 0); if (s.fase === 'kies') { const z = R.zetten(s); R.zet(s, z[Math.floor(Math.random() * z.length)].pion, 0); } R.verder(s);
      const bezet = s.spelers.flatMap(p => p.pos.filter(q => q >= 0 && q < 40).map(q => R.vak(p.plek, q))); assert.equal(new Set(bezet).size, bezet.length); }
    (duur[`${n}sp${k}p`] ??= []).push(i); }
  for (const [k, v] of Object.entries(duur)) console.log('worpen', k, Math.round(v.reduce((a, c) => a + c) / v.length));
});
test('speler weg of erbij', () => { const s = start(3); R.syncSpelers(s, ['b', 'c']); assert.equal(R.aan(s).id, 'b'); R.syncSpelers(s, ['b', 'c', 'x']); assert.equal(R.aan(s).id, 'b'); assert.equal(s.spelers.length, 3); R.syncSpelers(s, ['b']); assert.equal(s.fase, 'opzet'); });
