import React, { useEffect, useRef, useState } from 'react';
import { makeBurst } from '../confetti-notices/confetti.js';
import { parseBulk } from './bulk.js';
import './bulk-order.css';

const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/**
 * The small "gift box" that pops in (with a little confetti) when someone tries to go past 10 plates of a dish.
 * 11 is already typed; Enter confirms, Esc cancels. Wrong numbers are told in the top-right panel (onBad), never here.
 */
export default function BulkBox({ initial, limits, label, okLabel, cancelLabel, onConfirm, onCancel, onBad }) {
  const [text, setText] = useState(String(initial || limits.bulkFrom));
  const [burst, setBurst] = useState(null);
  const box = useRef(null), input = useRef(null);

  useEffect(() => {
    if (input.current) { input.current.focus(); input.current.select(); }
    if (!reduced() && box.current) {
      const r = box.current.getBoundingClientRect();
      setBurst({ x: r.left + r.width / 2, y: r.top + r.height / 2, pieces: makeBurst('info', 11 * 7919 + Math.round(r.top), 24) });
      const t = setTimeout(() => setBurst(null), 1200);
      return () => clearTimeout(t);
    }
    return undefined;
  }, []);

  const confirm = () => { const r = parseBulk(text, limits); if (r.ok) onConfirm(r.value); else onBad(r.reason); };
  const key = (e) => { if (e.key === 'Enter') { e.preventDefault(); confirm(); } else if (e.key === 'Escape') { e.preventDefault(); onCancel(); } };

  return (
    <>
    <span className="bulk-box" ref={box} dir="ltr">
      <label className="bulk-label"><span>{label}</span>
        <input ref={input} className="bulk-input" inputMode="numeric" value={text} maxLength={6} onChange={(e) => setText(e.target.value)} onKeyDown={key} aria-label={label} />
      </label>
      <button className="cta small bulk-ok" onClick={confirm}>{okLabel}</button>
      <button className="small bulk-cancel" onClick={onCancel}>{cancelLabel}</button>
    </span>
    {burst && (        /* outside the box: a transformed (animated) parent would move a fixed child */
      <span className="confetti" style={{ left: burst.x + 'px', top: burst.y + 'px' }} aria-hidden="true">
        {burst.pieces.map((p, i) => (
          <i key={i} style={{ '--dx': p.dx + 'px', '--dy': p.dy + 'px', '--rot': p.rot + 'deg', animationDelay: p.delay + 'ms', background: p.color, width: p.w + 'px', height: p.h + 'px', borderRadius: p.round ? '50%' : '1px' }} />
        ))}
      </span>
    )}
    </>
  );
}
