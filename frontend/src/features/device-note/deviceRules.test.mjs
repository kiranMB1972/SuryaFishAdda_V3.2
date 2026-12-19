import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, message, shouldShow } from './deviceRules.js';

const EDGA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 EdgA/120.0';
const PCEDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36 Edg/120.0';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';
const TAB = 'Mozilla/5.0 (Linux; Android 12; SM-T500) AppleWebKit/537.36 Chrome/120 Safari/537.36';
test('phone Edge', () => assert.deepEqual(describe(EDGA, 5), { kind: 'phone', os: 'Android', browser: 'Edge' }));
test('PC Edge', () => assert.deepEqual(describe(PCEDGE, 0), { kind: 'pc', os: 'Windows', browser: 'Edge' }));
test('iPhone Safari and an iPad that says it is a Mac', () => { assert.equal(describe(IPHONE, 5).kind, 'phone'); assert.deepEqual(describe(IPAD, 5), { kind: 'tablet', os: 'iOS', browser: 'Safari' }); assert.equal(describe(IPAD, 0).kind, 'pc'); });
test('an Android without "Mobile" is a tablet', () => assert.equal(describe(TAB, 5).kind, 'tablet'));
test('odd input never throws', () => { assert.equal(describe(null, null).kind, 'pc'); assert.equal(describe('', 0).browser, 'this browser'); });
test('message names device, system and browser; Kannada exists; shown once', () => {
  assert.match(message(describe(EDGA, 5), 'en'), /a phone \(Android · Edge\) - mobile view is on\./);
  assert.match(message(describe(PCEDGE, 0), 'en'), /a PC \/ laptop \(Windows · Edge\)/);
  assert.ok(message(describe(PCEDGE, 0), 'kn').includes('ಪಿಸಿ'));
  assert.equal(shouldShow(null), true); assert.equal(shouldShow('1'), false);
});
