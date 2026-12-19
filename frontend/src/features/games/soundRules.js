// V6.0 games - engine sound rules (pure, testable). The sound itself is made live by the browser (engineSound.js): no audio files,
// so nothing is added to the project zip.
export const SOUND_KEY = 'fishadda.gameSound';
export const LEVELS = ['off', 'normal', 'hd'];

/** Six gears: within each gear the engine climbs from 45 % to 100 % of its top note, then drops back as the next gear goes in. */
export function gearAndRpm(speed, max, gears = 6) {
  const f = Math.max(0, Math.min(0.9999, (speed || 0) / (max || 1)));
  const g = Math.floor(f * gears);
  const within = f * gears - g;
  return { gear: g + 1, rpm: 0.45 + 0.55 * within };
}
/** The engine's note in Hz. F1 = a high scream (HD reaches ~1 kHz), bike = a deeper growl. */
export function engineHz(view, rpm, level) {
  const hi = level === 'hd';
  if (view === 'cockpit') return (hi ? 230 : 160) + rpm * (hi ? 780 : 420);
  return (hi ? 80 : 70) + rpm * (hi ? 300 : 200);
}
/** What this device can play. HD needs a proper sound output (44.1 kHz or better, stereo); else Normal is the best it gets. */
export function bestLevel(wanted, caps) {
  const w = LEVELS.indexOf(wanted) >= 0 ? wanted : 'normal';
  if (w === 'hd' && !(caps && caps.sampleRate >= 44100 && caps.channels >= 2)) return 'normal';
  if (w !== 'off' && caps && caps.none) return 'off';
  return w;
}
