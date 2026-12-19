import test from 'node:test';
import assert from 'node:assert/strict';
import { decideServer, deviceWords } from './serverTabs.js';

test('server answers map to tab actions', () => {
  assert.equal(decideServer({ action: 'yield' }), 'yield');
  assert.equal(decideServer({ action: 'stopped' }), 'stopped');
  assert.equal(decideServer({ action: 'off' }), 'off');
  assert.equal(decideServer({ action: 'stay' }), 'stay');
  assert.equal(decideServer(null), 'stay');               // server busy / restarting: keep working
});
test('device words', () => {
  assert.equal(deviceWords({ kind: 'laptop', os: 'Windows', browser: 'Edge' }), 'laptop / Windows / Edge');
  assert.equal(deviceWords(null), '');
});
