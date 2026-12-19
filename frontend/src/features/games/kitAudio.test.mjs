import test from 'node:test';
import assert from 'node:assert/strict';
import { enginePlan, shiftDip } from './kitAudio.js';
test('the pitch climbs continuously: never drops while speed rises (no staircase)', () => {
  for (const view of ['cockpit', 'bike']) {
    let prev = 0;
    for (let s = 0; s <= 100; s++) { const p = enginePlan(view, s, 100, false, false); assert.ok(p.rate >= prev - 1e-9, view + ' at ' + s); prev = p.rate; }
  }
});
test('the scream (high layer) grows with the revs and is silent when slow or off the road', () => {
  assert.equal(enginePlan('cockpit', 10, 100, false, false).hiVol, 0);
  assert.ok(enginePlan('cockpit', 100, 100, false, false).hiVol > 0.5);
  assert.equal(enginePlan('bike', 100, 100, false, true).hiVol, 0);
  assert.ok(enginePlan('bike', 80, 100, true, false).hiVol > enginePlan('bike', 80, 100, false, false).hiVol);
});
test('depth layer is half speed and rates stay in a safe range', () => {
  const p = enginePlan('cockpit', 60, 100, false, false);
  assert.ok(Math.abs(p.subRate - p.rate * 0.5) < 1e-9);
  for (let s = 0; s <= 120; s += 10) { const q = enginePlan('bike', s, 100, true, false); assert.ok(q.rate <= 3 && q.hiRate <= 3.2 && q.subRate >= 0.4); }
});
test('a shift is a small dip, not a drop', () => {
  assert.equal(shiftDip(3, 2, false), 0.94); assert.equal(shiftDip(2, 2, false), 1); assert.equal(shiftDip(3, 2, true), 1);
});
