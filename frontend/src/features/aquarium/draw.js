// Feature: aquarium - drawing (canvas 2D only: no images, no libraries, works in old Edge). Reads the world from model.js.
import { sizeFactor } from './model.js';
import { fish3d, prawn3d, crab3d } from './shape3d.js';   // V2.2: the creatures are small 3D models now
import { drawWeed, paintFloor } from './reef.js';          // V2.4: colourful weeds, corals, starfish, shells, conches

const hsl = (h, s, l, a) => 'hsla(' + (((h % 360) + 360) % 360) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

/** The name + price tag, drawn once into its own small canvas and then just stamped every frame.
 *  V6.0: drawn at the screen's real pixel density (px = devicePixelRatio) and stamped on its OWN full-sharpness layer, so the speed
 *  saver lowering the fish resolution can never blur the dish names and prices again. Its size in screen pixels: cv.cssW x cv.cssH. */
function label(world, c, hot, px = 1) {
  const key = c.code + (hot ? '*' : '') + '@' + px;
  if (world.labels[key]) return world.labels[key];
  const f = sizeFactor(world.h);
  const fs = Math.round(Math.max(12, 13.5 * Math.min(1.25, f)));
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  const price = c.price != null ? '₹' + Number(c.price) : '';
  g.font = '700 ' + fs + 'px "Nirmala UI","Segoe UI",Tahoma,sans-serif';
  const w1 = g.measureText(c.name).width, w2 = price ? g.measureText(price).width : 0;
  const pad = 8, w = Math.ceil(w1 + (price ? w2 + 10 : 0) + pad * 2), h = fs + 10;
  cv.width = Math.ceil(w * px); cv.height = Math.ceil(h * px); cv.cssW = w; cv.cssH = h;
  g.scale(px, px);
  g.font = '700 ' + fs + 'px "Nirmala UI","Segoe UI",Tahoma,sans-serif';
  roundRect(g, 0.5, 0.5, w - 1, h - 1, h / 2);
  g.fillStyle = hot ? '#fbe39a' : 'rgba(28,6,52,0.86)'; g.fill();
  g.lineWidth = 1; g.strokeStyle = '#d4a017'; g.stroke();
  g.textBaseline = 'middle';
  g.fillStyle = hot ? '#2c0a4d' : '#fff6d2'; g.fillText(c.name, pad, h / 2 + 1);
  if (price) { g.fillStyle = hot ? '#7a5803' : '#f0c445'; g.fillText(price, pad + w1 + 10, h / 2 + 1); }
  world.labels[key] = cv;
  return cv;
}

/** Draws one frame. hot = code of the creature under the mouse (or null). q = settings from the perf governor.
 *  V6.0: labelCtx (optional) = the sharp label layer, already scaled to CSS pixels; px = its pixel density. */
