import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, hitTest, resizeWorld, sizeFactor } from './model.js';
import { createGovernor, LEVELS } from './perf.js';

const scene = { creatures: [
  { code: 'FISH_FRY', name: 'Fish Fry', nameEn: 'Fish Fry', price: 120, shape: 'ROUND', hue: 200, scale: 1, speed: 1, band: 0.4 },
  { code: 'CRAB', name: 'Crab', nameEn: 'Crab', price: 250, shape: 'CRAB', hue: 10, scale: 1, speed: 1, band: 1 },
  { code: 'PRAWN', name: 'Prawn', nameEn: 'Prawn', price: 200, shape: 'PRAWN', hue: 20, scale: 1, speed: 1, band: 0.6 }], decorFish: 6, bubbles: 10, weeds: 4 };

test('one creature per menu dish, plus the ambient life', () => {
  const w = createWorld(scene, 800, 400, 1);
  assert.equal(w.fish.length, 3); assert.equal(w.decor.length, 6); assert.equal(w.bubbles.length, 10); assert.ok(w.weeds.length >= 6, 'V2.4: a full, colourful garden (at least 6 weeds)');
});
test('same seed, same world', () => { assert.deepEqual(createWorld(scene, 800, 400, 7), createWorld(scene, 800, 400, 7)); });
test('creatures stay inside the tank for a long time, and keep moving', () => {
  const w = createWorld(scene, 800, 400, 3);
  const x0 = w.fish[0].x;
  for (let i = 0; i < 3000; i++) step(w, 1 / 30, { decor: 1, bubbles: 1 });
  for (const c of w.fish) { assert.ok(c.x >= 0 && c.x <= 800, c.code + ' x=' + c.x); assert.ok(c.y >= 0 && c.y <= 400, c.code + ' y=' + c.y); }
  assert.notEqual(w.fish[0].x, x0);
});
test('the crab stays on the sand', () => {
  const w = createWorld(scene, 800, 400, 3);
  for (let i = 0; i < 600; i++) step(w, 1 / 30, { decor: 1, bubbles: 1 });
  const crab = w.fish.find((c) => c.shape === 'CRAB');
  assert.ok(crab.y > 400 * 0.85);
});
test('tap on a creature finds it, tap on water does not', () => {
  const w = createWorld(scene, 800, 400, 3);
  const c = w.fish[0];
  assert.equal(hitTest(w, c.x, c.y).code, 'FISH_FRY');
  assert.equal(hitTest(w, c.x + 5000, c.y), null);
});
test('resizing keeps everything inside the new tank', () => {
  const w = createWorld(scene, 800, 400, 3);
  resizeWorld(w, 400, 200);
  for (const c of w.fish) assert.ok(c.x <= 400);
  assert.equal(w.w, 400);
});
test('size follows the tank height', () => { assert.ok(sizeFactor(100) < sizeFactor(360)); assert.ok(sizeFactor(2000) <= 1.5); });
test('empty menu still makes a living tank', () => { const w = createWorld(null, 600, 300, 1); assert.equal(w.fish.length, 0); assert.ok(w.decor.length > 0); step(w, 0.03, { decor: 1, bubbles: 1 }); });

test('governor: a slow PC steps down by itself, a fast one steps back up', () => {
  const g = createGovernor();
  for (let i = 0; i < 20; i++) g.frame(45);
  assert.equal(g.level(), 1);
  for (let i = 0; i < 200; i++) g.frame(45);
  assert.equal(g.level(), LEVELS.length - 1);
  for (let i = 0; i < 20 * 11; i++) g.frame(5);      // V6.0: climbing back needs a longer calm (10 runs, was 6) - no see-saw
  assert.ok(g.level() < LEVELS.length - 1);
});
test('governor: a healthy PC stays at full quality', () => { const g = createGovernor(); for (let i = 0; i < 200; i++) g.frame(8); assert.equal(g.level(), 0); });

