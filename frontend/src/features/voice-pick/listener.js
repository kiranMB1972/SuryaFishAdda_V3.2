// Feature: voice-pick (V6.0) - one quiet, continuous listener (Edge's own speech service). Used by the Home screen (language names)
// and the Games window (game names, "Exit"). It runs ONLY while it is wanted, rests when the tab is hidden, and gives up cleanly
// (the screen works exactly as before, with taps) when there is no internet, no microphone or no listening in this browser.
import { senseDevice } from '../device-sense/deviceSense.js';
import { networkState, reconnectDelay } from './bargeIn.js';

let settingsP = null;
/** The settings from application.properties (fishadda.voice-pick.*), read once per page. */
export function voiceSettings() {
  if (!settingsP) settingsP = fetch('/api/v6/voice-pick').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((s) => s || { enabled: false, listenNow: false, lockSeconds: 8, games: false, hdSound: true });
  return settingsP;
}
export const report = (what, said) => {
  try { const d = senseDevice(); fetch('/api/v6/voice-pick/heard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ what, said, device: d ? d.kind + '/' + d.browser : '' }) }).catch(() => {}); } catch (e) { /* never */ }
};

export function canListenHere() {
  const d = senseDevice();
  const R = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  return !!R && !!(d && d.canListen) && (typeof navigator === 'undefined' || navigator.onLine !== false);
}

/**
 * Start listening. onHeard(alternatives[]) gets every final result (best guess first). onState('on' | 'off' | 'offline' | 'reconnecting' | 'blocked').
 * Returns stop(). Locale en-IN: language and game names are English words to it, and Indian names ("Tamizh") come out in Latin letters.
 */
export function startListening(onHeard, onState = () => {}, locale = 'en-IN', onInterim = null) {   // V6.1: + onInterim(words so far)
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R || !canListenHere()) { onState('off'); return () => {}; }
  let r = null, stopped = false, retry = 0, timer = 0, fails = 0, netFails = 0;
  const begin = () => {
    if (stopped) return;
    if (document.hidden) { timer = setTimeout(begin, 1500); return; }                // rest while the tab is hidden
    if (navigator.onLine === false) { onState('offline'); timer = setTimeout(begin, 10000); return; }
    r = new R();
    r.lang = locale; r.continuous = true; r.interimResults = !!onInterim; r.maxAlternatives = 4;
    r.onstart = () => { fails = 0; netFails = 0; onState('on'); };
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (!res.isFinal) { if (onInterim && res[0]) { try { onInterim(res[0].transcript); } catch (x) { /* page */ } } continue; }
        const alts = []; for (let k = 0; k < res.length; k++) if (res[k] && res[k].transcript) alts.push(res[k].transcript);
        if (alts.length) { try { onHeard(alts); } catch (x) { /* the page's business */ } }
      }
    };
    r.onerror = (e) => {
      const code = e && e.error;
      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') { stopped = true; onState('blocked'); }
      else if (code === 'network') { netFails++; onState(networkState(navigator.onLine)); retry = navigator.onLine === false ? 10000 : reconnectDelay(netFails); }   // V7.1: online = a short service hiccup, not 'needs the internet'
      else if (code === 'aborted') retry = 3000;                                    // another listener (Speak your order) took the mic
      else retry = 400;                                                             // no-speech: just listen again
    };
    r.onend = () => {
      r = null; if (stopped) { onState('off'); return; }
      fails++; const wait = Math.max(retry, fails > 5 ? 5000 : 250); retry = 0;
      timer = setTimeout(begin, wait);
    };
    try { r.start(); } catch (x) { timer = setTimeout(begin, 2000); }
  };
  begin();
  return () => { stopped = true; clearTimeout(timer); if (r) { try { r.abort(); } catch (x) { /* already stopped */ } } onState('off'); };
}
