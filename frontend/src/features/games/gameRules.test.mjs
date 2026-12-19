import test from 'node:test';
import assert from 'node:assert/strict';
import { rushNow, newState, move, jump, tick, LANES, GAMES, mechOf, viewOf, DEFS, SHOWN, shownName, VOICE_DEFS } from './gameRules.js';
import { matchGame } from '../voice-pick/words.js';

test('rush is 6 PM to 10 PM only', () => {
  const at = (h) => rushNow(new Date(2026, 11, 17, h, 0));
  assert.equal(at(17), false); assert.equal(at(18), true); assert.equal(at(21), true); assert.equal(at(22), false); assert.equal(at(9), false);
});
test('fifteen worlds on three mechanics (V6.0: + F1 and bike driver-seat games)', () => {
  assert.equal(GAMES.length, 23); assert.equal(new Set(GAMES).size, 23);   // V7.0: + 6 hell games, V7.1: + 2 Grand Prix 3D
  assert.equal(viewOf('f1'), 'cockpit'); assert.equal(viewOf('bike'), 'bike'); assert.equal(viewOf('racer'), 'chase'); assert.equal(mechOf('f1'), 'racer');
  assert.ok(newState('f1').speed > newState('racer').speed);
  assert.deepEqual(GAMES.slice(0, 3), ['racer', 'space', 'runner']);
  assert.equal(mechOf('lava'), 'runner'); assert.equal(mechOf('ocean'), 'space'); assert.equal(mechOf('snow'), 'racer');
  assert.equal(jump(newState('candy')).vy > 0, true); assert.equal(jump(newState('snow')).vy, 0);
});
test('lanes are clamped', () => {
  let s = newState('racer'); s = move(move(move(s, -1), -1), -1); assert.equal(s.lane, 0);
  s = move(move(move(move(s, 1), 1), 1), 1); assert.equal(s.lane, LANES - 1);
});
test('only the runner jumps, and only from the ground', () => {
  assert.equal(jump(newState('racer')).vy, 0);
  const r = jump(newState('runner')); assert.ok(r.vy > 0);
  const air = tick(r, 0.1, () => 0.9); assert.equal(jump(air).vy, air.vy);
});
test('a hit costs one life, with a short safe time after', () => {
  let s = { ...newState('racer'), next: 99, things: [{ lane: 1, z: 0.5, star: false }, { lane: 1, z: 0.4, star: false }] };
  s = tick(s, 0.016); assert.equal(s.lives, 2); assert.ok(s.hurt > 0);
});
test('a star in the lane is collected', () => {
  const s = tick({ ...newState('space'), next: 99, things: [{ lane: 1, z: 0.5, star: true }] }, 0.016);
  assert.equal(s.stars, 1); assert.equal(s.things.length, 0);
});
test('the runner clears an obstacle by jumping', () => {
  let s = { ...newState('runner'), next: 99, y: 2, vy: 0, things: [{ lane: 1, z: 0.5, star: false }] };
  s = tick(s, 0.016); assert.equal(s.lives, 3);
});
test('three hits end the game and it then stands still', () => {
  let s = { ...newState('racer'), lives: 1, next: 99, things: [{ lane: 1, z: 0.5, star: false }] };
  s = tick(s, 0.016); assert.equal(s.over, true); assert.equal(tick(s, 1), s);
});
test('speed grows but is capped, and things spawn', () => {
  let s = newState('racer'); for (let i = 0; i < 4000; i++) s = tick({ ...s, lives: 3 }, 0.05, () => 0.5);
  assert.ok(s.speed <= 42);
  assert.ok(tick({ ...newState('racer'), next: 0 }, 0.01, () => 0.5).things.length >= 1);
});

test('V6.0 F1 is faster but still capped', () => {
  let s = newState('f1'); for (let i = 0; i < 4000; i++) s = tick({ ...s, lives: 3 }, 0.05, () => 0.5);
  assert.ok(s.speed <= 72 && s.speed > 42);
});

test('V6.0 shown names: every game has its own edited name, never the original; voice knows both', () => {
  for (const d of DEFS) { assert.ok(SHOWN[d.id]); assert.notEqual(shownName(d.id), d.name); }
  assert.equal(new Set(Object.values(SHOWN)).size, GAMES.length);
  assert.equal(matchGame(['Kollegala Grand Prix'], VOICE_DEFS), 'f1');
  assert.equal(matchGame(['jungle runner'], VOICE_DEFS), 'runner');      // the original name still works by voice
  assert.equal(matchGame(['forest sprint'], VOICE_DEFS), 'runner');
});