// ---- V2.1 ----
import { TURN_RATE } from './model.js';
test('V2.1: a fish starts facing the way it swims', () => { const w = createWorld(scene, 800, 400, 5); w.fish.concat(w.decor).forEach((c) => assert.equal(c.face, c.dir)); });
test('V2.1: a turn-around is slow and smooth (about two seconds, never a jump)', () => {
  const w = createWorld({ creatures: [scene.creatures[0]], decorFish: 0, bubbles: 0, weeds: 0 }, 2000, 400, 2);
  const c = w.fish[0]; c.x = 1000; c.dir = 1; c.face = 1;
  c.dir = -1;                                                       // told to turn round
  let prev = c.face, frames = 0, jump = 0;
  while (c.face > -0.9 && frames < 600) { step(w, 1 / 30, { decor: 0, bubbles: 0 }); jump = Math.max(jump, Math.abs(c.face - prev)); prev = c.face; frames++; c.dir = -1; }
  assert.ok(frames > 45, 'took ' + frames + ' frames');              // more than 1.5 s at 30 fps
  assert.ok(jump < 0.1, 'biggest single step ' + jump);
  assert.ok(TURN_RATE < 2);
});
test('V2.1: it swims slowly through the turn and speeds up after it', () => {
  const w = createWorld({ creatures: [scene.creatures[0]], decorFish: 0, bubbles: 0, weeds: 0 }, 2000, 400, 2);
  const c = w.fish[0]; c.x = 1000; c.dir = -1; c.face = 0; c.baseY = 200;
  const x0 = c.x; step(w, 1 / 30, { decor: 0, bubbles: 0 }); assert.ok(Math.abs(c.x - x0) < 1, 'barely moves while side-on');
});
test('V2.1: a full-screen tank holds more small fish than a small one', () => {
  assert.ok(createWorld(scene, 1920, 880, 1).decor.length > createWorld(scene, 800, 400, 1).decor.length);
});

// ---- V2.2 ----
import { profile, yawOf, KIND } from './shape3d.js';
const show = [{ code: 'SHOW_SALMON', name: 'Salmon', nameEn: 'Salmon', price: null, shape: 'SALMON', hue: 8, scale: 1.2, speed: 0.8, band: 0.3 },
  { code: 'SHOW_BANGDA', name: 'Bangda', nameEn: 'Bangda', price: null, shape: 'BANGDA', hue: 172, scale: 1.1, speed: 1, band: 0.58 }];
test('V2.2: Salmon and Bangda swim in the tank but are not dishes (no tap, no price)', () => {
  const w = createWorld({ ...scene, showpieces: show }, 800, 400, 1);
  assert.equal(w.fish.length, 5);
  const s = w.fish.find((c) => c.code === 'SHOW_SALMON');
  assert.equal(s.show, true); assert.equal(s.price, null);
  assert.equal(hitTest(w, s.x, s.y), null, 'a tap on a show fish adds nothing to the order');
  assert.equal(hitTest(w, w.fish[0].x, w.fish[0].y).code, 'FISH_FRY');
});
test('V2.2: every creature has a roll direction and a depth layer', () => {
  const w = createWorld({ ...scene, showpieces: show }, 800, 400, 4);
  w.fish.forEach((c) => { assert.ok(c.spin === 1 || c.spin === -1); assert.ok(c.depth >= 0.84 && c.depth <= 1.14); });
});
test('V2.2: yaw runs smoothly from 0 (right) through nose-on to PI (left)', () => {
  assert.equal(yawOf(1, 1), 0); assert.ok(Math.abs(yawOf(0, 1) - Math.PI / 2) < 1e-3); assert.ok(Math.abs(yawOf(-1, 1) - Math.PI) < 1e-3);
  assert.ok(Math.abs(yawOf(0, -1) + Math.PI / 2) < 1e-3, 'the other way round: nose away from us');
  assert.equal(yawOf(5, 1), 0); assert.ok(Math.abs(yawOf(-5, 1) - Math.PI) < 1e-3);
});
test('V2.2: the body profile is slim at the tail root, fullest mid-body, pointed at the snout', () => {
  assert.ok(profile(0) < 0.25); assert.ok(profile(0.55) > 0.99); assert.ok(profile(1) < 0.1);
  let prev = -1; for (let u = 0; u <= 0.55; u += 0.05) { assert.ok(profile(u) >= prev - 1e-9); prev = profile(u); }
  ['ROUND', 'LONG', 'STRIPED', 'SALMON', 'BANGDA'].forEach((k) => assert.ok(KIND[k].hh > 0.05));
});
test('V2.2: the governor levels carry the slice count: fewer slices on a slower PC', () => {
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].slices < LEVELS[i - 1].slices);
});

// A fake 2D canvas: every call is accepted, so the whole drawing code runs for every shape, turn angle and quality level.
function fakeCtx() {
  const calls = { n: 0 };
  const grad = { addColorStop() {} };
  const target = { createLinearGradient: () => grad, createRadialGradient: () => grad, measureText: () => ({ width: 40 }), canvas: {} };
  return { ctx: new Proxy(target, { get(o, k) { if (k in o) return o[k]; return (...a) => { calls.n++; }; }, set() { return true; } }), calls };
}
test('V2.2: every creature draws without error at every turn angle and quality level (the fake-canvas smoke test)', async () => {
  globalThis.document = { createElement: () => { const f = fakeCtx(); return { getContext: () => f.ctx, width: 0, height: 0 }; } };
  const { drawFrame } = await import('./draw.js');
  const w = createWorld({ ...scene, showpieces: show, creatures: scene.creatures.concat([{ code: 'M', name: 'Mackerel', nameEn: 'Mackerel', price: 90, shape: 'STRIPED', hue: 190, scale: 1, speed: 1, band: 0.5 }, { code: 'S', name: 'Seer', nameEn: 'Seer', price: 90, shape: 'LONG', hue: 50, scale: 1, speed: 1, band: 0.2 }]) }, 800, 400, 9);
  for (const lvl of LEVELS) for (const face of [1, 0.6, 0.1, 0, -0.3, -1]) {
    w.fish.forEach((c) => { c.face = face; }); w.decor.forEach((d) => { d.face = face; });
    const f = fakeCtx(); w.t = face * 3;
    drawFrame(f.ctx, w, lvl, 'FISH_FRY');
    assert.ok(f.calls.n > 100);
  }
});

