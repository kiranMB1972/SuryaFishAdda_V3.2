// Feature: voice-pick V7.1 "barge-in" - pure rules (tested with node). Owner, Dec 18 2026: "the voice listener is always listening and
// randomly the user can choose the voice ... switching must be narrated by Sobhana". While the WELCOME is being read the listener keeps
// listening: a short, clear command (a language name, Order, Games, Stop) cuts the welcome and acts at once. What the app itself is
// saying is never a command: a heard line whose words are all in the spoken text is an echo and is dropped.
import { norm } from './words.js';

export const MAX_WORDS = 4;                                   // a command is short; a long heard line during speech is noise or echo
export const SPEECH_COMMANDS = ['lang', 'quiet', 'order', 'games'];

const wordsOf = (s) => norm(s).split(' ').filter(Boolean);

/** True when every heard word is in the text that is being spoken (the loudspeaker came back into the microphone). */
export function isEcho(heard, spoken) {
  const h = wordsOf(heard);
  if (!h.length) return true;
  const have = new Set(wordsOf(spoken));
  return h.every((w) => have.has(w));
}

/** While the welcome is read: may this heard line act as the command `cmd`? */
export function acceptDuringSpeech(alts, spoken, cmd) {
  if (!cmd || SPEECH_COMMANDS.indexOf(cmd.type) < 0) return false;
  const best = (alts || [])[0];
  const n = wordsOf(best).length;
  if (n < 1 || n > MAX_WORDS) return false;
  return !isEcho(best, spoken);
}

/**
 * Switch lock: the SAME language heard again within sameMs is one utterance (the recogniser's repeat); a DIFFERENT language may follow
 * after anyMs (a quick second thought). The old lock blocked everything for 8 seconds - no random switching.
 */
export function createSwitchLock(sameMs, anyMs, now = () => Date.now()) {
  let code = '', at = null;
  return {
    take(c) {
      const t = now();
      if (at !== null && c === code && t - at < sameMs) return false;
      if (at !== null && c !== code && t - at < anyMs) return false;
      code = c; at = t; return true;
    },
  };
}

/** The short English line Sobhana says before the welcome of the new language. */
export const switchLine = (english) => (english ? 'Switching to ' + english + '.' : '');

/** The listener's trouble: no internet only when the browser itself says offline; otherwise a short service hiccup - reconnect quietly. */
export function networkState(onLine) { return onLine === false ? 'offline' : 'reconnecting'; }
export function reconnectDelay(fails) { return Math.min(1500 * Math.max(1, fails), 10000); }
