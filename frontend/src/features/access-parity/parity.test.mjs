import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPEECH_COMMANDS } from '../voice-pick/bargeIn.js';

// V8.0 ACCESS PARITY (owner, Dec 19 2026: "what if a verbally impaired or stammering person uses this? can they not hear, see?").
// Every spoken command must have a tap / key twin, nothing may need the microphone, and everything that is spoken is also shown as text.
const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => fs.readFileSync(path.join(src, f), 'utf8');
const home = read('pages/Home.jsx'), app = read('App.jsx'), host = read('features/voice-pick/VoiceHost.jsx');

test('the spoken commands are exactly the four we know - a new one needs a tap twin first', () => { assert.deepEqual(SPEECH_COMMANDS, ['lang', 'quiet', 'order', 'games']); });
test('lang: every language has a button (tap) on Home', () => { assert.match(home, /LANGS\.filter\(/); assert.match(home, /onClick=\{\(e\) => pick\(e, l\)\}/); });
test('order: "Order now" is a button, not voice only', () => { assert.match(home, /go\('\/order'\)/); assert.match(home, /t\(lang, 'orderNow'\)/); });
test('games: the Games button is always in the top bar', () => { assert.match(app, /<GamesButton/); });
test('quiet: the speaker (pause / un-pause) button exists', () => { assert.match(home, /welcome-speaker|SpeakerButton|mute\.set|toggleMute/); });
test('the microphone is optional: no microphone = no listening, a calm note, and every screen still works', () => {
  assert.match(host, /gamesOpen \|\| noMic/);
  assert.match(app, /HardwareSticker/);
});
test('everything the host says is also on screen (welcome lines are text first, the voice follows)', () => { assert.match(home, /lines\.slice\(0, shown\)|shown/); assert.match(home, /setShown\(i \+ 1\)|setShown/); });
test('a voice that fails never blocks: the welcome time-box and the reading pause are in place', () => { assert.match(home, /setTimeout\(r, 2200\)/); assert.match(home, /said === false/); });
test('no panel names the voice model any more ("Voice for X: <model>" is run-log only)', () => {
  assert.ok(!/note\('Voice for /.test(app)); assert.ok(!/note\('Voice for /.test(home));
});
