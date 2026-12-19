import test from 'node:test';
import assert from 'node:assert/strict';
import { easeInOutCubic, tapTarget, holdSpeed, coast, glideAt, MAX_SPEED } from './glide.js';

test('ease starts and ends slowly, is exactly 0 and 1 at the ends', () => {
  assert.equal(easeInOutCubic(0), 0); assert.equal(easeInOutCubic(1), 1); assert.equal(easeInOutCubic(0.5), 0.5);
  assert.ok(easeInOutCubic(0.1) < 0.1 && easeInOutCubic(0.9) > 0.9);
});
test('a tap moves 55 % of the screen and stays inside the page', () => {
  assert.equal(tapTarget(0, 1, 800, 5000), 440);
  assert.equal(tapTarget(100, -1, 800, 5000), 0);
  assert.equal(tapTarget(4900, 1, 800, 5000), 5000);
});
test('holding: speed eases in from 0 to the top speed and never above it', () => {
  assert.equal(holdSpeed(0), 0);
  assert.ok(holdSpeed(200) < holdSpeed(600));
  assert.equal(holdSpeed(900), MAX_SPEED);
  assert.equal(holdSpeed(99999), MAX_SPEED);
});
test('letting go: speed fades smoothly to a full stop', () => {
  let v = MAX_SPEED, steps = 0;
  while (v > 0 && steps < 500) { const n = coast(v, 1 / 60); assert.ok(n < v); v = n; steps++; }
  assert.equal(v, 0); assert.ok(steps > 20 && steps < 120);
});
test('glideAt is monotonic', () => {
  let prev = -1; for (let k = 0; k <= 1.0001; k += 0.05) { const y = glideAt(0, 500, k); assert.ok(y >= prev); prev = y; }
  assert.equal(glideAt(10, 90, 1), 90); assert.equal(glideAt(10, 90, 2), 90);
});
