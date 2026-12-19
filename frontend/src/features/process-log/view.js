// Feature: process-log - the Admin tab's pure logic (what to ask the server, how a line is shown). Testable with node.

export const VIEWS = [
  { key: 'failures', label: 'Failures', level: 'ERROR' },
  { key: 'warnings', label: 'Warnings and failures', level: 'WARN' },
  { key: 'all', label: 'Everything', level: 'INFO' },
];
export const SOURCES = [['', 'All processes'], ['R', 'R reports'], ['KONG', 'Kong gateway'], ['CAMEL', 'Camel routes'], ['AI', 'Spring AI'], ['JAVA', 'Java services'], ['WEB', 'Pages (HTML, JS, CSS)']];

export function queryFor(viewKey, source, limit) {
  const v = VIEWS.find((x) => x.key === viewKey) || VIEWS[0];
  const q = ['level=' + v.level, 'limit=' + Math.max(1, Math.min(limit || 200, 1000))];
  if (source) q.push('source=' + encodeURIComponent(source));
  return '/api/admin/process-log?' + q.join('&');
}

/** "812ms" / "4.1 s" / "" */
export function durationText(ms) {
  if (ms == null || ms < 0) return '';
  return ms >= 1000 ? (ms / 1000).toFixed(1) + ' s' : ms + ' ms';
}

/** Colour class of a line: only ERROR is a failure. */
export const levelClass = (level) => (level === 'ERROR' ? 'pl-error' : level === 'WARN' ? 'pl-warn' : 'pl-info');

/** What an empty list means (so an empty "Failures" view reads as good news, not as a broken screen). */
export function emptyText(viewKey) {
  return viewKey === 'failures' ? 'No failures. Nothing has broken since the application started.' : 'Nothing logged yet for this choice.';
}
