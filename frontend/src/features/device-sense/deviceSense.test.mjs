import test from 'node:test';
import assert from 'node:assert/strict';
import { classify } from './deviceSense.js';

const WIN_EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0';
const ANDROID_EDGE = 'Mozilla/5.0 (Linux; Android 14; SM-A146B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 EdgA/131.0';
const ANDROID_TAB = 'Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

test('laptop, desktop and unknown PC', () => {
  assert.equal(classify({ ua: WIN_EDGE, battery: true }).kind, 'laptop');
  assert.equal(classify({ ua: WIN_EDGE, battery: false }).kind, 'desktop');
  assert.equal(classify({ ua: WIN_EDGE }).kind, 'pc');
});
test('phone and tablet', () => {
  const p = classify({ ua: ANDROID_EDGE, touchPoints: 5, width: 390, height: 844, listen: true, edge: true });
  assert.equal(p.kind, 'phone'); assert.equal(p.handheld, true); assert.equal(p.canListen, false);   // Edge on a phone cannot listen
  assert.equal(classify({ ua: ANDROID_TAB, touchPoints: 5, width: 1280, height: 800 }).kind, 'tablet');
});
test('phone in desktop-site mode is still a phone', () => {
  assert.equal(classify({ ua: WIN_EDGE, touchPoints: 5, width: 412, height: 900, coarse: true }).kind, 'phone');
});
test('PC Edge can listen', () => { assert.equal(classify({ ua: WIN_EDGE, listen: true, edge: true }).canListen, true); });
