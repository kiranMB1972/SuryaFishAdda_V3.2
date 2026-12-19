import test from 'node:test';
import assert from 'node:assert/strict';
import { understand, worldLanguage, findDish, greeting } from './brain.js';

const menu = [{ nameEn: 'Fish Fry', price: 120 }, { nameEn: 'Seer Fish Tawa Fry', price: 260 }, { nameEn: 'Prawn Curry', price: 220 }, { nameEn: 'Crab Masala', price: 250 }, { nameEn: 'Fish 65', price: 160 }];
const ctx = { menu, openNow: true, opens: '06:00', closes: '22:00', hour: 14 };

test('one of the 16: the screen switches (no extra words)', () => { assert.deepEqual(understand(['Kannada'], ctx), { cmd: { type: 'lang', code: 'kn' } }); });
test('a world language it cannot speak yet: said plainly, offers the 16', () => {
  const r = understand(['can you speak Swahili'], ctx);
  assert.equal(r.cmd, null); assert.match(r.say, /cannot speak Swahili yet/); assert.match(r.say, /sixteen languages/);
  assert.equal(worldLanguage(['ሰላም ነው']), 'Amharic');
  assert.equal(worldLanguage(['日本語']), 'Chinese');
  assert.equal(worldLanguage(['I love Malayalam']), null);      // "malay" inside "malayalam" does not count
});
test('prices: the longest dish name wins', () => {
  assert.match(understand(['how much is fish fry'], ctx).say, /^Fish Fry is 120 rupees/);
  assert.match(understand(['price of seer fish tawa fry'], ctx).say, /^Seer Fish Tawa Fry is 260 rupees/);
  assert.equal(findDish(['crab masala'], menu).price, 250);
});
test('menu, hours, who made you, hey surya', () => {
  assert.match(understand(["what's on the menu"], ctx).say, /Fish Fry, 120 rupees/);
  assert.match(understand(['are you open now'], ctx).say, /open now, from 6 A M to 10 P M/);
  assert.match(understand(['are you open now'], { ...ctx, openNow: false }).say, /closed now/);
  assert.match(understand(['who made you'], ctx).say, /WebNine Technology, Kollegala/);
  assert.match(understand(['hey Surya'], ctx).say, /^Good afternoon/);
  assert.equal(greeting(8), 'Good morning'); assert.equal(greeting(19), 'Good evening');
});
test('games / order still work', () => {
  assert.deepEqual(understand(['show games'], ctx).cmd, { type: 'games' });
  assert.deepEqual(understand(['order now'], ctx).cmd, { type: 'order' });
  assert.equal(understand(['blah blah'], ctx), null);
});
