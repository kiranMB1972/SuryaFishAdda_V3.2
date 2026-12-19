import test from 'node:test';
import assert from 'node:assert/strict';
import { loudness, wasSilent, SILENT_BELOW, watchSilence } from './silence.js';

test('loudness: flat = 0, a swing is measured', () => {
  assert.equal(loudness(new Uint8Array([128, 128, 128])), 0);
  assert.ok(loudness(new Uint8Array([128, 200, 60])) > 0.5);
  assert.equal(loudness(new Uint8Array([0])), 1);
});
test('silent only when long enough and really quiet', () => {
  assert.equal(wasSilent(0, 40), true); assert.equal(wasSilent(0.0001, 10), true);
  assert.equal(wasSilent(0.2, 40), false); assert.equal(wasSilent(0, 3), false); assert.equal(wasSilent(SILENT_BELOW, 20), false);
});
test('no audio track or no AudioContext = cannot measure, never throws', () => {
  assert.equal(watchSilence({ getAudioTracks: () => [] }, { AudioContext: function () {} }).stop(), null);
  assert.equal(watchSilence(null).stop(), null);
});
