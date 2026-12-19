import test from 'node:test';
import assert from 'node:assert/strict';
import { micState, watchMic, NO_MIC_TEXT } from './micCheck.js';

test('microphone counting', () => {
  assert.equal(micState([{ kind: 'audiooutput' }, { kind: 'videoinput' }]), 'none');
  assert.equal(micState([{ kind: 'audiooutput' }, { kind: 'audioinput' }]), 'yes');
  assert.equal(micState([]), 'none');
  assert.equal(micState(null), 'unknown');
  assert.equal(micState(undefined), 'unknown');
});
test('the sticker words are exactly the owner\'s', () => { assert.equal(NO_MIC_TEXT, 'No default Microphone in current PC'); });
test('watch: reports now, and again only when it changes (devicechange)', async () => {
  let list = [{ kind: 'audiooutput' }]; let fire; const seen = [];
  const md = { enumerateDevices: () => Promise.resolve(list), addEventListener: (e, f) => { fire = f; }, removeEventListener: () => {} };
  const stop = watchMic((s) => seen.push(s), md);
  await new Promise((r) => setTimeout(r, 5)); fire(); await new Promise((r) => setTimeout(r, 5));
  list = [{ kind: 'audioinput' }]; fire(); await new Promise((r) => setTimeout(r, 5)); fire(); await new Promise((r) => setTimeout(r, 5));
  stop(); assert.deepEqual(seen, ['none', 'yes']);
});
test('watch: no device API = unknown, never throws', () => { const seen = []; watchMic((s) => seen.push(s), {}); assert.deepEqual(seen, ['unknown']); });
