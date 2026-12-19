import React, { useEffect, useRef } from 'react';
import { makeBubble, step, hit } from './bubbles.js';
import './login-bubbles.css';

/** V4.0: canvas behind the Hotel admin login form. Light: <= 14 bubbles, paused when the tab is hidden, off for reduced-motion. */
export default function LoginBubbles() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return undefined;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, raf = 0, st = { bubbles: [], drops: [] };
    const size = () => { w = cv.width = cv.clientWidth; h = cv.height = cv.clientHeight; };
    size();
    for (let i = 0; i < 6; i++) { const b = makeBubble(w, h); b.y = Math.random() * h; st.bubbles.push(b); }
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (document.hidden) return;
      st = step(st, w, h, 1);
      ctx.clearRect(0, 0, w, h);
      st.bubbles.forEach((b) => { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.strokeStyle = 'rgba(170,220,255,.8)'; ctx.fillStyle = 'rgba(170,220,255,.12)'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .2, 0, 6.283); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); });
      st.drops.forEach((d) => { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.283); ctx.fillStyle = 'rgba(150,215,255,' + Math.max(0, d.life).toFixed(2) + ')'; ctx.fill(); });
    };
    const tap = (e) => {
      const r = cv.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
      const i = hit(st.bubbles, p.clientX - r.left, p.clientY - r.top);
      if (i >= 0) st = { ...st, bubbles: st.bubbles.map((b, k) => (k === i ? { ...b, pop: true } : b)) };
    };
    window.addEventListener('pointerdown', tap); window.addEventListener('resize', size);
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointerdown', tap); window.removeEventListener('resize', size); };
  }, []);
  return <canvas ref={ref} className="login-bubbles" aria-hidden="true" />;
}
