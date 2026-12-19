import test from 'node:test';
import assert from 'node:assert/strict';
import { keyFromRoute, needsPrompt, startPoint, words } from './doorstep.js';

const KEY = '123e4567-e89b-12d3-a456-426614174000';
test('route key', () => { assert.equal(keyFromRoute('/where/' + KEY), KEY); assert.equal(keyFromRoute('/where/abc'), null); assert.equal(keyFromRoute('/order'), null); assert.equal(keyFromRoute(null), null); });
test('prompt only for a paid, open delivery order not yet confirmed', () => {
  const b = { paid: true, mode: 'ONLINE', status: 'CONFIRMED' };
  assert.equal(needsPrompt(b, 'REQUESTED'), true); assert.equal(needsPrompt(b, 'NONE'), true);
  assert.equal(needsPrompt(b, 'CONFIRMED'), false); assert.equal(needsPrompt(b, 'CORRECTED'), false);
  assert.equal(needsPrompt({ ...b, paid: false }, 'NONE'), false); assert.equal(needsPrompt({ ...b, mode: 'AT_HOTEL' }, 'NONE'), false);
  assert.equal(needsPrompt({ ...b, status: 'DELIVERED' }, 'NONE'), false); assert.equal(needsPrompt(null, 'NONE'), false);
});
test('the map starts at a good phone marker, else the order point, else nothing', () => {
  assert.equal(startPoint({ lat: 1, lng: 2, acc: 15 }, { lat: 9, lng: 9 }).source, 'phone');
  assert.equal(startPoint({ lat: 1, lng: 2, acc: 400 }, { lat: 9, lng: 9 }).source, 'order');
  assert.equal(startPoint(null, { lat: null, lng: null }), null);
});
test('words fall back to English', () => { assert.equal(words('xx').yes, 'Yes, this is my door'); assert.ok(words('kn').yes.length > 5); });
