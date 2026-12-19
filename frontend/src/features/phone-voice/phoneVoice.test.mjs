import test from 'node:test';
import assert from 'node:assert/strict';
import { chromeIntent, keyboardMicHint, offerChrome, isAndroid } from './phoneVoice.js';

test('chrome intent keeps the address and names the Chrome package', () => {
  assert.equal(chromeIntent('https://x.onrender.com/#/'), 'intent://x.onrender.com/#/#Intent;scheme=https;package=com.android.chrome;end');
  assert.match(chromeIntent('http://192.168.1.5:8093'), /scheme=http;/);
});
test('hint text and the Android-only offer', () => {
  assert.match(keyboardMicHint('xx'), /microphone/); assert.ok(keyboardMicHint('kn').length > 20);
  assert.equal(offerChrome('Linux; Android 13 EdgA/120', false), true);
  assert.equal(offerChrome('Linux; Android 13 Chrome/120', true), false);
  assert.equal(offerChrome('iPhone EdgiOS/120', false), false);
  assert.equal(isAndroid(null), false);
});
