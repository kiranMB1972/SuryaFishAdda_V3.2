import test from 'node:test';
import assert from 'node:assert/strict';
import { isEcho, acceptDuringSpeech, createSwitchLock, switchLine, networkState, reconnectDelay } from './bargeIn.js';

test('echo: all heard words are in the spoken text', () => {
  assert.equal(isEcho('Switching to Tamil', 'Switching to Tamil.'), true);
  assert.equal(isEcho('tamil', 'Say Kannada, Tamil or Telugu'), true);
  assert.equal(isEcho('Telugu', 'welcome to Surya Fish Adda'), false);
  assert.equal(isEcho('', 'anything'), true);
});
test('a short language command cuts the welcome', () => {
  assert.equal(acceptDuringSpeech(['Tamil'], 'ಸೂರ್ಯ ಫಿಶ್ ಅಡ್ಡಾ ಸ್ವಾಗತ', { type: 'lang', code: 'ta' }), true);
  assert.equal(acceptDuringSpeech(['order now'], 'welcome to Surya Fish Adda', { type: 'order' }), true);
  assert.equal(acceptDuringSpeech(['stop'], 'welcome', { type: 'quiet' }), true);
});
test('echo, long lines, answers and unknown commands never cut the welcome', () => {
  assert.equal(acceptDuringSpeech(['welcome to Surya'], 'welcome to Surya Fish Adda', { type: 'lang', code: 'en' }), false);
  assert.equal(acceptDuringSpeech(['please can you switch to Tamil now sir'], 'x', { type: 'lang', code: 'ta' }), false);
  assert.equal(acceptDuringSpeech(['Tamil'], 'x', { type: 'help' }), false);
  assert.equal(acceptDuringSpeech(['Tamil'], 'x', null), false);
  assert.equal(acceptDuringSpeech([], 'x', { type: 'lang', code: 'ta' }), false);
});
test('switch lock: same language once, a different one soon after', () => {
  let t = 0; const lock = createSwitchLock(8000, 1200, () => t);
  assert.equal(lock.take('ta'), true);
  t = 500; assert.equal(lock.take('ta'), false);          // the recogniser repeating itself
  t = 700; assert.equal(lock.take('hi'), false);          // too quick
  t = 1500; assert.equal(lock.take('hi'), true);          // a second thought
  t = 3000; assert.equal(lock.take('hi'), false);
  t = 9600; assert.equal(lock.take('hi'), true);
});
test('narration line and listener trouble wording', () => {
  assert.equal(switchLine('Tamil'), 'Switching to Tamil.');
  assert.equal(switchLine(''), '');
  assert.equal(networkState(false), 'offline');
  assert.equal(networkState(true), 'reconnecting');
  assert.equal(networkState(undefined), 'reconnecting');
  assert.equal(reconnectDelay(1), 1500); assert.equal(reconnectDelay(3), 4500); assert.equal(reconnectDelay(20), 10000);
});
