// Feature: aquarium - the living world (no drawing here, no DOM): where every creature is and how it moves. Pure, testable with node.
// The creatures come from the Java aquarium service: one per dish on the menu (shape, hue, scale, speed, band).
import { rng } from '../confetti-notices/confetti.js';
import { assignSpecies, reefPool } from './species.js';   // V2.4: real, colourful species
import { makeWeeds } from './reef.js';                      // V2.4: colourful swaying sea floor

/** How quickly a fish turns round (per second). Small = slow and easy. */
export const TURN_RATE = 1.15;
const BASE_LEN = { ROUND: 76, LONG: 112, STRIPED: 88, PRAWN: 74, CRAB: 66, SALMON: 120, BANGDA: 98 };   // V2.2: SALMON / BANGDA are the two show fish (no price tag, not on the menu)

/** Size of everything follows the height of the tank, so a small band and a huge hero tank both look right. */
export const sizeFactor = (h) => Math.max(0.55, Math.min(1.5, h / 360));

function makeCreature(c, w, h, r) {
  const f = sizeFactor(h);
  const len = (BASE_LEN[c.shape] || 76) * c.scale * f;
  const crab = c.shape === 'CRAB';
  const sandTop = h * 0.9;
  const dir = r() < 0.5 ? -1 : 1;
  return {
    code: c.code, name: c.name, nameEn: c.nameEn, price: c.price, shape: c.shape, hue: c.hue, speed: c.speed, len,
    x: len + r() * Math.max(1, w - 2 * len), y: crab ? sandTop : h * (0.14 + c.band * 0.62), baseY: crab ? sandTop : h * (0.14 + c.band * 0.62),
    amp: crab ? 0 : (6 + r() * 10) * f, phase: r() * 6.28, dir, face: dir, pause: 0,
    spin: r() < 0.5 ? -1 : 1,                     // V2.2: which way it rolls round in a turn (nose towards us or away from us)
    depth: 0.84 + r() * 0.3,                       // V2.2: how near the glass it swims (smaller = further back, a little smaller and hazier)
    show: !!c.show,                                // V2.2: show fish (Salmon, Bangda): swim for looks only - no price, cannot be tapped
  };
}

export function createWorld(scene, w, h, seed) {
  const r = rng(seed == null ? 1234 : seed);
  const f = sizeFactor(h);
  const world = { w, h, t: 0, fish: [], decor: [], bubbles: [], weeds: [], labels: {} };
  (scene && scene.creatures ? scene.creatures : []).forEach((c) => world.fish.push(makeCreature(c, w, h, r)));
  (scene && scene.showpieces ? scene.showpieces : []).forEach((c) => world.fish.push(makeCreature({ ...c, show: true }, w, h, r)));   // V2.2
  assignSpecies(world.fish).forEach((sp, i) => { world.fish[i].sp = sp; });                   // V2.4: two dishes of one shape never share a colour
  const big = Math.max(1, Math.min(2.5, (w * h) / (900 * 400)));           // V2.1: a full-screen tank holds more small fish and bubbles
  const nDecor = Math.round((scene && scene.decorFish != null ? scene.decorFish : 8) * big);
  for (let i = 0; i < nDecor; i++) { const dd = r() < 0.5 ? -1 : 1; const reef = reefPool(); world.decor.push({ x: r() * w, y: h * (0.1 + r() * 0.7), dir: dd, face: dd, speed: 14 + r() * 26, hue: Math.floor(r() * 360), len: (16 + r() * 16) * f, phase: r() * 6.28, sp: reef[i % reef.length] }); }
  const nBub = Math.round((scene && scene.bubbles != null ? scene.bubbles : 20) * big);
  for (let i = 0; i < nBub; i++) world.bubbles.push({ x: r() * w, y: h * (0.3 + r() * 0.7), r: (1.5 + r() * 3.5) * f, speed: 14 + r() * 26, wob: r() * 6.28 });
  world.weeds = makeWeeds(w, h, scene && scene.weeds != null ? scene.weeds : 8, Math.floor(r() * 1e6));   // V2.4: green, red, purple, golden, coral weeds and sea fans
  return world;
}

