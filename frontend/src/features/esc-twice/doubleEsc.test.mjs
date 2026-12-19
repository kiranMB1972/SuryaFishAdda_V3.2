import test from 'node:test';
import assert from 'node:assert/strict';
import { createDoubleEsc } from './doubleEsc.js';

test('second Esc inside the window is a double Esc', () => {
  let t = 0; const d = createDoubleEsc({ windowMs: 700, now: () => t });
  assert.equal(d.press(), false); t = 300; assert.equal(d.press(), true);
});
test('too slow is not a double Esc, and the pair is used up', () => {
  let t = 0; const d = createDoubleEsc({ windowMs: 700, now: () => t });
  d.press(); t = 900; assert.equal(d.press(), false); t = 1000; assert.equal(d.press(), true); t = 1100; assert.equal(d.press(), false);
});
