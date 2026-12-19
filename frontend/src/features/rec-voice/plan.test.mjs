import test from 'node:test';
import assert from 'node:assert/strict';
import { voicesMissing, wouldBeSilent, displayOptions, mixPlan, needsMixer, MIC_CONSTRAINTS } from './plan.js';

test('the share window opens on Entire screen and asks for the computer sound (that is where Edge voices are)', () => {
  const o = displayOptions();
  assert.equal(o.video.displaySurface, 'monitor'); assert.equal(o.systemAudio, 'include'); assert.ok(o.audio);
});
test('Entire screen + system audio: nothing else needed, no warning', () => {
  assert.deepEqual(mixPlan('monitor', true), { useMic: false, displayGain: 1, micGain: 0, warn: null });
});
test('owner bug Dec 11: a TAB was shared - its sound has only clicks, so the mic keeps the voice and the clicks are lifted', () => {
  const p = mixPlan('browser', true);
  assert.equal(p.useMic, true); assert.ok(p.displayGain > 1); assert.equal(p.warn, 'recTabVoice');
});
test('screen without the system-audio tick: microphone + a reminder', () => {
  const p = mixPlan('monitor', false); assert.equal(p.useMic, true); assert.equal(p.warn, 'recTickSystem');
});
test('a window without sound: microphone only', () => { const p = mixPlan('window', false); assert.equal(p.useMic, true); assert.equal(p.displayGain, 0); });
test('old Edge that does not tell the surface but gave sound: trusted as it is', () => { assert.equal(mixPlan(undefined, true).useMic, false); });
test('mixer only when it is needed (cheap on old PCs)', () => {
  assert.equal(needsMixer(mixPlan('monitor', true), true, false), false);
  assert.equal(needsMixer(mixPlan('browser', true), true, true), true);
  assert.equal(needsMixer(mixPlan('browser', true), true, false), true);   // no mic allowed: still lift the tab sound
});
test('the microphone must not cancel the speaker voice as an echo', () => { assert.equal(MIC_CONSTRAINTS.audio.echoCancellation, false); });

import test2 from 'node:test';
import assert2 from 'node:assert/strict';
test2('V8.1: no system sound and no microphone = would be silent (not recorded); either one is enough', () => {
  assert2.equal(wouldBeSilent(false, false), true);
  assert2.equal(wouldBeSilent(true, false), false);
  assert2.equal(wouldBeSilent(false, true), false);
});

test('V8.2: a tab or window share without a microphone has no narration voices (refused); the whole screen, or a microphone, is fine', () => {
  assert.equal(voicesMissing('browser', false), true);
  assert.equal(voicesMissing('window', false), true);
  assert.equal(voicesMissing('monitor', false), false);
  assert.equal(voicesMissing('browser', true), false);
  assert.equal(voicesMissing(undefined, false), false);
});
