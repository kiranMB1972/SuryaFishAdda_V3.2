import test from 'node:test';
import assert from 'node:assert/strict';
import { matchLang, matchGame, isExit, isGames, createLock, gameCalls } from './words.js';

test('language names in English, in their own script and as Indian speakers say them', () => {
  assert.equal(matchLang(['Kannada']), 'kn');
  assert.equal(matchLang(['I want Tamizh please']), 'ta');
  assert.equal(matchLang(['ಕನ್ನಡ']), 'kn');
  assert.equal(matchLang(['Malayalam.']), 'ml');
  assert.equal(matchLang(['español']), 'es');
  assert.equal(matchLang(['hello there', 'Hindi']), 'hi');          // the second guess is used when the first names none
  assert.equal(matchLang(['good morning']), null);
});
test('two languages in one breath = two people: ignored', () => {
  assert.equal(matchLang(['Kannada Tamil']), null);
});
test('a word inside another word does not count', () => {
  assert.equal(matchLang(['Englishman']), null);
});
test('games by name, by a unique first word, and new F1 / bike', () => {
  const defs = [{ id: 'racer', name: 'Night Racer' }, { id: 'runner', name: 'Jungle Runner' }, { id: 'f1', name: 'F1 Grand Prix', say: ['formula one', 'formula'] }, { id: 'sky', name: 'Sky Glider' }, { id: 'space', name: 'Star Flyer' }, { id: 'snow', name: 'Snow Sled' }, { id: 'sled2', name: 'Snow Rider' }];
  assert.equal(matchGame(['Jungle Runner'], defs), 'runner');
  assert.equal(matchGame(['jungle'], defs), 'runner');
  assert.equal(matchGame(['formula one'], defs), 'f1');
  assert.equal(matchGame(['snow'], defs), null);                       // two games start with "snow"
  assert.equal(matchGame(['snow sled'], defs), 'snow');
  assert.ok(gameCalls(defs).find((c) => c.id === 'racer').calls.includes('night'));
});
test('exit and games words', () => {
  assert.equal(isExit(['exit']), true); assert.equal(isExit(['please close it']), true); assert.equal(isExit(['excellent']), false);
  assert.equal(isGames(['games']), true); assert.equal(isGames(['gamesh']), false);
});
test('first voice wins for the lock time', () => {
  let t = 1000; const lock = createLock(8000, () => t);
  assert.equal(lock.take(), true);
  t = 5000; assert.equal(lock.take(), false); assert.equal(lock.busy(), true);
  t = 9001; assert.equal(lock.take(), true);
});

// ---- V7.1: Edge writes "Tullu"; the word is Tulu
import { near, cleanHeard } from './words.js';
test('V7.1: Tullu / Thullu mean Tulu; one letter off is still the word; English variants', () => {
  assert.equal(matchLang(['Tullu']), 'tcy'); assert.equal(matchLang(['thullu']), 'tcy'); assert.equal(matchLang(['tulu']), 'tcy');
  assert.equal(matchLang(['Inglis']), 'en'); assert.equal(matchLang(['english please']), 'en'); assert.equal(matchLang(['Tamill']), 'ta');
  assert.equal(matchLang(['banana']), null); assert.equal(matchLang(['hello there how are you today']), null);
  assert.equal(near('tulu', 'tullu'), true); assert.equal(near('tamil', 'tulu'), false); assert.equal(near('abc', 'abd'), false);   // 4 letters min, distance 1
});
test('V7.1: the screen always spells Tulu', () => {
  assert.equal(cleanHeard('Tullu'), 'Tulu'); assert.equal(cleanHeard('say thullu now'), 'say Tulu now'); assert.equal(cleanHeard('Tulu'), 'Tulu'); assert.equal(cleanHeard('Tamil'), 'Tamil');
});
