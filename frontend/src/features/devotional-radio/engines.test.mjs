import test from 'node:test';
import assert from 'node:assert/strict';
import { nextIndex, chooseMode } from './engines.js';

test('a broken station is skipped to the next; after every station failed, give up (no endless loop)', () => {
  assert.equal(nextIndex(0, 3, 1), 1); assert.equal(nextIndex(2, 3, 2), 0); assert.equal(nextIndex(1, 3, 3), -1); assert.equal(nextIndex(0, 0, 0), -1);
});
test('LIVE radio is the default when both are available; the customer may choose YouTube; only one kind -> that kind', () => {
  const s = { kind: 'stream', url: 'https://x.example.org/l' }, v = { kind: 'video', id: 'aaaaaaaaaaa' };
  assert.equal(chooseMode([v, s], null), 'live'); assert.equal(chooseMode([v, s], 'youtube'), 'youtube');
  assert.equal(chooseMode([v], 'live'), 'youtube'); assert.equal(chooseMode([s], 'youtube'), 'live'); assert.equal(chooseMode([], null), null); assert.equal(chooseMode(null, null), null);
});
