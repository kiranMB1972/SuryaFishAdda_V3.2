import test from 'node:test';
import assert from 'node:assert/strict';
import { homeCommand, flashText, guideDue, shouldSaySorry, GUIDE_HOME } from './host.js';

test('home commands', () => {
  assert.deepEqual(homeCommand(['Kannada']), { type: 'lang', code: 'kn' });
  assert.deepEqual(homeCommand(['show games']), { type: 'games' });
  assert.deepEqual(homeCommand(['International']), { type: 'intl' });
  assert.deepEqual(homeCommand(['order now']), { type: 'order' });
  assert.deepEqual(homeCommand(['what can I say']), { type: 'help' });
  assert.deepEqual(homeCommand(['stop']), { type: 'quiet' });
  assert.equal(homeCommand(['the weather is nice today']), null);
  assert.deepEqual(homeCommand(['Tamil games']), { type: 'lang', code: 'ta' });     // a language name wins
});
test('flash text shows what was heard', () => {
  assert.equal(flashText({ type: 'lang', code: 'kn' }, 'kannada', 'Kannada'), 'Kannada');
  assert.equal(flashText(null, 'banana please'), '“banana please” ?');
  assert.equal(flashText({ type: 'games' }), 'Games');
});
test('guide timing and polite sorry', () => {
  assert.equal(guideDue(0, 1000), true); assert.equal(guideDue(1000, 60000), false); assert.equal(guideDue(1000, 182000), true);
  assert.equal(shouldSaySorry('banana', 0, 1), true);
  assert.equal(shouldSaySorry('we are talking about many things here', 0, 1), false);
  assert.equal(shouldSaySorry('banana', 1000, 20000), false);
  assert.ok(GUIDE_HOME.join(' ').includes('Kannada') && GUIDE_HOME.join(' ').includes('Games') && GUIDE_HOME.join(' ').includes('International'));
});
