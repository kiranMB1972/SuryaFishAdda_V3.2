// Top-right message / warning / error panels - the ONLY place the app shows notices.
// Every notice is also SPOKEN (V1.1): App.jsx plugs in the speaker with the current voice language.
import { DEFAULT_POLICY, mergePolicy, lifeFor, isRepeat, onceSkip, expired, limit } from '../features/notice-policy/policy.js';
const listeners = new Set();
let policy = DEFAULT_POLICY;                 // V2.1: replaced by the numbers from GET /api/v21/notice-policy (see App.jsx)
const onceSeen = {};                         // V2.1: "say it once" notices - key -> last value shown
let watchdog = null;
export function setPolicy(server) { policy = mergePolicy(server); }
let speaker = null;
export function setSpeaker(fn) { speaker = fn; }
let seq = 0;
let items = [];
// V7.1 (owner, Dec 18 2026: the screen recording showed the app's own hint text and recorded the wrong voices): while a screen recording runs, info / warning
// notices are neither shown nor spoken (they go to the run log); errors still show. The recording keeps only the page and the translator's voice.
let recording = false;
export function setRecording(on) { recording = !!on; if (recording) { items = items.filter((x) => x.kind === 'error'); emit(); } }
export const isRecording = () => recording;

function emit() { listeners.forEach((fn) => fn(items)); }

export function subscribe(fn) { listeners.add(fn); fn(items); return () => listeners.delete(fn); }

/**
 * kind: 'info' | 'warn' | 'error'. Same text already shown -> it is refreshed (flashes again), not stacked.
 * opts.lang  = language of the text (default: the current voice language); opts.silent = show without speaking.
 */
export function notify(kind, text, ms, opts) {
  const o = opts || {};
  const now = Date.now();
  if (recording && kind !== 'error') { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k: kind === 'warn' ? 'w' : 'i', a: 'held-while-recording', d: String(text).slice(0, 120) } })); } catch (e) { /* never */ } return null; }
  // V2.1 conditions: a "say it once" notice with the same value, or the very same text a moment ago, is not shown or spoken again
  if (onceSkip(onceSeen, o.once, o.onceValue)) return null;
  if (isRepeat(items, kind, text, now, policy)) return null;
  if (o.once != null) onceSeen[o.once] = o.onceValue;
  if (speaker && !o.silent) { try { speaker(kind, o.say || text, o.lang); } catch (e) { /* never block a notice */ } }
  const { life, sticky } = lifeFor(kind, ms, policy);
  const existing = items.find((x) => x.kind === kind && x.text === text);
  const id = existing ? existing.id : ++seq;
  const flash = now;
  items = existing ? items.map((x) => (x.id === id ? { ...x, flash, sticky } : x)) : limit([...items, { id, kind, text, flash, born: now, sticky }], policy);
  emit();
  if (life > 0) setTimeout(() => dismiss(id, flash), life);
  startWatchdog();
  return id;
}

/** V2.1 watchdog: whatever went wrong, a non-sticky notice can never stay longer than the ceiling (no zombie panels). */
function startWatchdog() {
  if (watchdog || typeof setInterval !== 'function') return;
  watchdog = setInterval(() => {
    const dead = expired(items, Date.now(), policy);
    if (dead.length) { items = items.filter((x) => dead.indexOf(x) < 0); emit(); }
    if (!items.length) { clearInterval(watchdog); watchdog = null; }
  }, 2000);
}

export function dismiss(id, flash) {
  const before = items.length;
  items = items.filter((x) => !(x.id === id && (flash == null || x.flash === flash)));
  if (items.length !== before) emit();
}

export const info = (t, ms, o) => notify('info', t, ms, o);
export const warn = (t, ms, o) => notify('warn', t, ms, o);
export const error = (t, ms, o) => notify('error', t, ms, o);

/** Remove every notice of one kind (e.g. the address question once the address is confirmed). */
export function clear(kind) {
  const before = items.length;
  items = kind ? items.filter((x) => x.kind !== kind) : [];
  if (items.length !== before) emit();
}
