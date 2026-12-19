import test from 'node:test';
import assert from 'node:assert/strict';
import { placeLabel, stationLabel, widthCh } from './airLabel.js';

test('state button names the place', () => { assert.equal(placeLabel('Karnataka'), 'Karnataka'); assert.equal(placeLabel('Tamil Nadu'), 'Chennai'); assert.equal(placeLabel('Maharashtra'), 'Mumbai'); assert.equal(placeLabel('Andhra Pradesh'), 'Andhra'); assert.equal(placeLabel(null), ''); });
test('station label drops the state front and the bitrate tail', () => {
  assert.equal(stationLabel('Karnataka · Air FM Rainbow Bangalore (95 kbps)'), 'AIR FM Rainbow Bangalore');
  assert.equal(stationLabel('Karnataka · AIR Mysuru'), 'AIR Mysuru');
  assert.equal(stationLabel(''), '');
});
test('width grows with the text and is capped', () => { assert.equal(widthCh('AIR'), 7); assert.equal(widthCh('x'.repeat(80)), 30); assert.ok(widthCh('Karnataka') > widthCh('AIR')); });
