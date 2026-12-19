// Feature: confetti-notices - the little confetti burst when a message / warning / error panel goes away. Pure (testable).

const PALETTE = {
  info: ['#f0c445', '#fff6d2', '#a06be0', '#ffffff', '#6a2aa0'],
  warn: ['#f28500', '#ffd29a', '#f0c445', '#ffffff', '#c45f00'],
  error: ['#d9453b', '#ffb3ab', '#f0c445', '#ffffff', '#7a1610'],
};

/** Small repeatable random numbers - the same seed always gives the same burst. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** count pieces flying out from the middle. dx/dy in px, rot in degrees, delay in ms. Never more than 28 (light on old PCs). */
export function makeBurst(kind, seed, count) {
  const n = Math.max(0, Math.min(28, count == null ? 22 : count));
  const r = rng(seed);
  const colors = PALETTE[kind] || PALETTE.info;
  const out = [];
  for (let i = 0; i < n; i++) {
    const angle = r() * Math.PI * 2, dist = 50 + r() * 90;
    out.push({
      dx: Math.round(Math.cos(angle) * dist), dy: Math.round(Math.sin(angle) * dist * 0.8 + 30 + r() * 40),     // confetti drifts down a little
      rot: Math.round(r() * 720 - 360), delay: Math.round(r() * 80), color: colors[Math.floor(r() * colors.length)],
      w: 5 + Math.floor(r() * 5), h: 3 + Math.floor(r() * 5), round: r() < 0.3,
    });
  }
  return out;
}

/** Items that were on screen before and are gone now. */
export const removed = (before, after) => before.filter((b) => !after.some((a) => a.id === b.id));
