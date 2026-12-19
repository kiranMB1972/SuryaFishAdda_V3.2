import test from 'node:test';
import assert from 'node:assert/strict';
import { hw, monthShort } from './words.js';

const CODES = ['en', 'kn', 'ta', 'te', 'ml', 'hi', 'ur', 'ar', 'fa', 'sa', 'tcy', 'kok', 'es', 'fr', 'it', 'pt'];
const KEYS = ['hotelAdmin', 'on', 'off', 'mute', 'exact', 'good', 'rough', 'finding', 'locOff', 'none', 'stop', 'again', 'open', 'map', 'close', 'gmaps'];
test('every one of the 16 languages has every word', () => { CODES.forEach((c) => KEYS.forEach((k) => assert.ok(hw(c, k) && hw(c, k) !== k, c + ' ' + k))); });
test('a language that is not there falls back to English', () => { assert.equal(hw('xx', 'hotelAdmin'), 'Hotel admin'); assert.equal(hw('xx', 'nothing'), 'nothing'); });
test('Tulu and Konkani use the Kannada words; the other languages really differ from English', () => { assert.equal(hw('tcy', 'on'), hw('kn', 'on')); ['kn', 'ta', 'hi', 'ar', 'fr'].forEach((c) => assert.notEqual(hw(c, 'hotelAdmin'), hw('en', 'hotelAdmin'))); });
test('month is short and never empty', () => { const m = monthShort(new Date(2026, 11, 17), 'en-IN', 'Dec'); assert.ok(m.length >= 3); assert.equal(monthShort(new Date(2026, 11, 17), 'zz-invalid-locale-xx', 'Dec').length > 0, true); });
