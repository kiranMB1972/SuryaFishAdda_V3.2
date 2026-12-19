// Feature: run-log (V2.2) - the browser's log queue. Pure (no DOM): the sender and the timers are handed in, so node can test it.
// It collects what the pages did, cuts it short, joins repeats, and sends it to the server in small batches. It can never break a page:
// a failed send keeps the lines for the next try (at most 200), and every call swallows its own problems.

export const MAX_TEXT = 280;
export const PER_MINUTE = 100;           // the page's own limit (the server has one too: 150)

const cut = (v, n) => { const s = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '...' : s; };

export function createLogger(opts) {
  const o = opts || {};
  const send = o.send || (() => Promise.resolve(true));
  const now = o.now || Date.now;
  const setT = o.setTimeout || setTimeout, clearT = o.clearTimeout || clearTimeout;
  const flushMs = o.flushMs || 4000, maxQueue = o.maxQueue || 200, maxBatch = o.maxBatch || 40, repeatMs = o.repeatMs || 3000;
  let queue = [], timer = null, busy = false, winStart = 0, winCount = 0, dropped = 0;
  const last = {};                                              // key -> { at, n, ev } for joining repeats

  function push(ev) { queue.push(ev); while (queue.length > maxQueue) queue.shift(); }

  function log(kind, action, detail, ms) {
    try {
      const t = now();
      if (t - winStart >= 60000) { if (dropped > 0) push({ k: 'w', a: 'client-limit', d: dropped + ' lines were left out in the last minute (too many)' }); winStart = t; winCount = 0; dropped = 0; }
      const key = kind + '|' + action + '|' + cut(detail, 80);
      const l = last[key];
      if (l && t - l.at < repeatMs) { l.n++; l.ev.d = cut(detail, MAX_TEXT - 12) + ' (x' + l.n + ')'; l.at = t; return; }   // the same line again: one line with a count
      if (++winCount > PER_MINUTE) { dropped++; return; }
      const ev = { k: kind || 'i', a: cut(action, 40), d: cut(detail, MAX_TEXT) };
      if (ms != null && isFinite(ms)) ev.ms = Math.round(ms);
      last[key] = { at: t, n: 1, ev };
      push(ev);
      schedule();
    } catch (e) { /* never */ }
  }

  function schedule() { if (timer == null) timer = setT(() => { timer = null; flush(); }, flushMs); }

  /** Send what is waiting. Resolves true when nothing is left or the server took it. */
  function flush() {
    if (busy || queue.length === 0) return Promise.resolve(true);
    busy = true;
    const batch = queue.splice(0, maxBatch);
    let p;
    try { p = Promise.resolve(send(batch)); } catch (e) { p = Promise.resolve(false); }
    return p.then((ok) => { if (ok === false) { queue = batch.concat(queue).slice(-maxQueue); } return ok !== false; }, () => { queue = batch.concat(queue).slice(-maxQueue); return false; })
      .then((r) => { busy = false; if (queue.length) schedule(); return r; });
  }

  /** The page is closing: hand everything over at once (synchronously) to a beacon-style sender. */
  function flushNow(beacon) { if (timer != null) { clearT(timer); timer = null; } if (queue.length && beacon) { try { beacon(queue.splice(0, queue.length)); } catch (e) { /* never */ } } }

  return { log, flush, flushNow, size: () => queue.length };
}

/** "http://x/assets/index-Cetz6BOL.js?v=1" -> "index-Cetz6BOL.js" : only the file name is ever logged (no query, no token). */
export function fileName(url) { const s = String(url || '').split('#')[0].split('?')[0]; const i = s.lastIndexOf('/'); return i < 0 ? s : s.slice(i + 1); }

/** An error event -> one short line: message, file:line:col and the first stack line. */
export function errorLine(message, source, line, col, stack) {
  const where = source ? fileName(source) + ':' + (line || 0) + ':' + (col || 0) : '';
  const first = stack ? String(stack).split('\n').slice(1, 2).join('').trim() : '';
  return cut(message, 160) + (where ? ' at ' + where : '') + (first ? ' | ' + cut(first, 80) : '');
}

/** Only the useful numbers of a page load. */
export function loadLine(t) { return 'dom ' + Math.round(t.domMs) + 'ms, load ' + Math.round(t.loadMs) + 'ms'; }