export function drawFrame(ctx, world, q, hot, labelCtx, px = 1) {
  const { w, h, t } = world;
  const f = sizeFactor(h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#47207f'); bg.addColorStop(0.5, '#27105a'); bg.addColorStop(1, '#10052a');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  if (q.rays) {                                                                          // sunlight through the water
    ctx.fillStyle = 'rgba(255,232,170,0.055)';
    for (let i = 0; i < 4; i++) {
      const x = w * (0.12 + i * 0.26) + Math.sin(t * 0.25 + i) * 30, wd = 40 * f + i * 14;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + wd, 0); ctx.lineTo(x + wd * 2.4 - 60, h); ctx.lineTo(x + wd * 1.2 - 80, h); ctx.closePath(); ctx.fill();
    }
  }

  // V2.4: weeds - the far ones sway behind everything; how many sway depends on the PC (the lightest level keeps a few, still)
  const nWeeds = Math.min(world.weeds.length, Math.max(3, Math.round(world.weeds.length * (q.weeds == null ? 1 : q.weeds))));
  const wt = q.fps <= 2 ? 0 : t;
  for (let i = 0; i < nWeeds; i++) { const wd = world.weeds[Math.floor(i * world.weeds.length / nWeeds)]; if (wd.far) drawWeed(ctx, wd, wt, h * 0.935, f); }   // spread across the floor

  if (q.rays) {                                                                          // V2.3: marine snow - tiny particles drifting slowly down (only on PCs that can afford it)
    ctx.fillStyle = 'rgba(210,230,255,0.28)';
    for (let i = 0; i < 28; i++) {
      const x = (((i * 7919) % 1000) / 1000 * w + Math.sin(t * 0.3 + i) * 14 + w) % w, y = ((((i * 104729) % 1000) / 1000 * h + t * (6 + (i % 5) * 2.2)) % h);
      ctx.beginPath(); ctx.arc(x, y, (0.6 + (i % 3) * 0.4) * f, 0, 6.3); ctx.fill();
    }
  }

  const nDecor = Math.round(world.decor.length * q.decor);                               // small background fish (no labels)
  for (let i = 0; i < nDecor; i++) {
    const d = world.decor[i];
    ctx.save(); ctx.translate(d.x, d.y); ctx.globalAlpha = 0.78;      // V2.4: reef fish in colour (a little haze for distance only)
    fish3d(ctx, { len: d.len, shape: 'ROUND', phase: d.phase, face: d.face, spin: d.phase > 3.14 ? 1 : -1, sp: d.sp }, t, d.hue, false, 7);
    ctx.restore();
  }

  if (world.floor === undefined || world.floor === null || world.floor.width !== Math.max(1, Math.round(w))) world.floor = paintFloor(w, h, f, 20261210);   // V2.4: painted once
  if (world.floor) ctx.drawImage(world.floor, 0, h * 0.8);
  for (let i = 0; i < nWeeds; i++) { const wd = world.weeds[Math.floor(i * world.weeds.length / nWeeds)]; if (!wd.far) drawWeed(ctx, wd, wt, h * 0.945, f); }           // near weeds in front of the sand

  if (!world.order || world.order.length !== world.fish.length) world.order = world.fish.slice().sort((a, b) => a.depth - b.depth);   // far ones first, near ones overlap them
  for (const c of world.order) {                                                          // soft shadows on the sand: a 3D cue, they fade as the creature swims higher
    const up = Math.max(0, Math.min(1, (h * 0.93 - c.y) / (h * 0.8)));
    ctx.fillStyle = 'rgba(15,6,2,' + (0.3 - up * 0.22).toFixed(2) + ')';
    ctx.beginPath(); ctx.ellipse(c.x, h * 0.935, c.len * (0.34 + up * 0.14) * Math.max(0.35, Math.abs(c.face)) + 4, c.len * (0.05 + up * 0.03), 0, 0, 6.3); ctx.fill();
  }
  const slices = q.slices || 12;
  for (const c of world.order) {                                                          // the menu creatures + the two show fish
    const isHot = hot === c.code;
    const dep = c.depth || 1;
    ctx.save();
    ctx.translate(c.x, c.y);
    const sc = (isHot ? 1.08 : 1) * (0.9 + dep * 0.1);
    ctx.scale(sc, sc);
    ctx.globalAlpha = 0.82 + Math.min(1, Math.max(0, (dep - 0.84) / 0.3)) * 0.18;            // further back = a little hazier
    if (c.shape === 'CRAB') { ctx.rotate(c.pause > 0 ? 0 : Math.sin(c.gait || 0) * 0.012 + c.dir * 0.03); crab3d(ctx, c, world.t); }
    else {
      const turning = 1 - Math.min(1, Math.abs(c.face));                       // 0 = swimming straight, 1 = nose to us, halfway through a turn
      ctx.rotate(turning * 0.1 * (c.dir > 0 ? 1 : -1));                        // the nose dips a little while turning round = depth
      if (c.shape === 'PRAWN') prawn3d(ctx, c, world.t, slices); else fish3d(ctx, c, world.t, c.hue, q.detail, slices);
    }
    ctx.restore();
    const lb = label(world, c, isHot, labelCtx ? px : 1);
    const lw = lb.cssW || lb.width, lh = lb.cssH || lb.height;
    const lx = Math.min(Math.max(4, c.x - lw / 2), w - lw - 4);
    const ly = Math.max(4, c.y - c.len * (c.shape === 'LONG' ? 0.2 : c.shape === 'CRAB' ? 0.36 : 0.34) - lh - 6);
    // V6.0: snapped to whole SCREEN pixels on the sharp layer = crisp text, no shimmer while the fish swims
    if (labelCtx) labelCtx.drawImage(lb, Math.round(lx * px) / px, Math.round(ly * px) / px, lw, lh);
    else ctx.drawImage(lb, Math.round(lx), Math.round(ly));
  }

  drawVertical(ctx, world, q);                                                           // V6.0: jellyfish rising and sinking, seahorses bobbing

  const nBub = Math.round(world.bubbles.length * q.bubbles);                              // V2.3: bubbles in front - clear, with a rim and a window glint (not flat rings)
  for (let i = 0; i < nBub; i++) {
    const b = world.bubbles[i];
    ctx.fillStyle = 'rgba(190,225,255,0.07)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(220,240,255,0.35)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.38, Math.max(0.7, b.r * 0.2), 0, 6.3); ctx.fill();
  }

  const tint = ctx.createLinearGradient(0, 0, 0, h);                                      // V2.3: the water itself: a cool blue-teal veil, stronger with depth
  tint.addColorStop(0, 'rgba(60,140,200,0.03)'); tint.addColorStop(1, 'rgba(10,50,90,0.14)');
  ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h);

  const glass = ctx.createLinearGradient(0, 0, w, 0);                                    // glass shine
  glass.addColorStop(0, 'rgba(255,255,255,0.10)'); glass.addColorStop(0.12, 'rgba(255,255,255,0)'); glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass; ctx.fillRect(0, 0, w, h);
}

