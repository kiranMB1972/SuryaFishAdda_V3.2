import test from 'node:test';
import assert from 'node:assert/strict';
import { eligible, net, stateOf, pollMs, text } from './retest.js';

test('only a bill above Rs 1 can be tested', () => { assert.equal(eligible(250), true); assert.equal(eligible(1), false); assert.equal(eligible('x'), false); });
test('net is reduced only after the hotel confirmed', () => {
  assert.equal(net(250, 'NONE'), '250.00'); assert.equal(net(250, 'CLAIMED'), '250.00'); assert.equal(net(250, 'confirmed'), '249.00'); assert.equal(net(1, 'CONFIRMED'), '1.00');
});
test('unknown state is NONE; polling only while waiting', () => { assert.equal(stateOf('zzz'), 'NONE'); assert.equal(pollMs('CLAIMED'), 6000); assert.equal(pollMs('CONFIRMED'), 0); });
test('text falls back to English', () => { assert.equal(text('xx', 'paid1'), 'I paid Rs 1'); assert.ok(text('kn', 'paid1').length > 3); });

test('V7.3 owner wording: the Rs 1 test message, and no "I paid" step needed', () => {
  assert.equal(text('en', 'how'), 'Rs 1 Test payment (If done) will be deducted in your final bill');
  assert.ok(!/Scan the QR below/.test(text('en', 'how')));
  assert.ok(/₹1/.test(text('kn', 'how')));
});
