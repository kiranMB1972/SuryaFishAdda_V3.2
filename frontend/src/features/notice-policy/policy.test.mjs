import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_POLICY, mergePolicy, lifeFor, isRepeat, onceSkip, expired, limit } from './policy.js';

test('server numbers are used when sane, ignored when silly', () => {
  assert.equal(mergePolicy({ ceilingMs: 20000 }).ceilingMs, 20000);
  assert.equal(mergePolicy({ ceilingMs: 5 }).ceilingMs, DEFAULT_POLICY.ceilingMs);
  assert.equal(mergePolicy({ maxLifeMs: { info: 4000 } }).maxLifeMs.info, 4000);
  assert.equal(mergePolicy({ maxLifeMs: { info: 'x' } }).maxLifeMs.info, DEFAULT_POLICY.maxLifeMs.info);
  assert.deepEqual(mergePolicy(null), DEFAULT_POLICY);
});
test('life: kind default, caller value capped by the ceiling, 0 = sticky', () => {
  assert.deepEqual(lifeFor('info', null), { life: 6000, sticky: false });
  assert.deepEqual(lifeFor('error', null), { life: 12000, sticky: false });
  assert.deepEqual(lifeFor('warn', 999999), { life: 30000, sticky: false });
  assert.deepEqual(lifeFor('warn', 0), { life: 0, sticky: true });
});
test('the same text again within 1.5 s is a repeat, later it is not', () => {
  const items = [{ kind: 'info', text: 'Voice for Sanskrit', flash: 1000 }];
  assert.equal(isRepeat(items, 'info', 'Voice for Sanskrit', 2000), true);
  assert.equal(isRepeat(items, 'info', 'Voice for Sanskrit', 2600), false);
  assert.equal(isRepeat(items, 'warn', 'Voice for Sanskrit', 1100), false);
});
test('say-it-once: same value is skipped, a changed value shows', () => {
  const seen = { voice: 'sa|Swara' };
  assert.equal(onceSkip(seen, 'voice', 'sa|Swara'), true);
  assert.equal(onceSkip(seen, 'voice', 'kn|Sapna'), false);
  assert.equal(onceSkip(seen, 'other', 'x'), false);
  assert.equal(onceSkip(seen, undefined, 'x'), false);
});
test('watchdog: an old non-sticky notice is expired, a sticky one is not', () => {
  const items = [{ id: 1, born: 0, sticky: false }, { id: 2, born: 0, sticky: true }, { id: 3, born: 29000, sticky: false }];
  assert.deepEqual(expired(items, 31000).map((x) => x.id), [1]);
});
test('at most maxShown panels, newest kept', () => {
  const items = [1, 2, 3, 4, 5, 6].map((id) => ({ id }));
  assert.deepEqual(limit(items).map((x) => x.id), [3, 4, 5, 6]);
});
