import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldShow, glideMs, SHOW_AFTER } from './logic.js';

test('the button stays hidden near the top and shows after a real scroll', () => {
  assert.equal(shouldShow(0, 800), false); assert.equal(shouldShow(SHOW_AFTER, 800), false); assert.equal(shouldShow(SHOW_AFTER + 1, 800), true);
  assert.equal(shouldShow(300, 1500), false);            // on a tall window it needs 30 % of the height
  assert.equal(shouldShow(500, 1500), true);
});
test('the glide up is always slow: 1.8 s at least, 3.4 s at most, longer for longer pages', () => {
  assert.equal(glideMs(0), 1800); assert.equal(glideMs(100), 1800);
  assert.ok(glideMs(1000) > glideMs(500)); assert.equal(glideMs(99999), 3400);
});
