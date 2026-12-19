import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { subscribe, dismiss } from '../../lib/notify.js';
import { makeBurst, removed } from './confetti.js';
import './confetti.css';

const TITLE = { info: 'Message', warn: 'Warning', error: 'Error' };
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/** The top-right message / warning / error panels. When one goes away it pops and bursts into confetti. */
export default function ConfettiPanels({ side }) {
  const [items, setItems] = useState([]);
  const [leaving, setLeaving] = useState([]);
  const [bursts, setBursts] = useState([]);
  const before = useRef([]);
  const rects = useRef({});
  const nodes = useRef({});
  const seq = useRef(1);
  const timers = useRef([]);

  useEffect(() => subscribe(setItems), []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);      // V2.1: timers die only with the component
  useLayoutEffect(() => { Object.keys(nodes.current).forEach((id) => { const n = nodes.current[id]; if (n) rects.current[id] = n.getBoundingClientRect(); }); });

  useEffect(() => {
    const gone = removed(before.current, items);
    before.current = items;
    if (!gone.length) return undefined;
    const newBursts = [], newLeaving = [];
    gone.forEach((g) => {
      newLeaving.push({ ...g, key: 'l' + seq.current++ });
      const r = rects.current[g.id];
      delete rects.current[g.id];
      if (r && !reduced()) newBursts.push({ key: 'b' + seq.current++, x: r.left + r.width / 2, y: r.top + r.height / 2, pieces: makeBurst(g.kind, g.id * 7919 + g.text.length, 22) });
    });
    setLeaving((l) => l.concat(newLeaving));
    if (newBursts.length) setBursts((b) => b.concat(newBursts));
    // V2.1 zombie fix: these timers must NOT be cancelled when `items` changes again (that left a frozen copy of the notice on screen)
    timers.current.push(setTimeout(() => setLeaving((l) => l.filter((x) => !newLeaving.some((n) => n.key === x.key))), 380));
    timers.current.push(setTimeout(() => setBursts((b) => b.filter((x) => !newBursts.some((n) => n.key === x.key))), 1200));
    return undefined;
  }, [items]);

  return (
    <>
      <div className={side === 'left' ? 'panels panels-left' : 'panels'} aria-live="polite">
        {items.map((m) => (
          <div key={m.id + '-' + m.flash} ref={(n) => { nodes.current[m.id] = n; }} className={'panel panel-' + m.kind} role={m.kind === 'error' ? 'alert' : 'status'}>
            <strong>{TITLE[m.kind]}</strong>
            <span>{m.text}</span>
            <button className="panel-x" onClick={() => dismiss(m.id)} aria-label="Close">×</button>
          </div>
        ))}
        {leaving.map((m) => (
          <div key={m.key} className={'panel panel-' + m.kind + ' panel-pop'} aria-hidden="true">
            <strong>{TITLE[m.kind]}</strong><span>{m.text}</span>
          </div>
        ))}
      </div>
      {bursts.map((b) => (
        <div className="confetti" key={b.key} style={{ left: b.x + 'px', top: b.y + 'px' }} aria-hidden="true">
          {b.pieces.map((p, i) => (
            <i key={i} style={{ '--dx': p.dx + 'px', '--dy': p.dy + 'px', '--rot': p.rot + 'deg', animationDelay: p.delay + 'ms', background: p.color, width: p.w + 'px', height: p.h + 'px', borderRadius: p.round ? '50%' : '1px' }} />
          ))}
        </div>
      ))}
    </>
  );
}
