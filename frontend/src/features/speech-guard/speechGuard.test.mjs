import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

// V7.3 SPEECH GUARD (owner, Dec 19 2026: "the speech system is the hottest voice instance of the whole application - never alter it; test it in every version").
// 1) the speech files must be byte-for-byte the ones the owner tested (V7.1); 2) the voice rules that matter must still be in place.
const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => fs.readFileSync(path.join(src, f), 'utf8');
const base = JSON.parse(fs.readFileSync(path.join(src, 'features', 'speech-guard', 'speech-baseline.json'), 'utf8')).files;

for (const [f, want] of Object.entries(base)) {
  test('speech file unchanged: ' + f, () => {
    const got = crypto.createHash('sha256').update(fs.readFileSync(path.join(src, f))).digest('hex');
    assert.equal(got, want, f + ' was changed. The speech system must not be altered unless the owner asks - then update speech-baseline.json in the same release.');
  });
}

test('Sobhana is the host voice for English and Malayalam (default accent)', () => {
  const v = read('lib/voice.js');
  assert.match(v, /let enAccent = 'sobhana'/);
  assert.match(v, /enAccent === 'sobhana' && isSobhana\(v\)/);
  assert.match(v, /if \(enAccent === 'sobhana'\) add\(voices\.filter\(isSobhana\), 'ml'\)/);
});
test('Indian / Philippine English only - never a US or UK voice', () => { assert.match(read('lib/voice.js'), /\/\^en-\(in\|ph\)\$\/\.test\(vlang\(v\)\)/); });
test('a voice that does not start is replaced by the next one (EdgeSpeech watchdog + fallbacks)', () => {
  const v = read('lib/voice.js'); const e = read('vendor/speech.js');
  assert.match(v, /fallbacks/); assert.match(e, /no-start/); assert.match(e, /watchdog/);
});
test('the welcome still speaks every line through welcomeVoice + speak (Home keeps using the unchanged engine)', () => {
  const h = read('pages/Home.jsx');
  assert.match(h, /await welcomeVoice\(lang\)/); assert.match(h, /speak\(lines\[i\], lang, \{ voice: v \|\| undefined \}\)/);
  assert.match(h, /import .*stopSpeaking/);
});
