import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBurst, removed, rng } from './confetti.js';

test('the same seed gives the same burst', () => { assert.deepEqual(makeBurst('info', 5, 10), makeBurst('info', 5, 10)); });
test('never more than 28 pieces (old PCs)', () => { assert.equal(makeBurst('warn', 1, 500).length, 28); assert.equal(makeBurst('warn', 1, 0).length, 0); });
test('colours follow the kind of message', () => {
  const red = makeBurst('error', 3, 28).map((p) => p.color);
  assert.ok(red.some((c) => c === '#d9453b' || c === '#7a1610' || c === '#ffb3ab'));
});
test('pieces stay within a sane distance', () => { for (const p of makeBurst('info', 9, 28)) { assert.ok(Math.abs(p.dx) <= 150); assert.ok(p.dy <= 210); assert.ok(p.delay <= 80); } });
test('removed() finds what disappeared', () => { assert.deepEqual(removed([{ id: 1 }, { id: 2 }], [{ id: 2 }]), [{ id: 1 }]); });
test('rng stays in 0..1', () => { const r = rng(1); for (let i = 0; i < 100; i++) { const v = r(); assert.ok(v >= 0 && v < 1); } });
