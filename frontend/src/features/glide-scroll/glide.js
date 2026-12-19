// Feature: glide-scroll (V2.1) - the up / down arrows (and the welcome auto-scroll) move the page like a slow, easy glide,
// never a jump. Pure maths first (testable with node), then a small rAF driver.

export const TAP_MS = 1000;          // one tap glides for one second
export const HOLD_AFTER_MS = 280;    // a press longer than this is a "hold" (continuous glide)
export const MAX_SPEED = 560;        // px per second while holding (easy, readable pace)
export const RAMP_MS = 900;          // from rest to full speed in this time

export const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/** Where one tap ends: 55 % of the screen up or down, kept inside the page. */
export function tapTarget(current, dir, viewport, maxY) { return Math.max(0, Math.min(maxY, current + dir * Math.round(viewport * 0.55))); }

/** Speed while the button is held: eases in from 0 to MAX_SPEED. */
export function holdSpeed(heldMs) { return MAX_SPEED * easeInOutCubic(Math.max(0, Math.min(1, heldMs / RAMP_MS))); }

/** After letting go the speed fades out smoothly (exponential). */
export function coast(speed, dtSec) { const v = speed * Math.exp(-dtSec * 6); return v < 6 ? 0 : v; }

/** Position at progress k (0..1) of a glide from y0 to y1. */
export const glideAt = (y0, y1, k) => y0 + (y1 - y0) * easeInOutCubic(Math.max(0, Math.min(1, k)));

// ---------------- DOM driver ----------------
let raf = 0;
const maxScroll = () => Math.max(0, (document.documentElement.scrollHeight || 0) - window.innerHeight);
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export function stopGlide() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

/** Glide the window to y over ms milliseconds (a newer glide replaces an older one). */
export function glideTo(y, ms) {
  stopGlide();
  const y0 = window.scrollY || window.pageYOffset || 0, y1 = Math.max(0, Math.min(maxScroll(), y));
  if (Math.abs(y1 - y0) < 2) return;
  if (reduced()) { window.scrollTo(0, y1); return; }
  const t0 = performance.now(), d = ms || TAP_MS;
  const tick = (now) => { const k = (now - t0) / d; window.scrollTo(0, glideAt(y0, y1, k)); raf = k < 1 ? requestAnimationFrame(tick) : 0; };
  raf = requestAnimationFrame(tick);
}

/** One tap on an arrow. */
export function tap(dir) { glideTo(tapTarget(window.scrollY || 0, dir, window.innerHeight, maxScroll()), TAP_MS); }

/** Holding an arrow: returns release(), which lets the page coast to a soft stop. */
export function hold(dir) {
  stopGlide();
  const t0 = performance.now();
  let last = t0, speed = 0, held = true;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    speed = held ? holdSpeed(now - t0) : coast(speed, dt);
    const y = (window.scrollY || 0) + dir * speed * dt, max = maxScroll();
    window.scrollTo(0, Math.max(0, Math.min(max, y)));
    const atEnd = (dir < 0 && y <= 0) || (dir > 0 && y >= max);
    raf = (speed > 0 && !atEnd) || held ? requestAnimationFrame(tick) : 0;
  };
  raf = requestAnimationFrame(tick);
  return () => { held = false; };
}

/** Keep an element comfortably in view (used by the welcome text while it is typed). */
export function glideIntoView(el, ms) {
  if (!el) return;
  const r = el.getBoundingClientRect(), vh = window.innerHeight, margin = Math.round(vh * 0.14);
  if (r.bottom <= vh - margin && r.top >= 0) return;                                    // already visible
  glideTo((window.scrollY || 0) + r.bottom - (vh - margin), ms || 700);
}
