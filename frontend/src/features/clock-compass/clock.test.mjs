import test from 'node:test';
import assert from 'node:assert/strict';
import { dateText, timeText, dayText, comeBackKey, needleAngle } from './clockText.js';

const d = new Date(2026, 11, 10, 22, 8, 5);
test("owner's format: DD-Mon-YYYY HH:MI:SS", () => { assert.equal(dateText(d), '10-Dec-2026'); assert.equal(timeText(d), '22:08:05'); });
test('day name in the chosen language, English when the browser cannot', () => {
  assert.equal(dayText(d, 'en-IN'), 'Thursday'); assert.ok(dayText(d, 'kn-IN').length > 0); assert.equal(dayText(d, 'zz-ZZ-bad!!').length > 0, true);
});
test('closed message: before 6 AM "this morning at 6", after 10 PM "tomorrow morning"', () => {
  assert.equal(comeBackKey(3), 'comeBackSoon'); assert.equal(comeBackKey(22), 'comeBack'); assert.equal(comeBackKey(23), 'comeBack');
});
test('compass: no sensor = north up; a heading turns the needle the other way', () => {
  assert.equal(needleAngle(null), 0); assert.equal(needleAngle('x'), 0); assert.equal(needleAngle(90), 270); assert.equal(needleAngle(0), 0); assert.equal(needleAngle(720), 0);
});
