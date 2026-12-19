import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { langInfo } from '../../lib/i18n.js';
import { clampPos, fromFraction, isDrag, popupSide, toFraction } from './dragMath.js';
import { clearSpot, KEEP_CLEAR } from '../keep-clear/keepClear.js';   // V3.0: never on top of Place order
import './speak-button.css';

const MIC = 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2Z';
const KEY = 'fishadda.speakPos';

/**
 * ONE floating "Speak your order" button (V2.0). The languages are chosen in the top drop-down, not here.
 * Drag it with the mouse (or a finger) to any corner / place; it remembers where. A tap listens; Esc or a second tap stops.
 */
export default function SpeakButton({ lang, L, listening, onSpeak, onStop, disabled, suggest, onPick }) {
  const ref = useRef(null);
  const press = useRef(null);
  const [pos, setPos] = useState(null);
  const [shown, setShown] = useState(null);                 // V3.0: where it really sits (pos, or nudged off an important control)
  const dragging = useRef(false);
  const info = langInfo(lang);

  const place = (p) => setPos(clampPos(p.x, p.y, ref.current ? ref.current.offsetWidth : 200, ref.current ? ref.current.offsetHeight : 60, window.innerWidth, window.innerHeight));

  useLayoutEffect(() => {          // restore the remembered place (default: bottom-right)
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* ignore */ }
    const w = ref.current.offsetWidth, h = ref.current.offsetHeight;
    place(saved ? fromFraction(saved.fx, saved.fy, window.innerWidth, window.innerHeight) : { x: window.innerWidth - w - 22, y: window.innerHeight - h - 22 });
  }, []);
  useEffect(() => {                // a resized window keeps the button on screen
    const on = () => { if (pos) place(pos); };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [pos]);
  useEffect(() => {                // V3.0 keep-clear: slide off "Place order" / the boxes while they are under the button, come back after
    if (!pos) return undefined;
    let frame = 0;
    const check = () => {
      frame = 0;
      if (dragging.current || !ref.current) { setShown(null); return; }
      const rects = Array.prototype.map.call(document.querySelectorAll(KEEP_CLEAR), (el) => el.getBoundingClientRect());
      const p = clearSpot(pos, ref.current.offsetWidth, ref.current.offsetHeight, rects, window.innerWidth, window.innerHeight);
      setShown((o) => (p.x === pos.x && p.y === pos.y ? null : o && o.x === p.x && o.y === p.y ? o : p));
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', soon, true);
    window.addEventListener('resize', soon);
    const id = setInterval(soon, 500);
    return () => { window.removeEventListener('scroll', soon, true); window.removeEventListener('resize', soon); clearInterval(id); if (frame) cancelAnimationFrame(frame); };
  }, [pos]);

  const down = (e) => {
    if (e.button != null && e.button !== 0) return;
    const r = ref.current.getBoundingClientRect();
    press.current = { sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
    dragging.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
  };
  const move = (e) => {
    const p = press.current;
    if (!p) return;
    if (!p.moved && isDrag(e.clientX - p.sx, e.clientY - p.sy)) { p.moved = true; setShown(null); }
    if (p.moved) place({ x: e.clientX - p.dx, y: e.clientY - p.dy });
  };
  const up = () => {
    const p = press.current;
    press.current = null;
    dragging.current = false;
    if (!p) return;
    if (p.moved) { const f = toFraction(pos.x, pos.y, window.innerWidth, window.innerHeight); try { localStorage.setItem(KEY, JSON.stringify(f)); } catch (e) { /* private mode */ } }
    else if (listening) onStop(); else if (!disabled) onSpeak();
  };
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (listening) onStop(); else if (!disabled) onSpeak(); } };

  const at = shown || pos;
  const side = at ? popupSide(at.y, window.innerHeight) : 'above';
  return (
    <div ref={ref} className={'speak-fab' + (listening ? ' listening' : '') + (disabled && !listening ? ' off' : '') + (press.current && press.current.moved ? ' dragging' : '')} style={at ? { left: at.x + 'px', top: at.y + 'px' } : { right: '22px', bottom: '22px' }}>
      <button type="button" className="speak-fab-btn" dir={info.rtl ? 'rtl' : 'ltr'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        title={listening ? L('escToStop') : L('sayExample')} aria-label={L('speakOrder')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={MIC} /></svg>
        <b>{listening ? L('listening') : L('speakOrder')}</b>
      </button>
      {suggest && suggest.length > 0 && (
        <div className={'speak-suggest ' + side} dir={info.rtl ? 'rtl' : 'ltr'}>
          <span>{L('didYouMean')}</span>
          {suggest.map((s) => <button type="button" key={s.code} className="chip" onClick={() => onPick(s.code)}>{s.name}</button>)}
        </div>
      )}
    </div>
  );
}
