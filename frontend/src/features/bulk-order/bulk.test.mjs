import test from 'node:test';
import assert from 'node:assert/strict';
import { needsBulkBox, asciiDigits, parseBulk, totalPlates, isBulkCart, isBulkBooking, splitVoiceLines, DEFAULT_LIMITS } from './bulk.js';

test('the 11th plate of a dish opens the box, the 10th does not', () => {
  assert.equal(needsBulkBox(10, 1), true); assert.equal(needsBulkBox(9, 1), false); assert.equal(needsBulkBox(10, -1), false); assert.equal(needsBulkBox(25, 1), true);
});
test('own-script digits are understood', () => {
  assert.equal(asciiDigits('٢٥'), '25'); assert.equal(asciiDigits('೨೫'), '25'); assert.equal(asciiDigits('௧௨'), '12'); assert.equal(asciiDigits('५०'), '50'); assert.equal(asciiDigits('۱۱'), '11');
});
test('the box accepts 11..500 only', () => {
  assert.deepEqual(parseBulk('11'), { ok: true, value: 11 });
  assert.deepEqual(parseBulk(' 75 plates'), { ok: true, value: 75 });
  assert.deepEqual(parseBulk('೫೦'), { ok: true, value: 50 });
  assert.equal(parseBulk('10').reason, 'SMALL'); assert.equal(parseBulk('').reason, 'EMPTY'); assert.equal(parseBulk('abc').reason, 'EMPTY');
  assert.equal(parseBulk('501').reason, 'BIG'); assert.equal(parseBulk('99999999').reason, 'BIG');
});
test('bulk by total plates across dishes', () => {
  assert.equal(totalPlates({ A: 6, B: 5, C: 0 }), 11);
  assert.equal(isBulkCart({ A: 6, B: 4 }), false); assert.equal(isBulkCart({ A: 6, B: 5 }), true);
  assert.equal(isBulkBooking({ items: [{ qty: 50 }] }), true); assert.equal(isBulkBooking({ items: [{ qty: 2 }, { qty: 3 }] }), false); assert.equal(isBulkBooking(null), false);
});
test('voice lines split into plain and big', () => {
  const r = splitVoiceLines([{ code: 'A', qty: 2 }, { code: 'B', qty: 25 }], DEFAULT_LIMITS);
  assert.deepEqual(r.plain.map((x) => x.code), ['A']); assert.deepEqual(r.big.map((x) => x.code), ['B']);
});