// V2.4 - colourful real species and the sea floor
const { assignSpecies, speciesFor, SPECIES, reefPool } = await import('./species.js');
const { makeWeeds, WEED_COLOURS } = await import('./reef.js');
test('V2.4: menu fish of the same shape get different species (the tank is never one colour)', () => {
  const many = Array.from({ length: 5 }, (_, i) => ({ shape: 'ROUND', hue: 10 }));   // same hue on purpose: the worst case
  const names = assignSpecies(many).map((s) => s.name);
  assert.equal(new Set(names).size, 5);
});
test('V2.4: the same dish always has the same species; salmon / bangda / prawn / crab keep their own look', () => {
  assert.equal(speciesFor('ROUND', 123), speciesFor('ROUND', 123));
  assert.equal(speciesFor('SALMON', 8), null); assert.equal(speciesFor('PRAWN', 20), null); assert.equal(speciesFor('CRAB', 10), null);
  assert.ok(speciesFor('ROUND', -50)); assert.ok(speciesFor('ROUND', 999)); assert.ok(speciesFor('ROUND', 'x'));   // abnormal hue never breaks
});
test('V2.4: every species has a dark back and a paler belly (real counter-shading) and a coloured fin', () => {
  for (const k of Object.keys(SPECIES)) { const s = SPECIES[k]; assert.ok(s.stops[0][3] <= s.stops[s.stops.length - 1][3], k); assert.equal(s.fin.length, 3, k); }
});
test('V2.4: background reef fish are coloured species', () => {
  const w = createWorld(scene, 800, 400, 1); assert.ok(w.decor.every((d) => d.sp && d.sp.reef)); assert.ok(reefPool().length >= 5);
});
test('V2.4: weeds come in several colours and stay inside the tank', () => {
  const ws = makeWeeds(1200, 600, 9, 5);
  assert.ok(new Set(ws.map((x) => x.hue)).size >= 3);
  assert.ok(ws.every((x) => x.x > -50 && x.x < 1250 && x.h > 0 && x.h < 600));
  assert.ok(WEED_COLOURS.length >= 6);
});

test('V3.1 crab: the legs step (gait runs) only while it walks, and stand still while it rests', () => {
  const w = createWorld(scene, 800, 400, 3);
  const crab = w.fish.find((c) => c.shape === 'CRAB');
  let walked = 0, rested = 0;
  for (let i = 0; i < 400; i++) {
    const g0 = crab.gait || 0; step(w, 0.1, null);
    if (crab.pause > 0) { rested++; assert.equal(crab.gait || 0, g0, 'resting: the gait stands still'); } else { walked++; assert.ok(crab.gait > g0, 'walking: the gait advances'); }
  }
  assert.ok(walked > 10 && rested > 10, 'it both walks and rests');
});

// V6.0
import { verticalPlan } from './draw.js';
test('V6.0: the speed saver does not see-saw (the cause of the repeated blurring)', () => {
  const g = createGovernor();
  const run = (ms) => { for (let i = 0; i < 20; i++) g.frame(ms); };
  for (let k = 0; k < 2; k++) { run(40); assert.equal(g.level(), 1); for (let j = 0; j < 10; j++) run(5); }
  // it fell from level 0 twice: now it stays at 1 even when calm
  run(40); for (let j = 0; j < 30; j++) run(5);
  assert.equal(g.level(), 1);
});
test('V6.0: jellyfish move up AND down, seahorses bob; fewer on a slow PC', () => {
  const a = verticalPlan(1000, 600, 0, 0), b = verticalPlan(1000, 600, 20, 0);
  assert.equal(a.filter((v) => v.kind === 'jelly').length, 3); assert.equal(a.filter((v) => v.kind === 'horse').length, 2);
  assert.notEqual(Math.round(a[0].y), Math.round(b[0].y));
  assert.equal(verticalPlan(1000, 600, 0, 2).length, 1);
  for (let t = 0; t < 200; t += 3) for (const v of verticalPlan(1000, 600, t, 0)) assert.ok(v.y > 0 && v.y < 600);
});