// ---- V7.0 hell fury
import { isHell, lanesOf, roadSpeed, BOOST_EVERY } from './gameRules.js';
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
test('V7.0: six hell games, driver seat only, own names on screen', () => {
  const hell = DEFS.filter((d) => d.hell && !d.gp);
  assert.equal(hell.length, 6);
  assert.equal(hell.filter((d) => d.view === 'cockpit').length, 3); assert.equal(hell.filter((d) => d.view === 'bike').length, 3);
  for (const d of hell) { assert.ok(SHOWN[d.id]); assert.notEqual(SHOWN[d.id], d.name); assert.ok(isHell(d.id)); }
  assert.equal(isHell('f1'), false);
});
test('V7.0: wide roads and steering stays on the road', () => {
  let s = newState('split'); assert.equal(lanesOf(s), 5); assert.equal(s.lane, 2);
  for (let i = 0; i < 9; i++) s = move(s, 1); assert.equal(s.lane, 4);
  assert.equal(lanesOf(newState('racer')), 3);
});
test('V7.0: a lane-cutter jumps into your lane', () => {
  let s = { ...newState('inferno'), things: [{ lane: 0, z: 40, cut: 1, cutAt: 30 }], next: 99 };
  s = tick(s, 0.4, () => 0.99);
  assert.equal(s.things[0].lane, 1);                   // was lane 0, cut into the middle lane at z < 30
});
test('V7.0: near misses score, flash and fire the nitro', () => {
  let s = { ...newState('inferno'), lane: 1, next: 99 };
  for (let k = 0; k < BOOST_EVERY; k++) { s = { ...s, things: [{ lane: 2, z: 0.6 }] }; s = tick(s, 0.02, () => 0.99); }
  assert.equal(s.near, BOOST_EVERY); assert.ok(s.boost > 0); assert.equal(s.flash, 'NITRO!');
  assert.ok(roadSpeed(s) > s.speed);
  s = { ...s, things: [{ lane: 0, z: 0.6, on: true, v: 20 }] }; s = tick(s, 0.01, () => 0.99);
  assert.equal(s.flash, 'GOD SAVE ME!');               // a wrong-way car right beside you
});
test('V7.0: a hit ends the nitro; three hits = game over', () => {
  let s = { ...newState('canyon'), boost: 2, next: 99 };
  for (let i = 0; i < 3; i++) { s = { ...s, hurt: 0, things: [{ lane: s.lane, z: 0.5 }] }; s = tick(s, 0.01, () => 0.99); }
  assert.equal(s.over, true); assert.equal(s.boost, 0);
});
test('V7.0: the director fury makes it hotter, within limits', () => {
  assert.ok(newState('tunnel', { fury: 1.6 }).max > newState('tunnel', { fury: 0.6 }).max);
  assert.equal(newState('tunnel', { fury: 9 }).fury, 1.6);
  assert.equal(newState('racer', { fury: 1.6 }).max, 42);           // the 15 older games are untouched
});
test('V7.0: spawning makes gaps and wrong-way cars, never crashes the rules', () => {
  let s = newState('storm'); const rng = seq([0.1, 0.9, 0.05, 0.1, 0.1, 0.3, 0.7, 0.02, 0.5]);
  for (let i = 0; i < 3000; i++) { s = tick({ ...s, lives: 3, hurt: 0 }, 0.03, rng); }
  assert.ok(s.score > 0); assert.ok(s.things.every((o) => o.lane >= 0 && o.lane < 4));
});

// ---- V7.1 Grand Prix 3D
import { isGp, label } from './gameRules.js';
test('V7.1: two flagship Grand Prix 3D games - one car, one bike, own names, no brand words', () => {
  const gp = DEFS.filter((d) => d.gp);
  assert.equal(gp.length, 2); assert.deepEqual(gp.map((d) => d.view).sort(), ['bike', 'cockpit']);
  for (const d of gp) { assert.ok(isGp(d.id)); assert.ok(isHell(d.id)); assert.ok(SHOWN[d.id]); assert.ok(!/ferrari|bugatti|hayabusa|mclaren|williams|renault|honda|bmw/i.test(SHOWN[d.id] + d.name)); }
  assert.equal(isGp('f1'), false);
});
test('V7.1: Grand Prix read-out shows km/h and gear; other games do not', () => {
  const s = newState('gp1'); s.speed = s.max / 2;
  assert.match(label(s), /^165 km\/h {2}G4 {2}/);
  assert.doesNotMatch(label(newState('inferno')), /km\/h/);
});
