// Feature: name-input - tests. Layout fixtures are the REAL JSON of the Java keyboard service (see fixtures/, made by the Java side).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transliterate, applyInput, emptyBuf, show, pressKey, backspaceKey, feedChar } from './translit.js';
import { firstTwo } from './firstTwo.js';

const L = (n) => JSON.parse(readFileSync(new URL('./fixtures/' + n + '.json', import.meta.url), 'utf8'));
const kn = L('kn'), ta = L('ta'), te = L('te'), ml = L('ml'), hi = L('hi'), ur = L('ur'), es = L('es');

test('Kannada words', () => {
  assert.equal(transliterate('kannaDa', kn), 'ಕನ್ನಡ');
  assert.equal(transliterate('ravi', kn), 'ರವಿ');
  assert.equal(transliterate('suresh', kn), 'ಸುರೆಶ್');          // a final consonant gets its virama in the South
  assert.equal(transliterate('sureesha', kn), 'ಸುರೀಶ');
});
test('Hindi has no final virama', () => {
  assert.equal(transliterate('namaste', hi), 'नमस्ते');
  assert.equal(transliterate('raam', hi), 'राम');
  assert.equal(transliterate('ram', hi), 'रम');
});
test('Tamil, Telugu, Malayalam', () => {
  assert.equal(transliterate('ravi', ta), 'ரவி');
  assert.equal(transliterate('tamizh', ta), 'தமிழ்');
  assert.equal(transliterate('ravi', te), 'రవి');
  assert.equal(transliterate('kerala', ml), 'കെരല');
});
test('long and short vowels, anusvara, conjunct x', () => {
  assert.equal(transliterate('aa', kn), 'ಆ');
  assert.equal(transliterate('kaa', kn), 'ಕಾ');
  assert.equal(transliterate('kE', kn), 'ಕೇ');
  assert.equal(transliterate('kaM', kn), 'ಕಂ');
  assert.equal(transliterate('x', kn, { final: false }), 'ಕ್ಷ');
});
test('Urdu types letter by letter', () => {
  assert.equal(transliterate('shab', ur), 'شاب');                  // sh + a + b
  assert.equal(transliterate('sh', ur), 'ش');
  assert.equal(transliterate('th', ur), 'ٹ');
});
test('Latin layouts leave the text alone', () => { assert.equal(transliterate('hola', es), 'hola'); });
test('characters outside the map are kept', () => { assert.equal(transliterate('ka-ka', kn), 'ಕ-ಕ'); });

test('typing live: the screen text follows every key, Backspace takes the last letter back', () => {
  let b = emptyBuf();
  for (const ch of 'kann') { b = applyInput(b, show(b, kn) + ch, kn); }
  assert.equal(b.raw, 'kann');
  assert.equal(show(b, kn), 'ಕನ್ನ್');
  b = applyInput(b, show(b, kn).slice(0, -1), kn);                 // Backspace
  assert.equal(b.raw, 'kan');
});
test('a space ends the word and keeps it', () => {
  let b = emptyBuf();
  for (const ch of 'ravi k') b = applyInput(b, show(b, kn) + ch, kn);
  assert.equal(b.committed, 'ರವಿ ');
  assert.equal(show(b, kn), 'ರವಿ ಕ್');
});
test('Backspace on finished text removes one letter', () => {
  const b = { committed: 'ರವಿ ', raw: '' };
  assert.equal(backspaceKey(b).committed, 'ರವಿ');
});
test('pasted or edited text is taken as it is', () => {
  const b = applyInput({ committed: '', raw: 'k' }, 'hello', kn);
  assert.deepEqual(b, { committed: 'hello', raw: '' });
});
test('on-screen keys finish the current word first', () => {
  const b = pressKey({ committed: '', raw: 'ra' }, 'ವಿ', kn);
  assert.equal(b.committed, 'ರವಿ'.slice(0, 1) + 'ವಿ');
  assert.equal(b.raw, '');
});
test('digits and punctuation end the word', () => {
  const b = feedChar({ committed: '', raw: 'ra' }, '2', kn);
  assert.equal(b.committed, 'ರ2');
});

test('language button label = first two letters', () => {
  assert.equal(firstTwo('English'), 'En');
  assert.equal(firstTwo('ಕನ್ನಡ'), 'ಕನ್');
  assert.equal(firstTwo('தமிழ்'), 'தமி');
  assert.equal(firstTwo('हिन्दी'), 'हिन्');
  assert.equal(firstTwo('Español'), 'Es');
  assert.equal(firstTwo(''), '');
});
test('contract: the Java map has every part the engine needs', () => {
  for (const l of [kn, ta, te, ml, hi]) {
    assert.equal(l.mode, 'indic'); assert.ok(l.virama); assert.ok(l.consonants.k); assert.ok(l.vowels.a); assert.ok(l.rows.length >= 4);
  }
  assert.equal(ur.mode, 'letters'); assert.equal(ur.rtl, true);
});
