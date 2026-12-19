import test from 'node:test';
import assert from 'node:assert/strict';
import { isPhoneEdge, shouldShow, messageFor } from './mobileSwitch.js';

const EDGA = 'Mozilla/5.0 (Linux; Android 13; Pixel) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 EdgA/120.0';
const CHROME = 'Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36';
const PC = 'Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36 Edg/120.0';
test('phone Edge is recognised, PC Edge and phone Chrome are not', () => { assert.equal(isPhoneEdge(EDGA), true); assert.equal(isPhoneEdge(PC), false); assert.equal(isPhoneEdge(CHROME), false); });
test('shown once only', () => { assert.equal(shouldShow(EDGA, false), true); assert.equal(shouldShow(EDGA, true), false); });
test('message falls back to English', () => { assert.match(messageFor('xx'), /Mobile version/); assert.ok(messageFor('kn').length > 10); });
