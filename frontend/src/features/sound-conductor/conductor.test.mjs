import test from 'node:test';
import assert from 'node:assert/strict';
import { createConductor, DUCK, HOLD_MS, UP_MS, DOWN_MS, morningAuto, switchNow } from './conductor.js';

const run = (c, from, to) => { let r; for (let t = from; t <= to; t += 100) r = c.step(t); return r; };

test('narration starts: the song dips to about 10 % within half a second (not paused)', () => {
  const c = createConductor(60); run(c, 0, 1000);
  c.speech(true, 50, 1000);
  const r = run(c, 1100, 1000 + DOWN_MS + 100);
  assert.equal(r.volume, DUCK); assert.equal(r.paused, false);
});
test('narration ends: the song rests 1.5 s, then comes back up over 2 s', () => {
  const c = createConductor(60); c.speech(true, 50, 0); run(c, 0, 1000);
  c.speech(false, 0, 1000);
  assert.equal(run(c, 1100, 1000 + HOLD_MS - 100).volume, DUCK);              // still resting
  assert.ok(run(c, 1000 + HOLD_MS, 1000 + HOLD_MS + UP_MS / 2).volume < 60);  // rising
  assert.equal(run(c, 1000 + HOLD_MS + UP_MS / 2 + 100, 1000 + HOLD_MS + UP_MS + 300).volume, 60);
});
test('the customer speaks the order: the song PAUSES, and plays again after', () => {
  const c = createConductor(60); c.mic(true); assert.equal(c.step(0).paused, true); c.mic(false); assert.equal(c.step(100).paused, false);
});
test('Esc / mute: no rest - the song starts coming back at once', () => {
  const c = createConductor(60); c.speech(true, 50, 0); run(c, 0, 1000); c.stopped(1000);
  assert.ok(run(c, 1100, 1600).volume > DUCK);
});
test('WATCHDOG: old Edge never says "finished" - the song still comes back', () => {
  const c = createConductor(60); c.speech(true, 20, 0); run(c, 0, 1000);
  assert.equal(run(c, 1100, 30000).volume, 60);
});
test('many sentences in a row keep the song down (no pumping between them)', () => {
  const c = createConductor(60); c.speech(true, 30, 0); run(c, 0, 800); c.speech(false, 0, 800); c.speech(true, 30, 1000);
  assert.equal(run(c, 900, 2000).volume, DUCK);
});
test('ABNORMAL: odd volumes and times never break it', () => {
  const c = createConductor('x'); assert.equal(c.step(0).volume, 60);
  const d = createConductor(5); d.speech(true, 10, 0); assert.ok(run(d, 0, 2000).volume <= 5);
  const e = createConductor(500); assert.equal(e.step(0).volume, 100); assert.doesNotThrow(() => e.step(-50));
});
test('morning auto-start 6-9 AM only, never after "off" today; language switch waits for the song', () => {
  assert.equal(morningAuto(6, false), true); assert.equal(morningAuto(8, false), true); assert.equal(morningAuto(9, false), false);
  assert.equal(morningAuto(5, false), false); assert.equal(morningAuto(7, true), false);
  assert.equal(switchNow(true), false); assert.equal(switchNow(false), true);
});
