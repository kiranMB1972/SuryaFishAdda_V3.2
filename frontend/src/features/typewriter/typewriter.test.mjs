import test from 'node:test';
import assert from 'node:assert/strict';
import { graphemes, charDelay, shownAt, clickKind } from './typewriter.js';

test('letters with their signs stay together', () => {
  assert.equal(graphemes('ಕನ್ನಡ').length < Array.from('ಕನ್ನಡ').length, true);
  assert.deepEqual(graphemes('abc'), ['a', 'b', 'c']);
  assert.deepEqual(graphemes(''), []); assert.deepEqual(graphemes(null), []);
});
test('typing reveals one more character every delay and ends with the full line', () => {
  const c = graphemes('Hello');
  assert.equal(shownAt(c, 0, 50), 'H'); assert.equal(shownAt(c, 120, 50), 'Hel'); assert.equal(shownAt(c, 99999, 50), 'Hello');
});
test('long lines type a little faster', () => { assert.equal(charDelay(40), 52); assert.ok(charDelay(120) < 52); assert.ok(charDelay(500) >= 28); });
test('click kinds', () => { assert.equal(clickKind('a'), 'key'); assert.equal(clickKind(' '), 'space'); assert.equal(clickKind('.'), 'none'); });
