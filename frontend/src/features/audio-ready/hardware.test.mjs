import test from 'node:test';
import assert from 'node:assert/strict';
import { speakerState, stickers, abilities, watchHardware, NO_SPEAKER_TEXT, NO_MIC_TEXT } from './hardware.js';

test('speaker counting: output present / absent / private list', () => {
  assert.equal(speakerState([{ kind: 'audiooutput' }, { kind: 'audioinput' }]), 'yes');
  assert.equal(speakerState([{ kind: 'audioinput' }, { kind: 'videoinput' }]), 'none');
  assert.equal(speakerState([]), 'unknown');            // an empty list is never a false alarm
  assert.equal(speakerState(null), 'unknown');
});
test('owner PC (speakers, no microphone): only the optional-microphone note, no speaker alarm', () => {
  const s = stickers(speakerState([{ kind: 'audiooutput' }]), 'none');
  assert.deepEqual(s.map((x) => x.id), ['mic']); assert.equal(s[0].text, NO_MIC_TEXT);
});
test('speaker is first when both are missing; all good = nothing to show', () => {
  assert.deepEqual(stickers('none', 'none').map((x) => x.id), ['speaker', 'mic']);
  assert.equal(stickers('none', 'yes')[0].text, NO_SPEAKER_TEXT);
  assert.deepEqual(stickers('yes', 'yes'), []); assert.deepEqual(stickers('unknown', 'unknown'), []);
});
test('abilities: nobody is blocked - touch and keys always work; listening needs a speaker, speaking needs a microphone', () => {
  assert.deepEqual(abilities('yes', 'none'), { listen: true, speak: false, touchAndKeysAlwaysWork: true });
  assert.deepEqual(abilities('none', 'none'), { listen: false, speak: false, touchAndKeysAlwaysWork: true });
});
test('watch: reports both, again only on a change', async () => {
  let list = [{ kind: 'audiooutput' }]; let fire; const seen = [];
  const md = { enumerateDevices: () => Promise.resolve(list), addEventListener: (e, f) => { fire = f; }, removeEventListener: () => {} };
  const stop = watchHardware((s) => seen.push(s), md); const tick = () => new Promise((r) => setTimeout(r, 5));
  await tick(); fire(); await tick(); list = [{ kind: 'audiooutput' }, { kind: 'audioinput' }]; fire(); await tick(); stop();
  assert.deepEqual(seen, [{ speaker: 'yes', mic: 'none' }, { speaker: 'yes', mic: 'yes' }]);
});
test('watch: no device API = unknown, never throws', () => { const seen = []; watchHardware((s) => seen.push(s), {}); assert.deepEqual(seen, [{ speaker: 'unknown', mic: 'unknown' }]); });
