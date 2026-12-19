import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = { dispatchEvent() {}, };
globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
const n = await import('../../lib/notify.js');
test('V7.1: while a recording runs, info and warning notices are neither shown nor spoken; errors still show', () => {
  const spoken = []; n.setSpeaker((k, t) => spoken.push(t));
  let shown = []; n.subscribe((items) => { shown = items; });
  n.setRecording(true);
  assert.equal(n.info('Choose Entire screen and tick Share system audio'), null);
  assert.equal(n.warn('Voice Sobhana did not start'), null);
  assert.deepEqual(spoken, []); assert.equal(shown.length, 0);
  assert.ok(n.error('Something real broke') != null); assert.equal(shown.length, 1);
  n.setRecording(false);
  assert.equal(n.isRecording(), false);
  assert.ok(n.info('Saved') != null);
  assert.ok(spoken.indexOf('Saved') >= 0);
});
