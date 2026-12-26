import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
const uit = await build({ entryPoints: [new URL('../spellen/zandloper/regels.js', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1')], bundle: true, format: 'esm', write: false });
const R = await import('data:text/javascript;base64,' + Buffer.from(uit.outputFiles[0].contents).toString('base64'));
const W = await build({ entryPoints: [new URL('../spellen/zandloper/woorden.js', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1')], bundle: true, format: 'esm', write: false });
const { WOORDEN } = await import('data:text/javascript;base64,' + Buffer.from(W.outputFiles[0].contents).toString('base64'));
const speel = (s, goed, g = {}) => { R.startBeurt(s, g, 0); for (let i = 0; i < goed; i++) R.vink(s, i, true); R.tijdOp(s); R.bevestig(s); };

test('woorden zijn uniek en compleet', () => {
  for (const [n, l] of Object.entries(WOORDEN)) { assert.equal(new Set(l.map(x => x.w)).size, l.length, n); assert.ok(l.every(x => x.w && (n !== 'plaatjes' || x.e))); console.log(n, l.length); }
});
test('teams: gelijk aantal beurten en doorgaan bij gelijkspel', () => {
  const s = R.nieuw(['a', 'b', 'c', 'd']); s.lengte = 'kort'; R.begin(s);
  for (let i = 0; i < 6; i++) speel(s, 5);
  assert.equal(s.fase, 'klaar'); assert.deepEqual(s.teams.map(t => t.punten), [15, 15]);
  speel(s, 5); assert.equal(s.fase, 'klaar'); speel(s, 2);
  assert.equal(s.fase, 'einde'); assert.equal(s.winnaar, 0);
});
test('uitlegger wisselt; woorden herhalen niet binnen een ronde', () => {
  const s = R.nieuw(['a', 'b']); s.lengte = 'lang'; R.begin(s); const g = {}, wie = [];
  while (s.fase !== 'einde') { wie.push(R.uitlegger(s)); speel(s, 1, g); }
  assert.equal(wie.join(''), 'abababababab'); assert.equal(new Set(g.makkelijk).size, 60);
});
test('kind zonder telefoon leent er een van een teamgenoot', () => {
  const s = R.nieuw(['kind', 'x', 'papa', 'y']); R.begin(s);
  assert.equal(R.uitlegger(s), 'kind');
  assert.equal(R.houder(s, [{ id: 'kind', gast: true }, { id: 'x' }, { id: 'papa' }, { id: 'y' }]), 'papa');
});
test('speler stopt of komt erbij tijdens het spel', () => {
  const s = R.nieuw(['a', 'b', 'c', 'd']); R.begin(s); R.startBeurt(s, {});
  R.syncSpelers(s, ['b', 'c', 'd']); assert.equal(s.fase, 'klaar'); assert.equal(R.uitlegger(s), 'c');
  R.syncSpelers(s, ['b', 'c', 'd', 'e']); assert.ok(s.teams[0].leden.includes('e'));
  R.syncSpelers(s, ['b']); assert.equal(s.fase, 'opzet');
});
