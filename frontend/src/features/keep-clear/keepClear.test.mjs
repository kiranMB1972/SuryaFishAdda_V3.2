import test from 'node:test';
import assert from 'node:assert/strict';
import { clearSpot } from './keepClear.js';

const R = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });

test('a clear spot is kept as it is', () => { assert.deepEqual(clearSpot({ x: 100, y: 100 }, 200, 60, [R(600, 600, 300, 60)], 1920, 1000), { x: 100, y: 100 }); });
test("owner's 3rd picture: the speak button sat on Place order -> it slides to the nearest free spot", () => {
  const place = R(1298, 912, 484, 70);                               // Place order (1920 x 1000 screen)
  const p = clearSpot({ x: 1570, y: 900 }, 320, 80, [place], 1920, 1000);
  const overlaps = p.x < place.right + 10 && p.x + 320 > place.left - 10 && p.y < place.bottom + 10 && p.y + 80 > place.top - 10;
  assert.equal(overlaps, false);
  assert.ok(p.x >= 8 && p.y >= 8 && p.x + 320 <= 1912 && p.y + 80 <= 992);
});
test('two boxes stacked (name box + Place order): the new spot clears both', () => {
  const name = R(1298, 820, 484, 60), place = R(1298, 912, 484, 70);
  const p = clearSpot({ x: 1500, y: 860 }, 320, 80, [name, place], 1920, 1000);
  [name, place].forEach((r) => assert.ok(!(p.x < r.right + 10 && p.x + 320 > r.left - 10 && p.y < r.bottom + 10 && p.y + 80 > r.top - 10)));
});
test('ABNORMAL: off-screen or empty rectangles are ignored; nothing given = wanted spot', () => {
  assert.deepEqual(clearSpot({ x: 10, y: 10 }, 100, 40, [R(0, -500, 100, 40), { left: 5, top: 5, right: 5, bottom: 5 }, null], 800, 600), { x: 10, y: 10 });
  assert.deepEqual(clearSpot({ x: 10, y: 10 }, 100, 40, undefined, 800, 600), { x: 10, y: 10 });
});
