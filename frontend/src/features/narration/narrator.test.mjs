import test from 'node:test';
import assert from 'node:assert/strict';
import { createNarrator } from './narrator.js';

const script = { intro: 'Welcome.', items: [{ code: 'A', text: 'Fish Fry, 120 rupees.' }, { code: 'B', text: 'Fish Curry, 140 rupees.' }], outro: 'Tap plus.' };
const make = (over) => {
  const said = []; let stops = 0;
  const n = createNarrator({ fetchScript: async () => script, speak: async (t) => { said.push(t); return true; }, stopSpeaking: () => { stops++; }, ...over });
  return { n, said, stops: () => stops };
};

test('reads intro, every dish, then how to order', async () => {
  const { n, said } = make();
  assert.equal(await n.start('en'), true);
  assert.deepEqual(said, ['Welcome.', 'Fish Fry, 120 rupees.', 'Fish Curry, 140 rupees.', 'Tap plus.']);
  assert.equal(n.isPlaying(), false);
});
test('stop() ends it at once (Esc twice)', async () => {
  let n; const said = [];
  n = createNarrator({ fetchScript: async () => script, speak: async (t) => { said.push(t); if (said.length === 2) n.stop(); return true; }, stopSpeaking: () => {} });
  assert.equal(await n.start('en'), false);
  assert.equal(said.length, 2);
  assert.equal(n.isPlaying(), false);
});
test('a newer start (language switch) cancels the older one', async () => {
  const said = []; let n;
  const slow = { fetchScript: async (l) => { if (l === 'kn') await new Promise((r) => setTimeout(r, 30)); return script; }, speak: async (t, l) => { said.push(l + ':' + t); return true; }, stopSpeaking: () => {} };
  n = createNarrator(slow);
  const a = n.start('kn'); const b = n.start('en');
  assert.equal(await a, false); assert.equal(await b, true);
  assert.ok(said.every((s) => s.startsWith('en:')));
});
test('no voice on this PC: gives up quietly instead of looping', async () => {
  const { n, said } = make({ speak: async () => false });
  assert.equal(await n.start('en'), false);
  assert.equal(n.isPlaying(), false);
});
test('server not answering: not playing, no crash', async () => {
  const { n } = make({ fetchScript: async () => { throw new Error('down'); } });
  assert.equal(await n.start('en'), false);
  assert.equal(n.isPlaying(), false);
});
test('subscribers hear play / stop', async () => {
  const { n } = make(); const seen = []; n.subscribe((p) => seen.push(p));
  await n.start('en'); assert.deepEqual(seen, [true, false]);
});
