import React, { useRef } from 'react';
import { tap, hold, HOLD_AFTER_MS } from '../features/glide-scroll/glide.js';

/**
 * Up / down arrows beside the menu. V2.1: the page SLIDES - a tap glides for one second with easing (never a shove);
 * holding speeds up gently and, on release, coasts to a soft stop.
 */
export default function ScrollArrows() {
  const rel = useRef(null), timer = useRef(null), held = useRef(false);
  const down = (dir) => (e) => {
    e.preventDefault();
    held.current = false;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { held.current = true; rel.current = hold(dir); }, HOLD_AFTER_MS);
  };
  const up = (dir) => () => {
    if (timer.current == null) return;
    clearTimeout(timer.current); timer.current = null;
    if (held.current && rel.current) { rel.current(); rel.current = null; held.current = false; } else tap(dir);
  };
  const key = (dir) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(dir); } };
  const cancel = () => { clearTimeout(timer.current); timer.current = null; if (rel.current) { rel.current(); rel.current = null; } };
  return (
    <div className="scroll-arrows" dir="ltr">
      <button aria-label="Scroll up" onPointerDown={down(-1)} onPointerUp={up(-1)} onPointerLeave={cancel} onPointerCancel={cancel} onKeyDown={key(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 7l7 8H5z" /></svg>
      </button>
      <button aria-label="Scroll down" onPointerDown={down(1)} onPointerUp={up(1)} onPointerLeave={cancel} onPointerCancel={cancel} onKeyDown={key(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 17l-7-8h14z" /></svg>
      </button>
    </div>
  );
}
