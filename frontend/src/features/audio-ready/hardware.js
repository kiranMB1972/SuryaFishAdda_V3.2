// Feature: audio-ready (V8.0) - SOUND FIRST. The speaker is what every visitor needs (they listen); the microphone is an optional extra.
// Owner, Dec 19 2026: his PC has speakers and no microphone - the app must treat the speaker as the primary hardware of the 8093 page and the
// microphone as optional, and nobody (deaf, hard of hearing, unable to speak, stammering) may ever be blocked. Pure rules + one small watcher.
// Read-only: this never touches the speech engine (lib/voice.js, vendor/speech.js) - it only counts the PC's audio devices.
import { micState, NO_MIC_TEXT } from '../mic-ready/micCheck.js';
export { NO_MIC_TEXT };
export const NO_SPEAKER_TEXT = 'No speaker found on this PC - sound is off. Everything is shown as text and captions.';

/** devices = navigator.mediaDevices.enumerateDevices(). 'yes' | 'none' | 'unknown'. An empty list (browser keeps the list private) is 'unknown', never a false alarm. */
export function speakerState(devices) {
  if (!Array.isArray(devices)) return 'unknown';
  if (devices.some((d) => d && d.kind === 'audiooutput')) return 'yes';
  return devices.length ? 'none' : 'unknown';
}

/** What to show, speaker first. Returns [{ id, text }] - empty when all is well. The microphone is optional: it only ever gets a calm note. */
export function stickers(speaker, mic) {
  const out = [];
  if (speaker === 'none') out.push({ id: 'speaker', text: NO_SPEAKER_TEXT });
  if (mic === 'none') out.push({ id: 'mic', text: NO_MIC_TEXT });
  return out;
}

/** Sound-first summary for the run log / help: what this PC can do. */
export function abilities(speaker, mic) {
  return { listen: speaker !== 'none', speak: mic === 'yes', touchAndKeysAlwaysWork: true };
}

/** Calls onChange({ speaker, mic }) now and when a device is plugged in or removed. Returns stop(). `md` is injectable for tests. */
export function watchHardware(onChange, md) {
  const m = md || (typeof navigator !== 'undefined' ? navigator.mediaDevices : null);
  if (!m || !m.enumerateDevices) { onChange({ speaker: 'unknown', mic: 'unknown' }); return () => {}; }
  let last = '', dead = false;
  const look = () => m.enumerateDevices().then((d) => ({ speaker: speakerState(d), mic: micState(d) })).catch(() => ({ speaker: 'unknown', mic: 'unknown' }))
    .then((s) => { const key = s.speaker + '|' + s.mic; if (!dead && key !== last) { last = key; onChange(s); } });
  look();
  if (m.addEventListener) m.addEventListener('devicechange', look);
  return () => { dead = true; if (m.removeEventListener) m.removeEventListener('devicechange', look); };
}
