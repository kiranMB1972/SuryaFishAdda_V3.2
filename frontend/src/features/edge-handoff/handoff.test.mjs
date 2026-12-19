import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHandoff, cleanAddress, outcome } from './handoff.js';

test('console link carries the marker', () => {
  assert.deepEqual(parseHandoff('?open=edge', '#/admin'), { requested: true, route: '#/admin' });
  assert.deepEqual(parseHandoff('?open=edge', ''), { requested: true, route: '' });
});
test('a plain pasted address is not handed off (Chrome stays Chrome)', () => {
  assert.equal(parseHandoff('', '').requested, false);
  assert.equal(parseHandoff('?x=1', '#/order').requested, false);
});
test('only safe routes are carried over', () => {
  assert.equal(parseHandoff('?open=edge', '#/admin&calc').route, '');
  assert.equal(parseHandoff('?open=edge', '#javascript:1').route, '');
});
test('marker is removed from the address', () => {
  assert.equal(cleanAddress('/', '?open=edge', '#/admin'), '/#/admin');
  assert.equal(cleanAddress('/', '?open=edge&a=1', ''), '/?a=1');
});
test('outcomes', () => {
  assert.equal(outcome({ opened: true }), 'OPENED');
  assert.equal(outcome({ opened: false, reason: 'THIS_PC_ONLY' }), 'CONTINUE');
  assert.equal(outcome({ opened: false, reason: 'LAUNCHER_MISSING' }), 'FALLBACK');
  assert.equal(outcome(null), 'FALLBACK');
});
