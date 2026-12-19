import test from 'node:test';
import assert from 'node:assert/strict';
import { createRadioBarStore, playVolume, followsLanguage, GROUPS } from './store.js';

const mem = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };

test('owner Dec 11: the radio has a mute that is remembered (and a muted radio plays at volume 0)', () => {
  const s = mem(); const a = createRadioBarStore(s); assert.equal(a.isMuted(), false);
  a.setMuted(true); assert.equal(createRadioBarStore(s).isMuted(), true);
  assert.equal(playVolume(60, true), 0); assert.equal(playVolume(60, false), 60);
});
test('docked at the top by default; Move makes it float anywhere and it stays there; dock brings it back', () => {
  const s = mem(); const a = createRadioBarStore(s); assert.equal(a.docked(), true);
  a.setFloat({ fx: 0.7, fy: 0.9 }); const b = createRadioBarStore(s); assert.equal(b.docked(), false); assert.deepEqual(b.float(), { fx: 0.7, fy: 0.9 });
  b.dock(); assert.equal(createRadioBarStore(s).docked(), true);
});
test('channel groups: devotional first, all stations, international; nonsense is refused', () => {
  assert.deepEqual(GROUPS, ['dev', 'all', 'world', 'air', 'songs']);
  const s = mem(); const a = createRadioBarStore(s); assert.equal(a.group(), 'dev'); a.setGroup('world'); assert.equal(createRadioBarStore(s).group(), 'world'); a.setGroup('zz'); assert.equal(a.group(), 'world');
  assert.equal(followsLanguage('dev'), true); assert.equal(followsLanguage('all'), true); assert.equal(followsLanguage('world'), false); assert.equal(followsLanguage('air'), false); assert.equal(followsLanguage('songs'), true);
});
test('ABNORMAL: broken storage or a broken saved place never breaks the radio', () => {
  const bad = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  const a = createRadioBarStore(bad); a.setMuted(true); assert.equal(a.isMuted(), true); assert.equal(a.docked(), true);
  const s = mem(); s.setItem('fishadda.radioFloat', '{oops'); assert.equal(createRadioBarStore(s).docked(), true);
  s.setItem('fishadda.radioFloat', '{"fx":5,"fy":-2}'); assert.deepEqual(createRadioBarStore(s).float(), { fx: 1, fy: 0 });
  assert.equal(createRadioBarStore(null).group(), 'dev');
});

test('V3.1 AIR sub-option: Karnataka by default, remembered, nonsense refused', () => {
  const s = mem(); const a = createRadioBarStore(s);
  assert.equal(a.airState(), 'Karnataka'); a.setAirState('Tamil Nadu'); assert.equal(createRadioBarStore(s).airState(), 'Tamil Nadu');
  a.setAirState(''); a.setAirState('x'.repeat(41)); a.setAirState(7); assert.equal(a.airState(), 'Tamil Nadu');
});
