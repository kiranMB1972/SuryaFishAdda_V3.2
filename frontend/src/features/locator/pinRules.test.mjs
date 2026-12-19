import test from 'node:test';
import assert from 'node:assert/strict';
import { pinIcon } from './leafletLoader.js';

test('the pin icon is plain markup with the given text and class (no image files needed)', () => {
  const L = { divIcon: (o) => o };
  const i = pinIcon(L, '12', 'loc-order');
  assert.match(i.html, />12</); assert.match(i.className, /loc-order/);
});
