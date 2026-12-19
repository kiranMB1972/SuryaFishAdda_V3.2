import test from 'node:test';
import assert from 'node:assert/strict';
import { complaintQuery, todayText, verdict } from './query.js';

test('request address: token digits only, words cut to 80, window 1..120 (default 15)', () => {
  assert.equal(complaintQuery('10-Dec-2026', ' 14a ', '', 15), '/api/admin/v24/complaint?day=10-Dec-2026&token=14&window=15');
  assert.ok(complaintQuery('10-Dec-2026', '', 'fish fry', 0).endsWith('words=fish%20fry&window=15'));
  assert.ok(complaintQuery('10-Dec-2026', null, 'x'.repeat(200), 999).includes('window=120'));
  assert.equal(complaintQuery('10-Dec-2026', null, 'x'.repeat(200), 5).split('words=')[1].split('&')[0].length, 80);
});
test('today as DD-Mon-YYYY', () => { assert.equal(todayText(new Date(2026, 11, 3)), '03-Dec-2026'); });
test('verdict sentence: not found / clean / problems', () => {
  assert.match(verdict({ order: [], problems: [] }, '14'), /not in the logs/);
  assert.match(verdict({ order: [{}], problems: [] }, '14'), /no problem/);
  assert.match(verdict({ order: [{}], problems: [{ level: 'ERROR' }, { level: 'WARN' }] }, '14'), /1 error\(s\) and 1 warning/);
  assert.equal(verdict(null), '');
});
