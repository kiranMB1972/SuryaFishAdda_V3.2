import test from 'node:test';
import assert from 'node:assert/strict';
import { phaseOf, qrAmount, upiLink, mergePayees, allVerified } from './logic.js';

test('phases', () => {
  assert.equal(phaseOf({ bulk: true, paid: true }), 'PAID');
  assert.equal(phaseOf({ bulk: true, claimed: true, verified: true }), 'CLAIMED');
  assert.equal(phaseOf({ bulk: true, verified: false }), 'TEST');
  assert.equal(phaseOf({ bulk: true, verified: true }), 'PAY');
  assert.equal(phaseOf({ bulk: false, verified: false }), 'PAY');      // a normal order never waits for the Rs 1 check
});
test('Rs 1 while testing, the bill afterwards', () => { assert.equal(qrAmount('TEST', 6030), 1); assert.equal(qrAmount('PAY', 6030), 6030); });
test('the standard UPI deep link', () => {
  assert.equal(upiLink('8217740188@upi', 'Surya Fish Adda (Test)', 1, 'token 7'), 'upi://pay?pa=8217740188%40upi&pn=Surya%20Fish%20Adda%20(Test)&am=1.00&cu=INR&tn=token%207');
  assert.equal(upiLink(null, 'x', 1), null);
});
test('payees get their UPI id from the Java service', () => {
  const m = mergePayees([{ name: 'Test', mobile: '+918217740188', vpa: '' }], { payees: [{ mobile: '+918217740188', vpa: '8217740188@upi', source: 'GUESS', verified: false }] });
  assert.equal(m[0].vpa, '8217740188@upi'); assert.equal(m[0].source, 'GUESS'); assert.equal(m[0].verified, false);
  assert.equal(mergePayees([{ mobile: '+919845674576', vpa: 'x@ybl' }], { payees: [] })[0].vpa, 'x@ybl');
});
test('verified only when every payee is verified', () => {
  assert.equal(allVerified({ payees: [{ verified: true }, { verified: true }] }), true);
  assert.equal(allVerified({ payees: [{ verified: true }, { verified: false }] }), false);
  assert.equal(allVerified({ payees: [] }), false); assert.equal(allVerified(null), false);
});
