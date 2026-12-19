import test from 'node:test';
import assert from 'node:assert/strict';
import { RACE_KEYS, hostAllowed, raceFor, isBackKey, preCheck, popupFeatures, openRace, watchClosed, closeRace, RACES } from './onlineRace.js';

test('both races exist and are https', () => { assert.ok(raceFor('car').url.startsWith('https://')); assert.ok(raceFor('bike').url.startsWith('https://')); assert.equal(raceFor('boat'), null); });
test('http, junk and script addresses are refused', () => {
  assert.equal(raceFor('car', { car: { url: 'http://x.com' } }), null);
  assert.equal(raceFor('car', { car: { url: 'javascript:alert(1)' } }), null);
  assert.equal(raceFor('car', { car: { url: 'nonsense' } }), null);
  assert.equal(raceFor('car', { car: { url: 'https://poki.com/en/g/x' } }).url, 'https://poki.com/en/g/x');
});
test('back keys', () => { assert.ok(isBackKey('Escape')); assert.ok(isBackKey('Backspace')); assert.ok(!isBackKey('Enter')); assert.ok(!isBackKey('a')); });
test('offline is noticed before opening', () => { assert.equal(preCheck(false), 'offline'); assert.equal(preCheck(true), 'ok'); assert.equal(preCheck(undefined), 'ok'); });
test('window fills the screen, never tiny', () => { assert.match(popupFeatures(1920, 1080), /width=1920,height=1080/); assert.match(popupFeatures(100, 100), /width=800,height=600/); assert.match(popupFeatures(), /width=1280/); });
const env = (win, onLine = true) => ({ w: { open: () => win }, nav: { onLine }, scr: { availWidth: 1366, availHeight: 728 }, over: null });
test('open: ok / blocked / offline', () => {
  const fake = { closed: false, opener: 1 };
  const ok = openRace('car', env(fake)); assert.equal(ok.win, fake); assert.equal(fake.opener, null);
  assert.equal(openRace('car', env(null)).problem, 'blocked');
  assert.equal(openRace('bike', env(fake, false)).problem, 'offline');
  assert.equal(openRace('x', env(fake)).problem, 'noaddress');
});
test('watch: fires once when the window closes, stop works', () => {
  let tick; const t = { set: (f) => { tick = f; return 1; }, clear: () => {} };
  const win = { closed: false }; let n = 0; watchClosed(win, () => n++, 10, t);
  tick(); assert.equal(n, 0); win.closed = true; tick(); tick(); assert.equal(n, 1);
  const w2 = { closed: true }; let m = 0; const stop = watchClosed(w2, () => m++, 10, t); stop(); tick(); assert.equal(m, 0);
});
test('closeRace closes an open window and ignores a closed one', () => {
  let c = 0; closeRace({ closed: false, close: () => c++ }); closeRace({ closed: true, close: () => c++ }); closeRace(null); assert.equal(c, 1);
});
test('default addresses are the ones documented', () => { assert.ok(RACES.car.url.includes('super-star-car')); assert.ok(RACES.bike.url.includes('super-bike')); });
test('only safe game portals open; look-alikes and logins in the address are refused', () => {
  for (const u of ['https://evil.example/g', 'https://crazygames.com.evil.example/g', 'https://www.crazygames.com@evil.example/g', 'https://user:pw@poki.com/x', 'https://xcrazygames.com/g'])
    assert.equal(raceFor('car', { car: { url: u } }), null, u);
  assert.ok(hostAllowed('WWW.CRAZYGAMES.COM')); assert.ok(!hostAllowed('')); assert.ok(!hostAllowed('example.com')); assert.ok(hostAllowed('example.com', ['example.com']));
});

test('V8.1: three car and three bike live races, every address safe-listed and https', () => {
  assert.equal(RACE_KEYS.filter((k) => RACES[k].group === 'car').length, 3);
  assert.equal(RACE_KEYS.filter((k) => RACES[k].group === 'bike').length, 3);
  RACE_KEYS.forEach((k) => assert.ok(raceFor(k), k));
});
