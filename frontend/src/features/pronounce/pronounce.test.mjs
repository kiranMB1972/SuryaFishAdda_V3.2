import test from 'node:test';
import assert from 'node:assert/strict';
import { sayAs, loadPronounce, DEFAULTS, setPronounceRules } from './pronounce.js';

test('owner bug Dec 11: the English voice gets the local Kollegala sound (Kollay-gaala), not "Kolegla"', () => {
  assert.equal(sayAs('Welcome to Surya Fish Adda, Kollegala.', 'en'), 'Welcome to Surya Fish Adda, Kollay-gaala.');
});
test('longest word first, whole words only, any case', () => {
  assert.equal(sayAs('Kollegala and Kollegal', 'en'), 'Kollay-gaala and Kollay-gaal');
  assert.equal(sayAs('KOLLEGALAx', 'en'), 'KOLLEGALAx');
  assert.equal(sayAs('in kollegala!', 'en'), 'in Kollay-gaala!');
});
test('Indian-script voices are left alone; every Latin voice language has the town', () => {
  assert.equal(sayAs('ಕೊಳ್ಳೇಗಾಲ Kollegala', 'kn'), 'ಕೊಳ್ಳೇಗಾಲ Kollegala');
  ['en', 'es', 'fr', 'it', 'pt'].forEach((l) => assert.ok(DEFAULTS[l].Kollegala, l));
  assert.equal(sayAs('Bienvenue à Surya Fish Adda, Kollegala.', 'fr'), 'Bienvenue à Surya Fish Adda, Kollé-gaala.');
});
test("the admin's rules replace the defaults; a broken answer keeps them", async () => {
  await loadPronounce(async () => ({ en: { Kollegala: 'Kol-lay-gaa-la' } }));
  assert.equal(sayAs('Kollegala', 'en'), 'Kol-lay-gaa-la');
  assert.equal(sayAs('Kollegala', 'fr'), 'Kollé-gaala');
  await loadPronounce(async () => { throw new Error('offline'); });
  assert.equal(sayAs('Kollegala', 'en'), 'Kol-lay-gaa-la');
  setPronounceRules(null); assert.equal(sayAs('Kollegala', 'en'), 'Kollay-gaala');
  assert.equal(sayAs(null, 'en'), null);
});
