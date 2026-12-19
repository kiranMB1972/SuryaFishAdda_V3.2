import test from 'node:test';
import assert from 'node:assert/strict';
import { distance, moved, better, grade, isFresh, addTrail } from './locatorRules.js';
import { createLocator } from './locator.js';

const pos = (lat, lng, acc) => ({ coords: { latitude: lat, longitude: lng, accuracy: acc } });
function fake() {
  const g = { watchers: [], polls: [], cleared: 0, watchPosition(ok, err) { g.watchers.push({ ok, err }); return g.watchers.length; }, clearWatch() { g.cleared++; }, getCurrentPosition(ok) { g.polls.push(ok); } };
  const clock = { t: 1000, timers: [], intervals: [] };
  const deps = { geo: g, now: () => clock.t, setT: (f) => { clock.timers.push(f); return clock.timers.length; }, clearT() {}, setI: (f) => { clock.intervals.push(f); return clock.intervals.length; }, clearI() {}, hidden: () => false };
  return { g, clock, deps };
}

test('distance is about 111 km per degree of latitude', () => { const d = distance({ lat: 12, lng: 77 }, { lat: 13, lng: 77 }); assert.ok(d > 110000 && d < 112500); });
test('a wobble inside the error is not movement', () => { assert.equal(moved({ lat: 12, lng: 77, acc: 30 }, { lat: 12.0002, lng: 77, acc: 30 }), false); assert.equal(moved({ lat: 12, lng: 77, acc: 10 }, { lat: 12.002, lng: 77, acc: 10 }), true); });
test('better keeps the smaller error; grade; fresh; trail cap', () => {
  assert.equal(better({ acc: 50 }, { acc: 10 }).acc, 10); assert.equal(better({ acc: 10 }, { acc: 50 }).acc, 10);
  assert.equal(grade(12), 'exact'); assert.equal(grade(60), 'good'); assert.equal(grade(900), 'rough');
  assert.equal(isFresh({ ts: 0 }, 1000, 5000), true); assert.equal(isFresh({ ts: 0 }, 9000, 5000), false); assert.equal(isFresh(null, 0), false);
  assert.equal(addTrail(Array(60).fill(1), 2).length, 60);
});
test('a good fix settles at once and the best one is kept', () => {
  const { g, deps } = fake(); const l = createLocator(deps); l.start();
  g.watchers[0].ok(pos(12.1, 76.1, 80)); assert.equal(l.get().status, 'finding');
  g.watchers[0].ok(pos(12.1001, 76.1001, 12)); assert.equal(l.get().status, 'found'); assert.equal(l.get().marker.acc, 12); assert.equal(l.marker().acc, 12);
});
test('listening ends after the settle time even with a rough fix', () => {
  const { g, clock, deps } = fake(); const l = createLocator(deps); l.start(); g.watchers[0].ok(pos(12, 76, 300)); clock.timers[0]();
  assert.equal(l.get().status, 'found'); assert.equal(l.get().marker.acc, 300);
});
test('refusing the prompt is reported, never thrown', () => {
  const { g, deps } = fake(); const l = createLocator(deps); l.start(); g.watchers[0].err({ code: 1 }); assert.equal(l.get().status, 'denied'); assert.equal(l.marker(), null);
});
test('no geolocation in the browser', () => { const l = createLocator({ geo: null }); l.start(); assert.equal(l.get().status, 'unsupported'); });
test('movement starts tracking, stop ends it and it stays stopped', () => {
  const { g, clock, deps } = fake(); const l = createLocator(deps); const seen = []; l.subscribe((s, ev) => seen.push(ev));
  l.start(); g.watchers[0].ok(pos(12, 76, 10));                          // settled, poll interval installed
  clock.intervals[0]();                                                   // poll runs
  g.polls[0](pos(12.01, 76, 10));                                          // ~1.1 km away -> moving
  assert.equal(l.get().tracking, true); assert.ok(seen.includes('moving'));
  g.watchers[1].ok(pos(12.011, 76, 8)); assert.equal(l.get().trail.length >= 3, true);
  l.stop(); assert.equal(l.get().tracking, false);
  const before = g.polls.length; clock.intervals[0](); assert.equal(g.polls.length, before);   // stays stopped: no more checks
});
test('tracking ends by itself when standing still', () => {
  const { g, clock, deps } = fake(); const l = createLocator(deps);
  l.start(); g.watchers[0].ok(pos(12, 76, 10)); clock.intervals[0](); g.polls[0](pos(12.01, 76, 10));
  clock.t += 3 * 60 * 1000; clock.intervals[1](); assert.equal(l.get().tracking, false);
});
