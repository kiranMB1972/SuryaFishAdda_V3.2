// Feature: sound-conductor (V2.4) - the signal the voice engine sends: window event "fishadda:sound" {what: 'speech'|'mic'|'stop', on, chars}.
// lib/voice.js calls these (one hook line each); the radio listens. Never throws: a sound signal must never break speaking.
export function soundSignal(what, on, chars) {
  try { window.dispatchEvent(new CustomEvent('fishadda:sound', { detail: { what, on: !!on, chars: chars || 0 } })); } catch (e) { /* tests / old browsers */ }
}
