// Feature: edge-handoff - links printed in the command window carry ?open=edge. Ctrl+click opens the PC's default browser
// (often Chrome); the page then asks this PC's Java service to open ONE fresh Microsoft Edge window instead.
// A plain address pasted into Chrome has no marker and simply works in Chrome.

/** {requested, route} from the address. route = the #/page the link pointed to ('' = home). */
export function parseHandoff(search, hash) {
  const q = String(search || '').replace(/^\?/, '').split('&');
  const requested = q.some((p) => p === 'open=edge');
  const h = String(hash || '');
  return { requested, route: /^#\/[A-Za-z0-9/_-]{0,40}$/.test(h) ? h : '' };
}

/** The address without the marker (so a refresh or a bookmark does not hand off again). */
export function cleanAddress(pathname, search, hash) {
  const rest = String(search || '').replace(/^\?/, '').split('&').filter((p) => p && p !== 'open=edge');
  return pathname + (rest.length ? '?' + rest.join('&') : '') + (hash || '');
}

/** What the hand-off screen says, from the server's answer. */
export function outcome(reply) {
  if (reply && reply.opened) return 'OPENED';
  if (reply && reply.reason === 'THIS_PC_ONLY') return 'CONTINUE';          // a phone / another PC used the link: just run the app here
  return 'FALLBACK';                                                          // launcher missing or failed: offer the microsoft-edge: link
}
