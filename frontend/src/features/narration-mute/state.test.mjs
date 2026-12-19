import test from 'node:test';
import assert from 'node:assert/strict';
import { createMute, sharedMute, isMuted, setStopAction, resetSharedForTests } from './state.js';

const mem = (init) => { const m = new Map(init ? [['fishadda.muted', init]] : []); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), m }; };

// WHY: the owner wants narration to be switchable off "unconditionally" - boring for some customers.
test('starts un-muted and toggles; muting stops the speech running right now', () => {
  let stops = 0; const mute = createMute({ storage: mem(), stopNow: () => stops++ });
  assert.equal(mute.isMuted(), false);
  assert.equal(mute.toggle(), true); assert.equal(stops, 1);
  assert.equal(mute.toggle(), false); assert.equal(stops, 1, 'un-muting must not call stop');
});
test('the choice is remembered across page loads', () => {
  const s = mem(); createMute({ storage: s }).set(true);
  assert.equal(createMute({ storage: s }).isMuted(), true);
});
// ABNORMAL: a browser with blocked storage (Edge InPrivate / school lock-down) must not crash the page.
test('blocked or throwing storage never breaks the switch', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const mute = createMute({ storage: bad });
  assert.equal(mute.isMuted(), false); assert.equal(mute.set(true), true); assert.equal(mute.isMuted(), true);
});
// ERROR: the speech engine may be missing on an old PC: muting must still succeed.
test('a failing stop action still leaves the app muted', () => {
  const mute = createMute({ storage: mem(), stopNow: () => { throw new Error('no engine'); } });
  assert.equal(mute.set(true), true);
});
// ERROR: one broken listener must not stop the others (the button and the logger both listen).
test('a throwing listener does not block the other listeners', () => {
  const mute = createMute({ storage: mem() }); let seen = 0;
  mute.subscribe(() => { throw new Error('bad'); }); mute.subscribe(() => seen++);
  mute.toggle(); assert.equal(seen, 1);
});
test('setting the same value twice is a no-op (no duplicate stop / log)', () => {
  let stops = 0; const mute = createMute({ storage: mem(), stopNow: () => stops++ });
  mute.set(true); mute.set(true); assert.equal(stops, 1);
});
test('storage value other than 1 means not muted (corrupt value is harmless)', () => {
  assert.equal(createMute({ storage: mem('garbage') }).isMuted(), false);
});
// SHOW-STOPPER guard: voice.js asks isMuted() on every speak; it must never throw, even with no window / no button drawn yet.
test('isMuted() works with no window and no button (node / early load) and the shared switch stops the registered speech', () => {
  resetSharedForTests(); assert.equal(isMuted(), false);
  let stops = 0; setStopAction(() => stops++);
  sharedMute().set(true); assert.equal(isMuted(), true); assert.equal(stops, 1);
  resetSharedForTests();
});
