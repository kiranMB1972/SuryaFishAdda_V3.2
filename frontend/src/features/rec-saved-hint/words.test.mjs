import test from 'node:test';
import assert from 'node:assert/strict';
import { HINT_30 } from './words.js';
test('every language has both hint sentences, each carrying the {name} of the file', () => {
  assert.equal(Object.keys(HINT_30).length, 13);
  Object.entries(HINT_30).forEach(([l, v]) => { ['recWhere', 'recWhereDl'].forEach((k) => assert.ok(v[k] && v[k].includes('{name}'), l + ' ' + k)); });
});
test('the English hint names MP4', () => { assert.match(HINT_30.en.recWhere, /MP4/); });