// V6.0: things that move UP and DOWN (the fish all swim sideways): jellyfish drifting up and sinking back, seahorses bobbing by the weeds.
// Pure functions of time - no extra state, nothing to tap. Fewer of them on a slow PC.
export function verticalPlan(w, h, t, level) {
  const nJ = level === 0 ? 3 : level === 1 ? 2 : 1, nS = level === 0 ? 2 : level === 1 ? 1 : 0, out = [];
  for (let i = 0; i < nJ; i++) {
    const span = h * 0.8, cyc = (t * (9 + i * 3) + i * span * 0.37) % (span * 2);           // up for one span, then down again
    const y = h * 0.88 - (cyc < span ? cyc : span * 2 - cyc);
    out.push({ kind: 'jelly', x: w * (0.18 + i * 0.3) + Math.sin(t * 0.35 + i * 2) * 26, y, r: 16 + i * 4, pulse: Math.sin(t * 2.4 + i), hue: [300, 190, 30][i] });
  }
  for (let i = 0; i < nS; i++) out.push({ kind: 'horse', x: w * (0.08 + i * 0.84), y: h * 0.62 + Math.sin(t * 0.9 + i * 1.7) * h * 0.09, s: 1 + i * 0.15, dir: i ? -1 : 1 });
  return out;
}
function drawVertical(ctx, world, q) {
  const level = q.fps >= 30 ? 0 : q.fps >= 24 ? 1 : 2;
  const t = q.fps <= 2 ? 0 : world.t;
  for (const v of verticalPlan(world.w, world.h, t, level)) {
    ctx.save(); ctx.translate(v.x, v.y);
    if (v.kind === 'jelly') {
      const r = v.r * (1 + v.pulse * 0.08);
      const g = ctx.createRadialGradient(0, -r * 0.3, 2, 0, 0, r);
      g.addColorStop(0, hsl(v.hue, 80, 85, 0.55)); g.addColorStop(1, hsl(v.hue, 70, 60, 0.12));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r, r * (0.72 - v.pulse * 0.06), 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = hsl(v.hue, 70, 80, 0.35); ctx.lineWidth = 1.2;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.3, 0); ctx.quadraticCurveTo(k * r * 0.3 + Math.sin(world.t * 2 + k) * 5, r * 0.8, k * r * 0.25, r * (1.3 + v.pulse * 0.1)); ctx.stroke(); }
    } else {
      ctx.scale(v.dir * v.s, v.s); ctx.fillStyle = 'rgba(240,170,60,0.85)';
      ctx.beginPath(); ctx.ellipse(0, -14, 6, 8, 0.2, 0, 6.3); ctx.fill();                                   // head
      ctx.beginPath(); ctx.ellipse(9, -16, 7, 2.4, -0.15, 0, 6.3); ctx.fill();                                // snout
      ctx.beginPath(); ctx.ellipse(-1, 2, 7, 12, 0.1, 0, 6.3); ctx.fill();                                    // body
      ctx.strokeStyle = 'rgba(240,170,60,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2, 12); ctx.quadraticCurveTo(-10, 24, 0, 28); ctx.quadraticCurveTo(6, 30, 3, 24); ctx.stroke();   // curled tail
      ctx.fillStyle = '#2c0a4d'; ctx.beginPath(); ctx.arc(2, -16, 1.4, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }
}
