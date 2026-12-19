import test from 'node:test';
import assert from 'node:assert/strict';
import { createLogger, fileName, errorLine, loadLine, MAX_TEXT, PER_MINUTE } from './logger.js';

function rig(extra) {
  const sent = []; let t = 1000; const timers = [];
  const lg = createLogger(Object.assign({ send: (b) => { sent.push(b); return Promise.resolve(true); }, now: () => t,
    setTimeout: (f) => { timers.push(f); return timers.length; }, clearTimeout: () => {} }, extra));
  return { lg, sent, timers, tick: (ms) => { t += ms; }, fire: async () => { const f = timers.shift(); if (f) f(); await new Promise((r) => setImmediate(r)); } };
}

test('lines are queued, then sent together in one batch', async () => {
  const r = rig(); r.lg.log('i', 'page-view', '/order'); r.lg.log('w', 'long-task', '400 ms');
  assert.equal(r.sent.length, 0); await r.fire();
  assert.equal(r.sent.length, 1); assert.equal(r.sent[0].length, 2); assert.equal(r.sent[0][0].a, 'page-view');
});
test('the same line again within 3 seconds is one line with a count', async () => {
  const r = rig(); r.lg.log('e', 'console-error', 'boom'); r.tick(500); r.lg.log('e', 'console-error', 'boom'); r.tick(500); r.lg.log('e', 'console-error', 'boom');
  await r.fire(); assert.equal(r.sent[0].length, 1); assert.match(r.sent[0][0].d, /\(x3\)$/);
  r.tick(5000); r.lg.log('e', 'console-error', 'boom'); await r.fire(); assert.equal(r.sent[1].length, 1, 'after a pause it is a new line');
});
test('text is cut, newlines removed, ms is rounded', async () => {
  const r = rig(); r.lg.log('i', 'x', 'a\nb\r\n' + 'z'.repeat(1000), 12.7); await r.fire();
  const e = r.sent[0][0]; assert.ok(e.d.length <= MAX_TEXT + 3); assert.ok(!/[\r\n]/.test(e.d)); assert.equal(e.ms, 13);
});
test('a failed send keeps the lines for the next try; the queue is capped', async () => {
  let ok = false; const r = rig({ send: (b) => Promise.resolve(ok), maxQueue: 5 });
  for (let i = 0; i < 9; i++) r.lg.log('i', 'a' + i, 'd' + i);
  await r.fire(); assert.equal(r.lg.size(), 5, 'nothing lost beyond the cap, newest kept');
  ok = true; await r.fire(); await r.fire(); assert.equal(r.lg.size(), 0);
});
test('a thrown or rejected send never breaks the page', async () => {
  const r = rig({ send: () => { throw new Error('x'); } }); r.lg.log('i', 'a', 'b'); await r.fire(); assert.equal(r.lg.size(), 1);
  const q = rig({ send: () => Promise.reject(new Error('net')) }); q.lg.log('i', 'a', 'b'); await q.fire(); assert.equal(q.lg.size(), 1);
});
test('a flood is limited per minute and reported once', async () => {
  const r = rig({ maxQueue: 1000, maxBatch: 1000 }); for (let i = 0; i < PER_MINUTE + 50; i++) r.lg.log('i', 'a', 'line ' + i);
  assert.equal(r.lg.size(), PER_MINUTE); r.tick(61000); r.lg.log('i', 'after', 'x'); await r.fire();
  const all = r.sent.flat(); assert.ok(all.some((e) => e.a === 'client-limit' && /50 lines/.test(e.d)));
});
test('closing the page hands everything to the beacon at once', () => {
  const r = rig(); r.lg.log('i', 'a', 'b'); let got = null; r.lg.flushNow((b) => { got = b; }); assert.equal(got.length, 1); assert.equal(r.lg.size(), 0);
});
test('only file names are logged - never a query or a token', () => {
  assert.equal(fileName('http://h/assets/index-Cetz6BOL.js?token=secret#x'), 'index-Cetz6BOL.js'); assert.equal(fileName(''), '');
});
test('error and load lines are short and useful', () => {
  assert.equal(errorLine('x is undefined', 'http://h/assets/a.js?v=1', 10, 4, 'TypeError: x\n    at f (a.js:10:4)'), 'x is undefined at a.js:10:4 | at f (a.js:10:4)');
  assert.equal(loadLine({ domMs: 120.4, loadMs: 480.9 }), 'dom 120ms, load 481ms');
});
