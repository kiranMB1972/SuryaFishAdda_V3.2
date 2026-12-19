import React, { useEffect, useRef } from 'react';
import { api } from '../../lib/api.js';
import { createWorld, hitTest, resizeWorld, step } from './model.js';
import { createGovernor } from './perf.js';
import { drawFrame } from './draw.js';
import './aquarium.css';

// Elements that sit ON the water: a tap on them is theirs, never a tap on a fish behind
const OVER = 'button, a, input, select, textarea, label, .menu-list, .cart, .card, .panel, .home-lang, .home-hero, .bulk-box, .speak-fab, .top, .footer';

/**
 * The live aquarium. Every dish on today's menu swims in it (name + price on a tag).
 *  variant "screen" (V2.1) = ONE tank filling the whole window behind every customer screen; a tap on bare water over a fish
 *                            sends the window event "fishadda:pick" {code} (the Order screen adds that dish);
 *  variant "hero" / "band" = the older framed tanks (kept for reference; the app no longer uses them).
 * It is decoration: the performance governor lowers frame rate AND resolution on slow PCs, it sleeps when the tab is hidden,
 * and it never takes a click that belongs to the menu.
 */
export default function Aquarium({ lang, variant, onPick, label }) {
  const box = useRef(null);
  const cv = useRef(null);
  const lcv = useRef(null);            // V6.0: the sharp label layer (dish names + prices) on top of the fish
  const state = useRef({ world: null, hot: null, scene: null });
  const pick = useRef(onPick);
  pick.current = onPick;
  const screen = variant === 'screen';

  // the menu creatures (again whenever the language changes - the tags show the dish names in that language)
  useEffect(() => {
    let live = true;
    api('/api/v2/aquarium?lang=' + encodeURIComponent(lang)).catch(() => null).then((scene) => {
      if (!live) return;
      state.current.scene = scene;
      const el = box.current;
      if (el) state.current.world = createWorld(scene, el.clientWidth || 600, el.clientHeight || 300, 20261209);
    });
    return () => { live = false; };
  }, [lang]);

  useEffect(() => {
    const el = box.current, canvas = cv.current;
    if (!el || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const lcanvas = lcv.current, lctx = lcanvas ? lcanvas.getContext('2d') : null;
    const px = Math.min(2, window.devicePixelRatio || 1);                                 // V6.0: real screen density for the text
    const gov = createGovernor();
    let raf = 0, last = 0, stopped = false, lastW = 0, lastH = 0, lastScale = 0;
    const reduced = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

    const size = () => {
      const w = Math.max(200, el.clientWidth), h = Math.max(120, el.clientHeight), sc = gov.settings().scale || 1;
      if (w !== lastW || h !== lastH || sc !== lastScale) {
        // V6.0 HD: at full quality the fish are drawn at the screen's density too (up to 1.25x); fewer pixels only on a slow PC
        const hd = sc === 1 ? Math.min(1.25, px) : 1;
        canvas.width = Math.round(w * sc * hd); canvas.height = Math.round(h * sc * hd);          // fewer pixels on a slow PC, the browser stretches them
        if (lcanvas && (w !== lastW || h !== lastH)) { lcanvas.width = Math.round(w * px); lcanvas.height = Math.round(h * px); }   // the labels never lose sharpness
        if (w !== lastW || h !== lastH) {
          if (state.current.world) resizeWorld(state.current.world, w, h);
          else if (state.current.scene) state.current.world = createWorld(state.current.scene, w, h, 20261209);
        }
        lastW = w; lastH = h; lastScale = sc;
      }
    };
    size();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(size); ro.observe(el); } else window.addEventListener('resize', size);

    const loop = (now) => {
      if (stopped) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden || !state.current.world) { last = now; return; }
      const q = gov.settings();
      if (q.scale !== lastScale) size();
      const fps = reduced ? 2 : q.fps;
      if (now - last < 1000 / fps - 2) return;
      const dt = Math.min(0.1, (now - last) / 1000 || 0.03);
      last = now;
      const t0 = performance.now();
      const wd = state.current.world;
      ctx.setTransform(canvas.width / wd.w, 0, 0, canvas.height / wd.h, 0, 0);
      step(wd, reduced ? 0.4 : dt, q);
      if (lctx) { lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, lcanvas.width, lcanvas.height); lctx.setTransform(lcanvas.width / wd.w, 0, 0, lcanvas.height / wd.h, 0, 0); }
      drawFrame(ctx, wd, q, state.current.hot, lctx, px);
      const work = performance.now() - t0, late = Math.max(0, dt * 1000 - 1000 / fps);
      const before = gov.level();
      const after = gov.frame(work + late);
      if (after !== before) { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k: after > before ? 'w' : 'i', a: 'aquarium-level', d: 'quality level ' + before + ' -> ' + after + (after > before ? ' (slow PC: fewer details)' : ' (more room: more details)') } })); } catch (e) { /* never */ } }                       // the draw time, plus any time the frame was late (a slow PC steps down by itself)
    };
    raf = requestAnimationFrame(loop);
    return () => { stopped = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', size); };
  }, []);

  // screen tank: taps on bare water
  useEffect(() => {
    if (!screen) return undefined;
    const on = (e) => {
      if (!state.current.world || (e.target && e.target.closest && e.target.closest(OVER))) return;
      const c = hitTest(state.current.world, e.clientX, e.clientY);
      if (c) window.dispatchEvent(new CustomEvent('fishadda:pick', { detail: { code: c.code } }));
    };
    document.addEventListener('click', on);
    return () => document.removeEventListener('click', on);
  }, [screen]);

  const at = (e) => { const r = cv.current.getBoundingClientRect(); return hitTest(state.current.world || { fish: [] }, e.clientX - r.left, e.clientY - r.top); };
  const onMove = (e) => { const c = at(e); state.current.hot = c ? c.code : null; cv.current.style.cursor = c ? 'pointer' : 'default'; };
  const onLeave = () => { state.current.hot = null; };
  const onClick = (e) => { const c = at(e); if (c && pick.current) pick.current(c.code); };

  const interactive = !!onPick && !screen;
  return (
    <div ref={box} className={'aquarium aquarium-' + (variant || 'band') + (interactive ? ' aquarium-live' : '')} role="img" aria-label={label || 'Aquarium'}>
      <canvas ref={cv} onPointerMove={interactive ? onMove : undefined} onPointerLeave={interactive ? onLeave : undefined} onClick={interactive ? onClick : undefined} />
      <canvas ref={lcv} className="aquarium-labels" aria-hidden="true" />{/* V6.0: sharp name + price tags */}
    </div>
  );
}