/** Window / container changed size: everything keeps its relative place. */
export function resizeWorld(world, w, h) {
  if (!world.w || !world.h) { world.w = w; world.h = h; return world; }
  const kx = w / world.w, ky = h / world.h, f = sizeFactor(h) / sizeFactor(world.h);
  const move = (o) => { o.x *= kx; if (o.baseY != null) { o.baseY *= ky; } o.y *= ky; if (o.len) o.len *= f; };
  world.fish.forEach(move); world.decor.forEach(move);
  world.bubbles.forEach((b) => { b.x *= kx; b.y *= ky; b.r *= f; });
  world.weeds.forEach((wd) => { wd.x *= kx; wd.h *= ky; });
  world.w = w; world.h = h; world.labels = {}; world.floor = null;      // V2.4: the painted sea floor is made again for the new size
  return world;
}

/** Moves the world forward by dt seconds. q = quality settings from the perf governor ({decor, bubbles}). */
export function step(world, dt, q) {
  const f = sizeFactor(world.h);
  world.t += dt;
  const t = world.t;
  for (const c of world.fish) {
    if (c.shape === 'CRAB') {                                          // walks sideways in bursts, rests between
      c.pause -= dt;
      if (c.pause <= 0 && Math.sin(t * 0.7 + c.phase) > 0.7) { c.pause = 1.5 + Math.abs(Math.sin(c.phase * 9)) * 2; c.dir = -c.dir; }
      c.gait = (c.gait || 0) + (c.pause <= 0 ? dt * 10 * c.speed : 0);      // V3.1: the legs step only while the crab really moves
      if (c.pause <= 0) c.x += c.dir * 22 * c.speed * f * dt * (0.8 + 0.4 * Math.abs(Math.cos(c.gait * 0.5)));   // a little surge with each step, like a real scuttle
      c.face = c.dir;
      c.y = c.baseY + (c.pause <= 0 ? Math.abs(Math.sin(c.gait)) * -1.2 * f : 0);
    } else {
      c.x += c.face * 30 * c.speed * f * dt;                            // V2.1: swims along its FACING - slows through the turn, speeds up after it
      c.y = c.baseY + Math.sin(t * 0.9 + c.phase) * c.amp;
      c.face += (c.dir - c.face) * Math.min(1, dt * TURN_RATE);         // a slow, easy turn-around (about two seconds)
    }
    const edge = c.len * 0.6;
    if (c.x > world.w - edge) { c.x = world.w - edge; c.dir = -1; }
    if (c.x < edge) { c.x = edge; c.dir = 1; }
  }
  const nDecor = Math.round(world.decor.length * (q ? q.decor : 1));
  for (let i = 0; i < nDecor; i++) {
    const d = world.decor[i];
    d.x += d.face * d.speed * f * dt;
    d.y += Math.sin(t * 1.3 + d.phase) * 6 * dt;
    d.face += (d.dir - d.face) * Math.min(1, dt * TURN_RATE);
    if (d.x > world.w + 20) d.dir = -1;
    if (d.x < -20) d.dir = 1;
  }
  const nBub = Math.round(world.bubbles.length * (q ? q.bubbles : 1));
  for (let i = 0; i < nBub; i++) {
    const b = world.bubbles[i];
    b.y -= b.speed * f * dt;
    b.x += Math.sin(t * 2 + b.wob) * 8 * dt;
    if (b.y < -10) { b.y = world.h * 0.92; b.x = (b.x * 7919) % world.w; if (b.x < 0) b.x += world.w; }
  }
}

/** The menu creature under the pointer (topmost first), or null. */
export function hitTest(world, px, py) {
  for (let i = world.fish.length - 1; i >= 0; i--) {
    const c = world.fish[i];
    if (c.show) continue;                                               // V2.2: show fish are not dishes
    const hh = c.shape === 'LONG' ? c.len * 0.2 : c.len * 0.34;
    if (Math.abs(px - c.x) <= c.len * 0.55 && Math.abs(py - c.y) <= hh + 6) return c;
  }
  return null;
}
