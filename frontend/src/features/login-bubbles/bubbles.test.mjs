import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBubble, popDrops, step, hit, DROPS_PER_POP, MAX_BUBBLES } from './bubbles.js';

const fixed = () => 0.5;
test('a bubble rises and pops into drops at the top', () => {
  let st = { bubbles: [{ x: 100, y: 40, r: 10, vy: 2, wob: 0, pop: false }], drops: [] };
  st = step(st, 400, 600, 1, () => 1);
  assert.equal(st.popped, 1); assert.equal(st.bubbles.length, 0); assert.equal(st.drops.length, DROPS_PER_POP);
});
test('drops spread outwards then fade away', () => {
  let st = { bubbles: [], drops: popDrops({ x: 50, y: 50 }, fixed) };
  const d0 = st.drops.map((d) => Math.hypot(d.x - 50, d.y - 50));
  st = step(st, 400, 600, 1, () => 1);
  assert.ok(st.drops.every((d, i) => Math.hypot(d.x - 50, d.y - 50) > d0[i]));
  for (let i = 0; i < 80; i++) st = step(st, 400, 600, 1, () => 1);
  assert.equal(st.drops.length, 0);
});
test('tap hits a bubble; count stays capped', () => {
  assert.equal(hit([{ x: 10, y: 10, r: 8 }], 12, 12), 0);
  assert.equal(hit([{ x: 10, y: 10, r: 8 }], 200, 200), -1);
  let st = { bubbles: Array.from({ length: MAX_BUBBLES }, () => makeBubble(300, 600, fixed)), drops: [] };
  st = step(st, 300, 600, 1, () => 0);
  assert.ok(st.bubbles.length <= MAX_BUBBLES);
});
