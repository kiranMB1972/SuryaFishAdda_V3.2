import test from 'node:test';
import assert from 'node:assert/strict';
import { isHls, nativeHls, needsLibrary, hlsWhy } from './hlsHelper.js';

test('HLS addresses are recognised', () => { assert.equal(isHls('https://x/live/a.m3u8'), true); assert.equal(isHls('https://x/a.m3u8?t=1'), true); assert.equal(isHls('https://x/a.mp3'), false); assert.equal(isHls(null), false); });
test('Safari-like audio needs no library, Chrome / Edge-like does', () => {
  const safari = { canPlayType: () => 'maybe' }, edge = { canPlayType: () => '' };
  assert.equal(nativeHls(safari), true); assert.equal(nativeHls(edge), false);
  assert.equal(needsLibrary('https://x/a.m3u8', edge), true); assert.equal(needsLibrary('https://x/a.m3u8', safari, false), false); assert.equal(needsLibrary('https://x/a.m3u8', safari, true), true); assert.equal(needsLibrary('https://x/a.mp3', edge), false);
});
test('reason text', () => { assert.equal(hlsWhy({ type: 'networkError', details: 'manifestLoadError' }), 'HLS networkError manifestLoadError'); assert.equal(hlsWhy(null), 'HLS error '); });
