import React, { useRef, useState } from 'react';
import { makeBurst } from '../confetti-notices/confetti.js';
import './lang-launch.css';

const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/**
 * V2.1: when a language button is tapped, a gold 3D copy of its name floats up out of the middle of the button and fades into the
 * space around it, with a small burst of confetti. Usage:  const launch = useLangLaunch();  launch.fire(buttonElement, 'ಕನ್ನಡ');  {launch.node}
 */
export function useLangLaunch() {
  const [items, setItems] = useState([]);
  const seq = useRef(1);
  const fire = (el, text) => {
    if (!el || reduced()) return;
    const r = el.getBoundingClientRect();
    const key = 'f' + seq.current++;
    const item = { key, x: r.left + r.width / 2, y: r.top + r.height / 2, text, pieces: makeBurst('info', key.length * 7919 + seq.current * 31, 26) };
    setItems((l) => l.slice(-3).concat(item));
    setTimeout(() => setItems((l) => l.filter((x) => x.key !== key)), 1900);
  };
  const node = (
    <>
      {items.map((it) => (
        <div key={it.key} className="lang-fly-wrap" style={{ left: it.x + 'px', top: it.y + 'px' }} aria-hidden="true">
          <span className="lang-fly">{it.text}</span>
          <div className="confetti">
            {it.pieces.map((p, i) => (
              <i key={i} style={{ '--dx': p.dx + 'px', '--dy': p.dy + 'px', '--rot': p.rot + 'deg', animationDelay: p.delay + 'ms', background: p.color, width: p.w + 'px', height: p.h + 'px', borderRadius: p.round ? '50%' : '1px' }} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
  return { fire, node };
}
