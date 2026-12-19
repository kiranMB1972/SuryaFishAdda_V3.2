import test from 'node:test';
import assert from 'node:assert/strict';
import { summary, tone, actionLabel, approvable } from './dispatchAdmin.js';

test('summary and tone', () => {
  const c = { sent: 5, queued: 0, retry: 1, failed: 0 };
  assert.equal(summary(c), '5 sent, 0 waiting, 1 retrying, 0 failed');
  assert.equal(tone(c), 'warn'); assert.equal(tone({ ...c, failed: 2 }), 'bad'); assert.equal(tone({ sent: 1, queued: 0, retry: 0, failed: 0 }), 'ok'); assert.equal(tone(null), 'ok');
});
test('advice buttons', () => { assert.equal(actionLabel('demote:twilio'), 'Approve: move down'); assert.equal(approvable('info'), false); assert.equal(approvable('resend-failed'), true); });
