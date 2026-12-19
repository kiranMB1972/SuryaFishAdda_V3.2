import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, newId } from './oneTab.js';

test('older tab yields to a newer one, newer stays', () => {
  assert.equal(decide('a', 100, { type: 'hello', id: 'b', at: 200 }), 'yield');
  assert.equal(decide('a', 300, { type: 'hello', id: 'b', at: 200 }), 'stay');
});
test('own echo and junk are ignored; a tie is settled by id', () => {
  assert.equal(decide('a', 100, { type: 'hello', id: 'a', at: 900 }), 'stay');
  assert.equal(decide('a', 100, null), 'stay');
  assert.equal(decide('a', 100, { type: 'other' }), 'stay');
  assert.equal(decide('a', 100, { type: 'hello', id: 'b', at: 100 }), 'yield');
  assert.equal(decide('b', 100, { type: 'hello', id: 'a', at: 100 }), 'stay');
});
test('ids differ', () => { assert.notEqual(newId(() => 0.1, () => 1), newId(() => 0.9, () => 1)); });
