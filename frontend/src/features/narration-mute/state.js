// Feature: narration-mute - one switch that stops / starts EVERY spoken narration (welcome, menu, notices, kitchen calls).
// Plain logic: storage and the "stop speaking now" action are injected, so the node tests need no browser.
// The text always stays on screen and in the top-right panels; only the voice is silenced.

const KEY = 'fishadda.muted';

export function createMute(deps = {}) {
  const store = deps.storage || null;
  const stopNow = deps.stopNow || (() => {});
  const listeners = new Set();
  let muted = false;
  try { muted = !!store && store.getItem(KEY) === '1'; } catch (e) { muted = false; }   // blocked storage must never break the page

  const apply = (v, why) => {
    if (v === muted) return muted;
    muted = v;
    try { if (store) store.setItem(KEY, v ? '1' : '0'); } catch (e) { /* private mode: it still works for this visit */ }
    if (v) { try { stopNow(); } catch (e) { /* the speech engine may be gone: still muted */ } }
    listeners.forEach((fn) => { try { fn(muted, why); } catch (e) { /* one bad listener never blocks the others */ } });
    return muted;
  };
  return {
    isMuted: () => muted,
    set: (v, why) => apply(!!v, why || 'set'),
    toggle: (why) => apply(!muted, why || 'toggle'),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

/** The one switch of the page, created on first use (so a saved "muted" is honoured before any button is drawn). */
let shared = null;
let stopAction = () => {};
export function setStopAction(fn) { stopAction = fn || (() => {}); }      // voice.js's stopSpeaking, registered by the button
export function sharedMute() {
  if (!shared) {
    let storage = null;
    try { storage = typeof window !== 'undefined' ? window.localStorage : null; } catch (e) { storage = null; }
    shared = createMute({ storage, stopNow: () => stopAction() });
  }
  return shared;
}
export function isMuted() { return sharedMute().isMuted(); }
export function resetSharedForTests() { shared = null; stopAction = () => {}; }
