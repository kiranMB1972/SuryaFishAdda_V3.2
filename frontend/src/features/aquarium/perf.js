// Feature: aquarium - the performance governor. The aquarium is decoration: it must NEVER slow the ordering screen.
// It measures its own frame time and steps down by itself on slow PCs (old school / hotel machines), up again when there is room.
// Pure (testable): feed it the real frame times in milliseconds.

export const LEVELS = [
  // V2.1: the tank now fills the whole screen, so each step down also draws at a lower resolution (scale) and drops the scale pattern (detail)
  { fps: 30, decor: 1, bubbles: 1, rays: true, scale: 1, detail: true, slices: 16, weeds: 1 },        // 0 full
  { fps: 24, decor: 0.5, bubbles: 0.5, rays: false, scale: 0.75, detail: false, slices: 11, weeds: 0.6 },   // 1 lighter
  { fps: 15, decor: 0, bubbles: 0.25, rays: false, scale: 0.6, detail: false, slices: 8, weeds: 0.35 },     // 2 light
  { fps: 2, decor: 0, bubbles: 0, rays: false, scale: 0.5, detail: false, slices: 6, weeds: 0.2 },         // 3 nearly still (one gentle frame every half second)
];

export function createGovernor(opts) {
  const slowMs = (opts && opts.slowMs) || 30;      // average frame above this -> step down
  const fastMs = (opts && opts.fastMs) || 16;      // average below this for a long time -> step up
  let level = (opts && opts.start) || 0;
  let n = 0, sum = 0, fastRuns = 0;
  // V6.0: no more see-saw. V5.2 could step 0 -> 1 -> 0 -> 1 ... every few seconds on a busy PC, and each step re-sized the picture
  // (the "repeated blurring"). A level this PC has fallen from twice is not climbed back to; climbing also needs a longer calm (10 runs).
  const falls = {};
  return {
    level: () => level,
    settings: () => LEVELS[level],
    /** Report how long the last frame took (draw + step). Returns the (possibly new) level. */
    frame(ms) {
      sum += ms; n++;
      if (n >= 20) {
        const avg = sum / n; n = 0; sum = 0;
        if (avg > slowMs && level < LEVELS.length - 1) { falls[level] = (falls[level] || 0) + 1; level++; fastRuns = 0; }
        else if (avg < fastMs) { if (++fastRuns >= 10 && level > 0 && (falls[level - 1] || 0) < 2) { level--; fastRuns = 0; } }
        else fastRuns = 0;
      }
      return level;
    },
  };
}
