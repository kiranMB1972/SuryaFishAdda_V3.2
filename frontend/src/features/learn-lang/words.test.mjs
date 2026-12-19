import test from 'node:test';
import assert from 'node:assert/strict';
import { LEARN_30, LEARN_LANGS, embedUrl, embeddedLearn, learnSearchUrl } from './words.js';
test('Spanish and French play inside the app; Russian, Mandarin, Japanese and Korean are off for now', () => { assert.deepEqual(LEARN_LANGS.map((x) => x[0]), ['es', 'fr']); assert.equal(embeddedLearn('ru'), false); assert.equal(embeddedLearn('kn'), false); });
test('every word set only uses known keys and has the button word, title and link text', () => {
  const keys = Object.keys(LEARN_30.en);
  for (const [l, w] of Object.entries(LEARN_30)) { Object.keys(w).forEach((k) => assert.ok(keys.includes(k), l + ' ' + k)); ['learn', 'learnTitle', 'learnGo'].forEach((k) => assert.ok(w[k], l + ' ' + k)); }
});
test('all 16 languages have the Learn word (Sanskrit shares Hindi; Tulu / Konkani share Kannada - they must NOT get an own entry, or they would lose every other word)', () => { ['en', 'kn', 'ta', 'te', 'ml', 'hi', 'ur', 'ar', 'fa', 'es', 'fr', 'it', 'pt'].forEach((c) => assert.ok(LEARN_30[c] && LEARN_30[c].learn, c)); });
test('the lesson search address is for beginners of that language', () => {
  assert.equal(learnSearchUrl('Kannada'), 'https://www.youtube.com/results?search_query=Learn%20Kannada%20for%20beginners');
  assert.ok(learnSearchUrl('Persian (Farsi)').includes('Persian%20(Farsi)'));
});
test('sharing languages have no own Learn entry', () => { ['sa', 'tcy', 'kok'].forEach((c) => assert.equal(LEARN_30[c], undefined, c)); });
test('embed addresses', () => {
  assert.equal(embedUrl({ id: 'abc', kind: 'video' }), 'https://www.youtube.com/embed/abc');
  assert.equal(embedUrl({ id: 'PLx', kind: 'playlist' }), 'https://www.youtube.com/embed/videoseries?list=PLx');
  assert.equal(embedUrl(null), '');
});
