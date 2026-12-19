import { test } from 'node:test';
import assert from 'node:assert/strict';
import { platformOf, isEdgeUa, needsGate, edgeLink, normMode, storeLink, phoneTtsHint, inAppBrowser } from './mobileEdge.js';

const CHROME_ANDROID = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const EDGE_ANDROID = CHROME_ANDROID + ' EdgA/131.0.0.0';
const EDGE_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/131.0 Mobile/15E148 Safari/605.1.15';
const SAFARI_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const EDGE_PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const CHROME_PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

test('Edge is recognised on every device (V3.2 bug: phone Edge was taken for "not Edge")', () => {
  assert.ok(isEdgeUa(EDGE_ANDROID)); assert.ok(isEdgeUa(EDGE_IOS)); assert.ok(isEdgeUa(EDGE_PC));
  assert.ok(!isEdgeUa(CHROME_ANDROID)); assert.ok(!isEdgeUa(SAFARI_IOS)); assert.ok(!isEdgeUa(CHROME_PC));
});

test('platforms', () => {
  assert.equal(platformOf(CHROME_ANDROID), 'android');
  assert.equal(platformOf(SAFARI_IOS), 'ios');
  assert.equal(platformOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), 'ios');   // iPad
  assert.equal(platformOf(CHROME_PC), 'desktop');
});

test('only phones that are not Edge see the gate, and never when the mode is off', () => {
  assert.ok(needsGate(CHROME_ANDROID, 5, 'strict'));
  assert.ok(needsGate(SAFARI_IOS, 5, 'prefer'));
  assert.ok(!needsGate(EDGE_ANDROID, 5, 'strict'));
  assert.ok(!needsGate(CHROME_PC, 0, 'strict'));          // PCs keep the V3.2 behaviour
  assert.ok(!needsGate(CHROME_ANDROID, 5, 'off'));
});

test('unknown mode means strict (the owner wants Edge)', () => {
  assert.equal(normMode('PREFER'), 'prefer'); assert.equal(normMode(''), 'strict'); assert.equal(normMode('nonsense'), 'strict');
});

test('Android link opens the same address in the Edge app, Play Store when Edge is missing', () => {
  const l = edgeLink('android', 'https://suryafishadda-v4.onrender.com/#/order');
  assert.ok(l.startsWith('intent://suryafishadda-v4.onrender.com/#Intent;scheme=https;package=com.microsoft.emmx;'));
  assert.ok(l.includes('S.browser_fallback_url=' + encodeURIComponent('https://play.google.com/store/apps/details?id=com.microsoft.emmx')));
  assert.ok(l.endsWith(';end'));
});

test('iPhone and PC links', () => {
  assert.equal(edgeLink('ios', 'https://a.onrender.com/x?y=1'), 'microsoft-edge-https://a.onrender.com/x?y=1');
  assert.equal(edgeLink('desktop', 'https://a.onrender.com/'), 'microsoft-edge:https://a.onrender.com/');
  assert.equal(edgeLink('android', 'not a url'), null);
  assert.ok(storeLink('ios').includes('apps.apple.com')); assert.ok(storeLink('android').includes('play.google.com'));
});

test('phone voice hint names the language and the right settings', () => {
  assert.ok(phoneTtsHint('Tamil', CHROME_ANDROID).includes('Speech Services by Google'));
  assert.ok(phoneTtsHint('Tamil', CHROME_ANDROID).includes('Tamil'));
  assert.ok(phoneTtsHint('Tamil', SAFARI_IOS).includes('Spoken Content'));
});

test('WhatsApp in-app browser is recognised', () => {
  assert.ok(inAppBrowser(CHROME_ANDROID + ' WhatsApp/2.24'));
  assert.ok(!inAppBrowser(CHROME_ANDROID));
});
