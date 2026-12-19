// V6.0 games - the live engine sound (Web Audio). Only the F1 and bike games use it; it is made while the game runs and closed with it.
import { startKitSound } from './kitAudio.js';      // V7.0: real recordings

/** What the device's sound output can do (read once, then closed again). */
export function soundCaps() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return { none: true };
    const ac = new AC();
    const caps = { sampleRate: ac.sampleRate, channels: (ac.destination && ac.destination.maxChannelCount) || 2 };
    ac.close && ac.close();
    return caps;
  } catch (e) { return { none: true }; }
}

/** V7.0: real recordings (kitAudio.js, howler.js). V6.1's synthesised raceAudio.js was removed (owner: "cat whine"). */
export function startEngine(view, level) { return startKitSound(view, level); }
