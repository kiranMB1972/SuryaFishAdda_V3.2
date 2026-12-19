import test from 'node:test';
import assert from 'node:assert/strict';
import { isStopGesture, speakerAction } from './welcomeControl.js';

test('double-click on the selected language stops; on another language it does not', () => {
  assert.equal(isStopGesture('kn', 'kn'), true);
  assert.equal(isStopGesture('ta', 'kn'), false);
});
test('speaker icon: stop while playing, replay when silent', () => {
  assert.equal(speakerAction(true), 'stop'); assert.equal(speakerAction(false), 'replay');
});
