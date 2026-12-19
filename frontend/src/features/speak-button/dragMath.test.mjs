import test from 'node:test';
import assert from 'node:assert/strict';
import { isDrag, clampPos, toFraction, fromFraction, popupSide } from './dragMath.js';

test('tiny movement is a click, bigger is a drag', () => { assert.equal(isDrag(2, 3), false); assert.equal(isDrag(10, 0), true); });
test('the button never leaves the window', () => {
  assert.deepEqual(clampPos(-50, -50, 200, 60, 1000, 700), { x: 8, y: 8 });
  assert.deepEqual(clampPos(2000, 2000, 200, 60, 1000, 700), { x: 792, y: 632 });
  assert.deepEqual(clampPos(300, 300, 200, 60, 1000, 700), { x: 300, y: 300 });
});
test('position survives a resized window', () => {
  const f = toFraction(500, 350, 1000, 700);
  assert.deepEqual(fromFraction(f.fx, f.fy, 500, 350), { x: 250, y: 175 });
});
test('the pop-up opens toward the free side', () => { assert.equal(popupSide(600, 700), 'above'); assert.equal(popupSide(50, 700), 'below'); });
