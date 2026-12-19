// Feature: esc-twice - "press Esc twice" detector. Pure logic first (testable), a tiny DOM installer second.

/** press() returns true on the second Esc inside windowMs; the pair is then used up (a third Esc starts a new pair). */
export function createDoubleEsc(opts) {
  const windowMs = (opts && opts.windowMs) || 700;
  const now = (opts && opts.now) || (() => Date.now());
  let last = -Infinity;
  return {
    press() {
      const t = now();
      const hit = t - last <= windowMs;
      last = hit ? -Infinity : t;
      return hit;
    },
  };
}

/** Calls handler(event) on every double Esc anywhere in the page. Returns the function that removes the listener. */
export function installDoubleEsc(handler, target) {
  const el = target || window;
  const d = createDoubleEsc();
  const on = (e) => { if (e.key === 'Escape' && d.press()) handler(e); };
  el.addEventListener('keydown', on, true);
  return () => el.removeEventListener('keydown', on, true);
}
