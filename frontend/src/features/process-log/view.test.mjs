import test from 'node:test';
import assert from 'node:assert/strict';
import { queryFor, durationText, levelClass, emptyText } from './view.js';

test('Failures is the default view and asks for ERROR only', () => {
  assert.equal(queryFor('failures', '', 200), '/api/admin/process-log?level=ERROR&limit=200');
  assert.equal(queryFor('nonsense', '', 200), '/api/admin/process-log?level=ERROR&limit=200');
});
test('other views and a process filter', () => {
  assert.equal(queryFor('all', 'KONG', 50), '/api/admin/process-log?level=INFO&limit=50&source=KONG');
  assert.ok(queryFor('warnings', '', 20).includes('level=WARN'));
});
test('the limit stays between 1 and 1000', () => { assert.ok(queryFor('all', '', 99999).includes('limit=1000')); assert.ok(queryFor('all', '', 0).includes('limit=200')); });
test('durations', () => { assert.equal(durationText(-1), ''); assert.equal(durationText(null), ''); assert.equal(durationText(812), '812 ms'); assert.equal(durationText(4120), '4.1 s'); });
test('only ERROR is shown as a failure', () => { assert.equal(levelClass('ERROR'), 'pl-error'); assert.equal(levelClass('WARN'), 'pl-warn'); assert.equal(levelClass('INFO'), 'pl-info'); });
test('an empty Failures view is good news', () => { assert.ok(emptyText('failures').startsWith('No failures')); });
