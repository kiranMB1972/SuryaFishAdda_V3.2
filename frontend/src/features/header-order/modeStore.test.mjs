import test from 'node:test';
import assert from 'node:assert/strict';
import { get, set, reset, subscribe } from './modeStore.js';

test('buttons in the header and the name box share one state', () => {
  let n = 0; const off = subscribe(() => { n += 1; });
  set({ mode: 'native' }); assert.equal(get().mode, 'native'); assert.equal(n, 1);
  set({ mode: 'native' }); assert.equal(n, 1);                      // no change, no noise
  set({ kb: true, ready: true }); assert.equal(get().kb, true);
  reset(); assert.deepEqual(get(), { mode: 'en', kb: false, ready: false });
  const before = n; off(); set({ mode: 'native' }); assert.equal(n, before);
  reset();
});
