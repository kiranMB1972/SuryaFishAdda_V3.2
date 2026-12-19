import test from 'node:test';
import assert from 'node:assert/strict';
import { topFor, view } from './tokenFloat.js';

test('card sits under the header', () => { assert.equal(topFor(100), 108); assert.equal(topFor(0), 56); assert.equal(topFor('x'), 56); });
test('view shows token, date, status, net and a bill link only when paid', () => {
  const b = { tokenNo: 7, businessDate: '2026-12-16', grandTotal: 250, customerKey: 'K1', paid: false };
  let v = view(b, 'CONFIRMED', 'Confirmed', '');
  assert.deepEqual([v.token, v.date, v.status, v.net, v.billUrl], [7, '16-12-2026', 'Confirmed', '249', '']);
  v = view({ ...b, paid: true }, 'CONFIRMED', 'Paid', '');
  assert.equal(v.billUrl, '/api/v4/bill/K1');
  assert.equal(view(null), null);
});
