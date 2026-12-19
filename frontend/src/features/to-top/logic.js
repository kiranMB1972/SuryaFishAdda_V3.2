// Feature: to-top (V2.2) - when the "back to top" button shows, and how slowly it glides. Pure (testable with node).
export const SHOW_AFTER = 260;            // px scrolled before the button appears (or 30 % of the window, whichever is larger)
export const AFTER_WELCOME_MS = 900;      // a short rest after the last welcome line, so it can be read, before the page glides up

export function shouldShow(scrollY, viewportH) { return scrollY > Math.max(SHOW_AFTER, (viewportH || 0) * 0.3); }

/** Glide time: slow and elegant - 1.8 s for a short way, up to 3.4 s for a long page. */
export function glideMs(scrollY) { return Math.round(Math.max(1800, Math.min(3400, 1500 + Math.abs(scrollY) * 0.9))); }
