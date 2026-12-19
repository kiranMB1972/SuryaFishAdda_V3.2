import test from 'node:test';
import assert from 'node:assert/strict';
import { gearAndRpm, engineHz, bestLevel } from './soundRules.js';

test('gears climb and drop back', () => {
  assert.equal(gearAndRpm(0, 72).gear, 1); assert.equal(gearAndRpm(0, 72).rpm, 0.45);
  const a = gearAndRpm(11, 72), b = gearAndRpm(13, 72);
  assert.equal(a.gear, 1); assert.equal(b.gear, 2); assert.ok(b.rpm < a.rpm);       // gear change: the note drops
  assert.equal(gearAndRpm(999, 72).gear, 6);
});
test('F1 HD is the highest note, the bike lower', () => {
  assert.ok(engineHz('cockpit', 1, 'hd') > 950); assert.ok(engineHz('cockpit', 1, 'normal') < engineHz('cockpit', 1, 'hd'));
  assert.ok(engineHz('bike', 1, 'hd') < 400);
});
test('HD only where the device can play it', () => {
  assert.equal(bestLevel('hd', { sampleRate: 48000, channels: 2 }), 'hd');
  assert.equal(bestLevel('hd', { sampleRate: 22050, channels: 1 }), 'normal');
  assert.equal(bestLevel('normal', { none: true }), 'off');
  assert.equal(bestLevel('weird', { sampleRate: 48000, channels: 2 }), 'normal');
});
