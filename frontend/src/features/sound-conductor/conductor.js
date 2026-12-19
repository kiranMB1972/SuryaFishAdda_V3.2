// Feature: sound-conductor (V2.4) - the ONE owner of the speaker, so the devotional radio and the narration never clash.
// Owner's decisions (Dec 10 2026): while any narration / notice speaks, the song DIPS to about 10 % (not paused); when the voice ends the
// song waits 1.5 s and comes back up over 2 s; while the customer speaks the order (microphone) the song PAUSES fully, so the
// microphone hears only the customer; Esc / a stopped narration brings it back at once.
// Pure state machine: feed it events and the time, read the target volume / pause. No DOM, no timers inside -> fully testable.

export const DUCK = 10;            // % volume under the narration
export const DOWN_MS = 500;        // fade down
export const HOLD_MS = 1500;       // rest after the voice ends
export const UP_MS = 2000;         // fade up
export const MS_PER_CHAR = 95;     // watchdog: old Edge sometimes never says "finished" - after this long the song comes back anyway
export const WATCH_SPARE_MS = 3000;

export function createConductor(base) {
  const s = { base: clampVol(base == null ? 60 : base), vol: clampVol(base == null ? 60 : base), speaking: 0, mic: false, endedAt: -1e12, deadline: 0, last: null };
  return {
    /** A voice starts (on = true) or ends (false). chars = length of the sentence (for the watchdog). now = ms. */
    speech(on, chars, now) {
      if (on) { s.speaking = 1; s.deadline = now + Math.max(1500, (chars || 40) * MS_PER_CHAR) + WATCH_SPARE_MS; }
      else if (s.speaking) { s.speaking = 0; s.endedAt = now; }
    },
    /** The narration was stopped on purpose (Esc twice, mute, leaving the page): no rest, the song returns now. */
    stopped(now) { s.speaking = 0; s.endedAt = now - HOLD_MS; },
    mic(on) { s.mic = !!on; },
    setBase(v) { s.base = clampVol(v); },
    /** Call every ~100 ms while the radio plays. Returns { volume, paused } - apply them to the player only when they change. */
    step(now) {
      if (s.speaking && now > s.deadline) { s.speaking = 0; s.endedAt = now - HOLD_MS; }      // the watchdog
      const ducked = s.speaking || now - s.endedAt < HOLD_MS;
      const target = ducked ? Math.min(DUCK, s.base) : s.base;
      const dt = s.last == null ? 100 : Math.max(0, Math.min(1000, now - s.last));
      s.last = now;
      const span = Math.max(1, s.base - Math.min(DUCK, s.base));
      if (s.vol > target) s.vol = Math.max(target, s.vol - span * dt / DOWN_MS);
      else if (s.vol < target) s.vol = Math.min(target, s.vol + span * dt / UP_MS);
      return { volume: Math.round(s.vol), paused: s.mic };
    },
    state: () => ({ ...s }),
  };
}

function clampVol(v) { const n = Number(v); return isFinite(n) ? Math.max(0, Math.min(100, n)) : 60; }

/** The radio may come on by itself between 6 and 9 in the morning (after the first tap), unless switched off today. */
export function morningAuto(hour, offToday) { return hour >= 6 && hour < 9 && !offToday; }

/** Language changed while a song plays: switch after this song (owner's choice), or at once when nothing is playing. */
export function switchNow(playing) { return !playing; }
