// Feature: login-bubbles (V4.0) - bubbles rise on the Hotel admin login screen; a tap (or reaching the top) pops one into water drops
// that spread outwards, fall a little and fade. Pure step logic (no DOM) so node can test it.
export const MAX_BUBBLES = 14;
export const DROPS_PER_POP = 9;

export function makeBubble(w, h, rnd = Math.random) {
  return { x: rnd() * w, y: h + 20, r: 10 + rnd() * 22, vy: 0.4 + rnd() * 0.9, wob: rnd() * 6.28, pop: false };
}
/** Drops fly outwards from the bubble in a ring (+ a little random), then gravity and fade. */
export function popDrops(b, rnd = Math.random) {
  return Array.from({ length: DROPS_PER_POP }, (_, i) => {
    const a = (i / DROPS_PER_POP) * Math.PI * 2 + rnd() * 0.4, sp = 1.4 + rnd() * 2.2;
    return { x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, r: 1.5 + rnd() * 2.5 };
  });
}
/** One frame: moves bubbles/drops; returns { bubbles, drops, popped } (bubbles that reached the top pop by themselves). */
export function step(state, w, h, dt = 1, rnd = Math.random) {
  const popped = [];
  const bubbles = [];
  state.bubbles.forEach((b) => {
    const nb = { ...b, y: b.y - b.vy * dt, wob: b.wob + 0.04 * dt };
    nb.x = b.x + Math.sin(nb.wob) * 0.4;
    if (nb.pop || nb.y < 30 + nb.r) popped.push(nb); else bubbles.push(nb);
  });
  if (bubbles.length < MAX_BUBBLES && rnd() < 0.03 * dt) bubbles.push(makeBubble(w, h, rnd));
  const drops = state.drops.concat(popped.flatMap((b) => popDrops(b, rnd)))
    .map((d) => ({ ...d, x: d.x + d.vx * dt, y: d.y + d.vy * dt, vy: d.vy + 0.08 * dt, vx: d.vx * 0.985, life: d.life - 0.022 * dt }))
    .filter((d) => d.life > 0);
  return { bubbles, drops, popped: popped.length };
}
/** Index of the bubble under a tap, or -1. */
export const hit = (bubbles, x, y) => bubbles.findIndex((b) => (b.x - x) ** 2 + (b.y - y) ** 2 <= (b.r + 6) ** 2);
