// Feature: run-log (V2.2) - starts the browser-side logging. Imported once by main.jsx. Everything the HTML / JS / CSS of the pages do is reported:
//   page views, load times of every JS and CSS file, files that failed to load, JavaScript errors and exceptions, rejected promises, console errors and warnings,
//   slow moments (long tasks), offline / online, tab hidden / visible, and anything the app reports itself with the window event "fishadda:log" {k, a, d, ms}.
// Sent to POST /api/v22/clientlog (Java: v22/runlog). Cannot break a page: every part is wrapped; no feature of the app depends on it.
import { createLogger, fileName, errorLine, loadLine } from './logger.js';

const URL_PATH = '/api/v22/clientlog';

function sendXhr(batch) {
  return new Promise((resolve) => {
    try {
      const x = new XMLHttpRequest();
      x.open('POST', URL_PATH, true);
      x.setRequestHeader('Content-Type', 'application/json');
      x.timeout = 5000;
      x.onload = () => resolve(x.status >= 200 && x.status < 300);
      x.onerror = x.ontimeout = () => resolve(false);
      x.send(JSON.stringify({ events: batch }));
    } catch (e) { resolve(false); }
  });
}
function beacon(batch) {
  try { if (navigator.sendBeacon) { navigator.sendBeacon(URL_PATH, new Blob([JSON.stringify({ events: batch })], { type: 'application/json' })); return; } } catch (e) { /* fall through */ }
  try { const x = new XMLHttpRequest(); x.open('POST', URL_PATH, false); x.setRequestHeader('Content-Type', 'application/json'); x.send(JSON.stringify({ events: batch })); } catch (e) { /* never */ }
}

export const runLog = createLogger({ send: sendXhr });
let started = false;
const route = () => (window.location.hash || '#/').slice(1) || '/';

export function startRunLog() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const L = runLog.log;
  try {
    const ua = navigator.userAgent || '';
    const edge = /Edg\/([\d.]+)/.exec(ua);
    L('i', 'client-info', (edge ? 'Edge ' + edge[1] : 'not Edge: ' + ua.slice(0, 60)) + ', screen ' + window.screen.width + 'x' + window.screen.height + ', window ' + window.innerWidth + 'x' + window.innerHeight + ', lang ' + (navigator.language || '?') + (navigator.onLine === false ? ', OFFLINE' : ''));
    L('i', 'page-view', route());
    window.addEventListener('hashchange', () => L('i', 'page-view', route()));

    // JavaScript errors / exceptions, and files (script, css, image) that failed to load (capture phase: resource errors do not bubble)
    window.addEventListener('error', (e) => {
      const t = e && e.target;
      if (t && t !== window && t.tagName) { L('e', 'resource-failed', t.tagName.toLowerCase() + ' ' + fileName(t.src || t.href)); return; }
      L('x', 'js-error', errorLine(e && e.message, e && e.filename, e && e.lineno, e && e.colno, e && e.error && e.error.stack));
    }, true);
    window.addEventListener('unhandledrejection', (e) => { const r = e && e.reason; L('x', 'promise-rejected', errorLine(r && r.message ? r.message : r, '', 0, 0, r && r.stack)); });

    // console.error / console.warn of any library (guarded so the logger can never log itself)
    let inside = false;
    ['error', 'warn'].forEach((m) => {
      const orig = console[m];
      if (typeof orig !== 'function') return;
      console[m] = function () {
        if (!inside) { inside = true; try { L(m === 'error' ? 'e' : 'w', 'console-' + m, Array.prototype.slice.call(arguments).map((a) => (a && a.message) || String(a)).join(' ')); } catch (x) { /* never */ } inside = false; }
        return orig.apply(console, arguments);
      };
    });

    window.addEventListener('offline', () => L('w', 'offline', 'the browser lost its connection'));
    window.addEventListener('online', () => L('i', 'online', 'the connection is back'));
    document.addEventListener('visibilitychange', () => L('i', document.hidden ? 'tab-hidden' : 'tab-visible', route()));
    window.addEventListener('fishadda:log', (e) => { const d = (e && e.detail) || {}; L(d.k || 'i', d.a || 'event', d.d, d.ms); });

    // how long the page and every JS / CSS file took (once, a moment after the load)
    const afterLoad = () => setTimeout(() => {
      try {
        const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || null;
        if (nav) L('i', 'page-load', loadLine({ domMs: nav.domContentLoadedEventEnd, loadMs: nav.loadEventEnd }), nav.loadEventEnd);
        const res = (performance.getEntriesByType && performance.getEntriesByType('resource')) || [];
        res.filter((r) => /\.(js|css)(\?|$)/i.test(r.name)).slice(0, 30).forEach((r) => {
          L(r.duration > 1500 ? 'w' : 'i', r.duration > 1500 ? 'asset-slow' : 'asset-loaded', fileName(r.name) + (r.transferSize ? ' ' + Math.round(r.transferSize / 1024) + ' KB' : ''), r.duration);
        });
      } catch (e) { /* never */ }
    }, 1200);
    if (document.readyState === 'complete') afterLoad(); else window.addEventListener('load', afterLoad);

    // moments when the page froze for 0.3 s or more (at most one line every 10 s)
    try {
      if (typeof PerformanceObserver !== 'undefined') {
        let lastLong = 0;
        const po = new PerformanceObserver((list) => list.getEntries().forEach((en) => { const t = Date.now(); if (en.duration >= 300 && t - lastLong > 10000) { lastLong = t; L('w', 'long-task', 'the page was busy for ' + Math.round(en.duration) + ' ms on ' + route(), en.duration); } }));
        po.observe({ entryTypes: ['longtask'] });
      }
    } catch (e) { /* not supported in this browser: fine */ }

    window.addEventListener('pagehide', () => runLog.flushNow(beacon));
  } catch (e) { /* the logger never breaks the page */ }
}
