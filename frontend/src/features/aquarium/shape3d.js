// Feature: aquarium (V2.2) - the creatures as small 3D models, drawn with canvas 2D only (no WebGL, no images: works in old Edge, costs little).
// A fish is a spine cut into slices (a "lathe"): each slice is a flattened disc whose height and width follow the species profile.
// The whole creature is rotated by a YAW angle round its vertical axis while it turns, so the slices, fins, eyes and gill covers swing round
// really in depth: the body foreshortens, the far eye goes behind the head, you see the snout, then the tail. Both gill covers breathe.
// V2.3: REAL look - natural counter-shaded colours (dark back, silver flanks, pale belly), fine scale texture, soft edges instead of cartoon outlines,
// translucent finned rays, realistic eyes, a moving silver sheen. Colours come from the species; the dish hue only tints them lightly.
// V2.4: COLOURFUL real species (species.js): red snapper, golden trevally, parrotfish, mahi-mahi, coral grouper, karimeen, rohu, kingfish,
// tuna, mackerel; small reef fish behind them. Extra volume light (lengthwise roundness, a soft specular patch on the shoulder).
// Pure drawing: reads a creature { len, shape, hue, phase, face, spin, sp } and the time t. No DOM, no state.
import { speciesFor } from './species.js';

const TAU = 6.2832;
const hsl = (h, s, l, a) => 'hsla(' + (((h % 360) + 360) % 360) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** half-height / half-width of the species body (fractions of the length). */
export const KIND = {
  ROUND:   { hh: 0.26, ww: 0.72, fork: 0.7, pal: 'std' },
  LONG:    { hh: 0.12, ww: 0.85, fork: 0.8, pal: 'std' },
  STRIPED: { hh: 0.17, ww: 0.72, fork: 0.9, pal: 'std', bars: true },
  SALMON:  { hh: 0.20, ww: 0.72, fork: 0.5, pal: 'salmon' },
  BANGDA:  { hh: 0.16, ww: 0.7, fork: 1.0, pal: 'bangda' },
};

/** Body outline along the spine: u = 0 at the tail root, 1 at the snout. Returns 0..1 of the maximum half-height. */
export function profile(u) {
  if (u <= 0) return 0.17;
  if (u >= 1) return 0.02;
  if (u < 0.55) { const k = (0.55 - u) / 0.55; return 0.17 + 0.83 * Math.sqrt(Math.max(0, 1 - k * k)); }
  const k = (u - 0.55) / 0.45;
  return Math.pow(Math.max(0, 1 - k * k), 0.42);
}

/** Yaw (radians) of a creature from its facing: face 1 = swimming right (0), face -1 = swimming left (PI), 0 = nose to / from us. */
export function yawOf(face, spin) { return (1 - clamp(face, -1, 1)) * 1.5708 * (spin || 1); }

function palette(kind, h) {
  if (kind.pal === 'salmon') return [[0, hsl(212, 26, 20)], [0.2, hsl(205, 14, 44)], [0.42, hsl(200, 8, 72)], [0.66, hsl(10, 42, 74)], [1, hsl(18, 30, 93)]];
  if (kind.pal === 'bangda') return [[0, hsl(205, 55, 13)], [0.18, hsl(188, 50, 24)], [0.4, hsl(170, 24, 52)], [0.62, hsl(52, 10, 82)], [1, hsl(48, 10, 95)]];
  const tint = (h % 60) - 30;                                           // a light personal tint: blue-grey .. olive .. golden
  return [[0, hsl(205 + tint, 30, 21)], [0.25, hsl(200 + tint, 18, 40)], [0.5, hsl(195 + tint, 9, 68)], [0.78, hsl(45 + tint / 2, 10, 86)], [1, hsl(45, 9, 95)]];
}

let TILE = null;
/** One small tile of overlapping scales (made once): light edge on top, soft shadow underneath. */
function scaleTile() {
  if (TILE !== null) return TILE || null;
  try {
    if (typeof document === 'undefined') { TILE = false; return null; }
    const cv = document.createElement('canvas'); cv.width = 14; cv.height = 10;
    const g = cv.getContext('2d'); if (!g) { TILE = false; return null; }
    for (let r = 0; r < 2; r++) for (let c = -1; c < 3; c++) {
      const x = c * 7 + (r ? 3.5 : 0), y = r * 5;
      g.strokeStyle = 'rgba(0,12,28,0.16)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 5, 0.25, 2.9); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.arc(x, y - 0.8, 5, 0.35, 2.8); g.stroke();
    }
    TILE = cv; return cv;
  } catch (e) { TILE = false; return null; }
}

/** V2.4: the species' own marks, drawn in the body's frame (x along the fish, snout at +L/2), already clipped to the body. */
function speciesMarks(ctx, sp, L, Hm, detail) {
  const m = sp.mark ? hsl(sp.mark[0], sp.mark[1], sp.mark[2]) : null;
  const R = Math.max(1, L * 0.012);
  switch (sp.marks) {
    case 'spots':                                                                            // coral grouper: small bright blue spots all over
      ctx.fillStyle = m; for (let i = 0; i < 34; i++) { const x = L * (0.36 - ((i * 0.618) % 1) * 0.78), y = Hm * (((i * 0.382) % 1) * 1.6 - 0.8); ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.arc(x, y, R * 1.1, 0, TAU); ctx.fill(); ctx.globalAlpha /= 0.85; }
      break;
    case 'pearls':                                                                           // karimeen: dark vertical bars + rows of pearly dots
      ctx.fillStyle = 'rgba(10,30,20,0.32)'; for (let i = 0; i < 6; i++) { const x = L * (0.26 - i * 0.11); ctx.fillRect(x - L * 0.025, -Hm, L * 0.05, Hm * 1.7); }
      ctx.fillStyle = m; for (let i = 0; i < 30; i++) { const x = L * (0.3 - (i % 10) * 0.07), y = Hm * (-0.45 + Math.floor(i / 10) * 0.3); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); }
      break;
    case 'stripe':                                                                           // tuna: a golden band along the flank
      { const gr = ctx.createLinearGradient(0, -Hm * 0.35, 0, -Hm * 0.05); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, m); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha *= 0.75; ctx.fillStyle = gr; ctx.fillRect(-L * 0.45, -Hm * 0.35, L * 0.85, Hm * 0.3); ctx.globalAlpha /= 0.75; }
      break;
    case 'waves':                                                                            // kingfish: faint wavy bars on the upper flank
      ctx.strokeStyle = m; ctx.globalAlpha *= 0.45; ctx.lineWidth = Math.max(1, L * 0.012);
      for (let i = 0; i < 9; i++) { const x = L * (0.3 - i * 0.075); ctx.beginPath(); ctx.moveTo(x, -Hm * 0.9); ctx.quadraticCurveTo(x - L * 0.03, -Hm * 0.45, x + L * 0.01, -Hm * 0.05); ctx.stroke(); }
      ctx.globalAlpha /= 0.45; break;
    case 'dots':                                                                             // Indian mackerel: a row of dark dots under the dorsal fin
      ctx.fillStyle = m; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(L * (0.28 - i * 0.055), -Hm * 0.62, R * 0.9, 0, TAU); ctx.fill(); }
      break;
    case 'speckle':                                                                          // mahi-mahi: small blue speckles
      ctx.fillStyle = m; for (let i = 0; i < 26; i++) { const x = L * (0.34 - ((i * 0.618) % 1) * 0.74), y = Hm * (((i * 0.382) % 1) * 1.1 - 0.7); ctx.beginPath(); ctx.arc(x, y, R * 0.8, 0, TAU); ctx.fill(); }
      break;
    case 'scaleEdge':                                                                        // snapper / parrotfish / rohu: coloured scale rims shimmer on the flank
      if (detail) { ctx.strokeStyle = m; ctx.globalAlpha *= 0.28; ctx.lineWidth = Math.max(0.8, L * 0.006); const st = Math.max(4, L * 0.05);
        for (let y = -Hm * 0.7, r = 0; y < Hm * 0.7; y += st * 0.62, r++) for (let x = -L * 0.38 + (r % 2) * st / 2; x < L * 0.32; x += st) { ctx.beginPath(); ctx.arc(x, y, st * 0.55, -1.2, 1.2); ctx.stroke(); }
        ctx.globalAlpha /= 0.28; }
      break;
    case 'bands':                                                                            // clownfish: three white bands edged in black
      [0.27, 0.02, -0.33].forEach((x, i) => { const w = L * (i === 1 ? 0.1 : 0.075); ctx.fillStyle = '#121212'; ctx.fillRect(L * x - w / 2 - L * 0.015, -Hm * 1.2, w + L * 0.03, Hm * 2.4); ctx.fillStyle = m; ctx.fillRect(L * x - w / 2, -Hm * 1.2, w, Hm * 2.4); });
      break;
    case 'tang':                                                                             // blue tang: the black "palette" mark
      ctx.strokeStyle = 'rgba(8,10,24,0.85)'; ctx.lineWidth = Math.max(1.5, Hm * 0.22);
      ctx.beginPath(); ctx.moveTo(L * 0.25, -Hm * 0.5); ctx.quadraticCurveTo(-L * 0.05, -Hm * 0.95, -L * 0.38, -Hm * 0.2); ctx.quadraticCurveTo(-L * 0.1, -Hm * 0.1, L * 0.05, -Hm * 0.3); ctx.stroke();
      break;
    default:
  }
  if (sp.split) { const gr = ctx.createLinearGradient(L * 0.1, 0, -L * 0.1, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, hsl(48, 96, 54, 0.95)); ctx.fillStyle = gr; ctx.fillRect(-L * 0.6, -Hm * 1.3, L * 0.7, Hm * 2.6); }   // royal gramma: purple front, yellow back half
}

/**
 * A fish. slices = 16 (full) .. 6 (slow PC). detail = scales / spots / bars. alpha is applied by the caller.
 */
export function fish3d(ctx, c, t, h, detail, slices) {
  const kind = KIND[c.shape] || KIND.ROUND;
  const sp = c.sp !== undefined ? c.sp : speciesFor(c.shape, h);                              // V2.4: the real species (null = salmon / bangda keep their own look)
  const L = c.len, Hm = L * kind.hh * (sp ? sp.hh : 1), Wm = Hm * kind.ww;
  const yaw = yawOf(c.face, c.spin), ct = Math.cos(yaw), st = Math.sin(yaw), act = Math.abs(ct), ast = Math.abs(st);
  const br = (Math.sin(t * 6.3 + c.phase) + 1) / 2;                                         // breathing 0..1, about once a second
  const wag = (u) => Math.sin(t * 6 + c.phase - u * 3.4) * L * 0.075 * Math.pow(1 - u, 1.5);  // sideways S-wave of the spine, strongest at the tail
  const N = Math.max(5, slices || 12);
  const fl = (u) => Math.exp(-Math.pow((u - 0.72) / 0.1, 2)) * br * Hm * 0.1;                 // the gill covers flare out as the fish breathes in

  // 1. the slices, tail to snout
  const S = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, s = (u - 0.5) * L, p = profile(u), z = wag(u);
    const X = s * ct + z * st, D = -s * st + z * ct, k = 1 + D / (L * 7);
    S.push({ u, X, D, k, H: Hm * p * k, rx: Math.max(0.6, (Wm * p + fl(u)) * ast) * k });
  }
  const acw = S[N].X < S[0].X;                                                              // keep polygon and discs the same winding so they add up, never cancel
  const sil = () => {
    ctx.beginPath(); ctx.moveTo(S[0].X, -S[0].H);
    for (let i = 1; i <= N; i++) ctx.lineTo(S[i].X, -S[i].H);
    for (let i = N; i >= 0; i--) ctx.lineTo(S[i].X, S[i].H);
    ctx.closePath();
    if (ast > 0.12) for (let i = 1; i < N; i++) { ctx.moveTo(S[i].X + S[i].rx, 0); ctx.ellipse(S[i].X, 0, S[i].rx, S[i].H, 0, 0, TAU, acw); }
  };
  const P = (x, y, z) => [x * ct + z * st, y, -x * st + z * ct];                            // model point -> screen X, Y and depth D (D > 0 = towards us)

  // gradient of the body (back dark -> belly pale), shared by every fill of this fish
  const g = ctx.createLinearGradient(0, -Hm, 0, Hm);
  if (sp) sp.stops.forEach((a) => g.addColorStop(a[0], hsl(a[1], a[2], a[3])));             // V2.4: the species' own colours
  else palette(kind, h).forEach((a) => g.addColorStop(a[0], a[1]));
  const finCol = (l, a) => (sp ? hsl(sp.fin[0], sp.fin[1], clamp(sp.fin[2] + (l - 42) * 0.6, 12, 88), a * 0.82) : kind.pal === 'salmon' ? hsl(8, 48, l, a * 0.8) : kind.pal === 'bangda' ? hsl(190, 38, l - 6, a * 0.8) : hsl(200 + (h % 60) / 3, 22, l + 4, a * 0.78));

  const fan = (pts, fill, line, rays) => {                                                  // a flat fin from projected points (+ optional rays from the first point)
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (line) { ctx.strokeStyle = 'rgba(10,25,40,0.25)'; ctx.lineWidth = 0.8; ctx.stroke(); }
    if (rays && detail) {                                                                    // V2.3: fine rays fanning out to the outer edge (10 of them)
      const edge = pts.slice(1), seg = []; let tot = 0;
      for (let i = 0; i < edge.length - 1; i++) { const d = Math.hypot(edge[i + 1][0] - edge[i][0], edge[i + 1][1] - edge[i][1]); seg.push(d); tot += d; }
      ctx.strokeStyle = 'rgba(10,25,40,0.2)'; ctx.lineWidth = 0.7; ctx.beginPath();
      for (let r = 0; r <= 9 && tot > 0; r++) {
        let want = (r / 9) * tot, i = 0; while (i < seg.length - 1 && want > seg[i]) { want -= seg[i]; i++; }
        const k = seg[i] ? want / seg[i] : 0;
        ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(edge[i][0] + (edge[i + 1][0] - edge[i][0]) * k, edge[i][1] + (edge[i + 1][1] - edge[i][1]) * k);
      }
      ctx.stroke();
    }
  };

  // 2. tail (flat, in the plane of the spine): behind the body when its depth is away from us, in front when towards us
  const tz = wag(0) * 1.5, wob = 0.88 + 0.12 * Math.sin(t * 6 + c.phase);
  const fk = sp ? sp.fork : kind.fork;
  const tailPts = [[-0.49, -0.17, 0], [-0.7, -1.05, 0.06], [-0.62 - 0.08 * (1 - fk), 0, 0], [-0.7, 1.05, -0.06], [-0.49, 0.17, 0]]
    .map((q) => P(q[0] * L, q[1] * Hm * wob, tz * (1 + (-q[0] - 0.49) * 3) + q[2] * L));
  const tailD = P(-0.62 * L, 0, tz)[2];
  const drawTail = () => {
    fan(tailPts, finCol(46, 0.88), finCol(26, 0.8), true);
    const sh = ctx.createLinearGradient(tailPts[0][0], 0, tailPts[1][0], 0); sh.addColorStop(0, 'rgba(0,0,0,0.22)'); sh.addColorStop(1, 'rgba(255,255,255,0.12)');
    fan(tailPts, sh);
  };
  if (tailD < 0) drawTail();

  // 3. fins in the middle plane: back (dorsal) and belly (anal), drawn before the body so the body overlaps their roots
  const zc = (u) => wag(u) * 0.6;
  const dors = (x0, x1, peak, lean) => {
    const a = P(x0 * L, -Hm * profile(x0 + 0.5) * 0.92, zc(x0 + 0.5)), b = P(x1 * L, -Hm * profile(x1 + 0.5) * 0.92, zc(x1 + 0.5)), top = P((x0 * (1 - lean) + x1 * lean) * L, -Hm * peak, zc(0.5));
    fan([a, top, b], finCol(36, 0.92), finCol(22, 0.8), true);
  };
  if (kind.pal === 'bangda') {
    dors(0.22, 0.02, 1.55, 0.35); dors(-0.14, -0.24, 1.2, 0.5);                              // first and second dorsal fin
    for (let i = 0; i < 5; i++) {                                                          // the little finlets of a mackerel
      const x = -0.28 - i * 0.045, top = P(x * L, -Hm * profile(x + 0.5) * 0.9, 0), tip = P((x - 0.03) * L, -Hm * (profile(x + 0.5) * 0.9 + 0.32), 0), nx = P((x - 0.04) * L, -Hm * profile(x + 0.46) * 0.9, 0);
      const bt = P(x * L, Hm * profile(x + 0.5) * 0.9, 0), bp = P((x - 0.03) * L, Hm * (profile(x + 0.5) * 0.9 + 0.32), 0), bn = P((x - 0.04) * L, Hm * profile(x + 0.46) * 0.9, 0);
      fan([top, tip, nx], finCol(40, 0.9)); fan([bt, bp, bn], finCol(48, 0.9));
    }
  } else {
    dors(0.2, -0.2, kind.pal === 'salmon' ? 1.55 : 1.62, 0.3);
    if (kind.pal === 'salmon') { const a = P(-0.34 * L, -Hm * profile(0.16) * 0.9, 0), b = P(-0.4 * L, -Hm * profile(0.1) * 0.9, 0), tp = P(-0.37 * L, -Hm * (profile(0.13) + 0.3), 0); fan([a, tp, b], finCol(38, 0.92)); }   // the small fatty fin
  }
  const ax = -0.22, anal = [P(ax * L, Hm * profile(ax + 0.5) * 0.92, 0), P((ax - 0.07) * L, Hm * 1.4, 0), P((ax - 0.16) * L, Hm * profile(ax + 0.34) * 0.92, 0)];
  if (kind.pal !== 'bangda') fan(anal, finCol(40, 0.9), finCol(24, 0.8), true); else fan([anal[0], P((ax - 0.05) * L, Hm * 1.2, 0), anal[2]], finCol(46, 0.9), finCol(24, 0.8), true);

  // 4. pectoral fins (one each side, they flutter). The far one is behind the body, the near one in front of it.
  const pect = (side) => {
    const a = 0.25 + 0.35 * (Math.sin(t * 5 + c.phase + side) * 0.5 + 0.5);
    const x0 = 0.13 * L, y0 = Hm * 0.3, z0 = side * Wm * profile(0.63) * 0.95;
    const base1 = P(x0 + L * 0.03, y0 - Hm * 0.1, z0), base2 = P(x0 - L * 0.02, y0 + Hm * 0.12, z0);
    const tip = P(x0 - L * 0.2, y0 + Hm * 0.45, z0 + side * L * 0.2 * Math.sin(a));
    const mid = P(x0 - L * 0.12, y0 - Hm * 0.02, z0 + side * L * 0.09 * Math.sin(a));
    return { D: P(x0, y0, z0)[2], draw: () => fan([base1, mid, tip, base2], finCol(54, 0.8), finCol(30, 0.6), true) };
  };
  const pf = [pect(1), pect(-1)].sort((x, y) => x.D - y.D);
  if (pf[0].D < 0) pf[0].draw();
  if (pf[1].D < 0) pf[1].draw();

  // 5. the body: one filled shape (slices joined), then shading passes on the same shape
  sil(); ctx.fillStyle = g; ctx.fill();
  const bellyShade = ctx.createLinearGradient(0, Hm * 0.1, 0, Hm); bellyShade.addColorStop(0, 'rgba(0,0,0,0)'); bellyShade.addColorStop(1, 'rgba(0,20,40,0.28)');
  sil(); ctx.fillStyle = bellyShade; ctx.fill();
  if (act > 0.2) {                                                                          // V2.4: lengthwise roundness - the tail end and the snout curve away from the light
    const x0 = S[0].X, x1 = S[N].X;
    if (Math.abs(x1 - x0) > 2) {
      const lg = ctx.createLinearGradient(x0, 0, x1, 0);
      lg.addColorStop(0, 'rgba(0,10,25,0.34)'); lg.addColorStop(0.35, 'rgba(0,0,0,0)'); lg.addColorStop(0.8, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,10,25,0.2)');
      sil(); ctx.fillStyle = lg; ctx.fill();
      const q = S[Math.round(N * 0.66)], hx = q.X, hy = -q.H * 0.38, hr = Math.max(3, Hm * 0.95);    // a soft specular patch on the shoulder (light from above the water)
      const spec = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
      spec.addColorStop(0, 'rgba(255,255,255,' + (0.3 * act).toFixed(2) + ')'); spec.addColorStop(1, 'rgba(255,255,255,0)');
      sil(); ctx.fillStyle = spec; ctx.fill();
    }
  }
  if (ast > 0.08) {                                                                         // seen from the front or back: round like a tube (dark edges, bright middle)
    const rd = ctx.createLinearGradient(-Wm * 1.3, 0, Wm * 1.3, 0);
    rd.addColorStop(0, 'rgba(0,0,0,0.5)'); rd.addColorStop(0.3, 'rgba(255,255,255,0.14)'); rd.addColorStop(0.55, 'rgba(255,255,255,0.04)'); rd.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.globalAlpha *= Math.min(1, ast * 1.3); sil(); ctx.fillStyle = rd; ctx.fill(); ctx.globalAlpha /= Math.min(1, ast * 1.3);
  }
  // glossy highlight along the back + a soft rim light on the belly edge
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.13 * (0.35 + 0.65 * act)).toFixed(2) + ')'; ctx.lineWidth = Math.max(1.5, Hm * 0.2);
  ctx.beginPath(); for (let i = 2; i < N - 1; i++) { const q = S[i]; if (i === 2) ctx.moveTo(q.X, -q.H * 0.5); else ctx.lineTo(q.X, -q.H * 0.5); } ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.2 * act).toFixed(2) + ')'; ctx.lineWidth = Math.max(1, Hm * 0.04);
  ctx.beginPath(); for (let i = 3; i < N - 2; i++) { const q = S[i]; if (i === 3) ctx.moveTo(q.X, -q.H * 0.62); else ctx.lineTo(q.X, -q.H * 0.62); } ctx.stroke();
  // outline
  ctx.strokeStyle = 'rgba(8,20,36,0.3)'; ctx.lineWidth = 0.8;                       // V2.3: a faint edge, not a cartoon outline
  if (ast < 0.6) { ctx.beginPath(); ctx.moveTo(S[0].X, -S[0].H); for (let i = 1; i <= N; i++) ctx.lineTo(S[i].X, -S[i].H); for (let i = N; i >= 0; i--) ctx.lineTo(S[i].X, S[i].H); ctx.closePath(); ctx.stroke(); }
  else { const m = S[Math.round(N * 0.62)]; ctx.beginPath(); ctx.ellipse(m.X, 0, m.rx, m.H, 0, 0, TAU); ctx.stroke(); }   // nose-on: the outline is the round of the body, not the long side

  // 6. markings clipped to the body (squeezed with the turn): scales, lateral line, salmon spots, bangda wave-bars
  if ((detail || (sp && sp.reef)) && act > 0.25) {                                         // V2.4: reef fish keep their marks even on the light level (a clownfish IS its bands)
    ctx.save(); sil(); ctx.clip(); ctx.scale(ct, 1); ctx.globalAlpha *= Math.min(1, act * 1.2);
    if (sp) speciesMarks(ctx, sp, L, Hm, detail);
    else if (kind.pal === 'salmon') {
      ctx.fillStyle = 'rgba(15,10,25,0.5)';
      for (let i = 0; i < 16; i++) { const x = L * (0.3 - (i % 8) * 0.075) + (i > 7 ? L * 0.03 : 0), y = -Hm * (0.12 + ((i * 37) % 10) / 14) * (i > 7 ? 0.65 : 1); ctx.beginPath(); ctx.arc(x, y, Math.max(1, L * 0.011), 0, TAU); ctx.fill(); }
    } else if (kind.pal === 'bangda') {
      ctx.strokeStyle = 'rgba(8,24,40,0.62)'; ctx.lineWidth = Math.max(1.4, L * 0.018);
      for (let i = 0; i < 11; i++) { const x = L * (0.34 - i * 0.055); ctx.beginPath(); ctx.moveTo(x, -Hm * 0.95); ctx.quadraticCurveTo(x - L * 0.03, -Hm * 0.62, x + L * 0.005, -Hm * 0.38); ctx.quadraticCurveTo(x - L * 0.02, -Hm * 0.2, x - L * 0.005, -Hm * 0.02); ctx.stroke(); }
    } else {
      if (kind.bars) { ctx.strokeStyle = 'rgba(20,10,60,0.45)'; ctx.lineWidth = Math.max(1.5, L * 0.025); for (let i = 0; i < 4; i++) { const x = L * (0.28 - i * 0.14); ctx.beginPath(); ctx.moveTo(x, -Hm * 0.85); ctx.quadraticCurveTo(x - L * 0.04, 0, x, Hm * 0.6); ctx.stroke(); } }
    }
    if (!detail) { ctx.restore(); } else {
    const tile = scaleTile();                                                                // V2.3: fine overlapping scales (one cached pattern: cheap to fill)
    if (tile && ctx.createPattern) {
      const pat = ctx.createPattern(tile, 'repeat'), k = Math.max(0.5, L / 150);
      if (pat) { ctx.save(); ctx.scale(k, k); ctx.fillStyle = pat; ctx.fillRect(-L / k, -Hm / k * 1.4, L / k * 2, Hm / k * 2.8); ctx.restore(); }
    }
    { const sx = L * (0.9 * ((t * 0.18 + c.phase / 6.3) % 1) - 0.45);                      // a soft silver sheen sliding along the flank
      const sh = ctx.createLinearGradient(sx - L * 0.14, 0, sx + L * 0.14, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(235,248,255,0.2)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sh; ctx.fillRect(sx - L * 0.14, -Hm * 1.2, L * 0.28, Hm * 2.4); }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(1, L * 0.008);       // lateral line
    ctx.beginPath(); ctx.moveTo(L * 0.2, -Hm * 0.05); ctx.quadraticCurveTo(-L * 0.1, Hm * 0.04, -L * 0.4, 0); ctx.stroke();
    ctx.restore();
    }
  }

  // 7. gill covers - BOTH sides. Each is on the body surface, so it swings out of sight behind the head as the fish turns.
  const gill = (side) => {
    const v = side * ct;                                                                    // how much this side faces us
    if (v < -0.12) return;
    const alpha = clamp((v + 0.12) / 0.4, 0, 1);
    const u = 0.7, pz = side * (Wm * profile(u) + fl(u)), x0 = (u - 0.5) * L, e = [], e2 = [];
    for (let j = 0; j <= 6; j++) {
      const k = j / 6, y = -Hm * profile(u) * 0.55 + k * Hm * profile(u) * 1.0, bow = Math.sin(k * Math.PI);
      e.push(P(x0 - L * 0.05 * bow, y, pz));
      e2.push(P(x0 - L * (0.05 + 0.03 * br) * bow - L * 0.012, y, pz + side * Hm * 0.05 * br));
    }
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(e[0][0], e[0][1]); e.forEach((q) => ctx.lineTo(q[0], q[1])); const fr = P(x0 + L * 0.07, 0, pz); ctx.lineTo(fr[0], fr[1]); ctx.closePath(); ctx.fill();   // shine on the cover plate
    if (br > 0.3) {                                                                         // the opening: red gill filaments show while the cover is lifted
      ctx.fillStyle = 'rgba(170,25,32,' + (0.4 + 0.5 * br).toFixed(2) + ')';
      ctx.beginPath(); ctx.moveTo(e[0][0], e[0][1]); e.forEach((q) => ctx.lineTo(q[0], q[1])); for (let j = e2.length - 1; j >= 0; j--) ctx.lineTo(e2[j][0], e2[j][1]); ctx.closePath(); ctx.fill();
      if (detail) { ctx.strokeStyle = 'rgba(255,150,140,' + (0.5 * br).toFixed(2) + ')'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = 1; j < 6; j++) { ctx.moveTo(e[j][0], e[j][1]); ctx.lineTo(e2[j][0], e2[j][1]); } ctx.stroke(); }
    }
    ctx.strokeStyle = 'rgba(15,28,42,0.55)'; ctx.lineWidth = Math.max(1, L * 0.011);        // the cover's edge
    ctx.beginPath(); ctx.moveTo(e[0][0], e[0][1]); e.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.stroke();
    ctx.globalAlpha /= alpha;
  };
  gill(1); gill(-1);

  // 8. mouth (opens with the breath)
  { const side = ct >= 0 ? 1 : -1, a = P(0.495 * L, Hm * 0.02, 0), b = P(0.42 * L, Hm * (0.1 + 0.1 * br), side * Wm * 0.3);
    ctx.strokeStyle = 'rgba(10,22,36,0.6)'; ctx.lineWidth = Math.max(1, L * 0.009); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, b[1] + 1, b[0], b[1]); ctx.stroke(); }

  // 9. eyes - one each side; only the side that faces us is drawn, squeezed as it turns away
  const eye = (side) => {
    const v = side * ct;
    if (v < -0.2) return;
    const u = 0.86, e = P((u - 0.5) * L, -Hm * profile(u) * 0.3, side * Wm * profile(u) * 0.92);
    const er = Math.max(2.2, Hm * 0.21), sq = clamp(0.28 + Math.abs(v) * 0.85, 0.28, 1), a = clamp((v + 0.2) / 0.45, 0, 1);
    ctx.globalAlpha *= a;
    ctx.fillStyle = 'rgba(8,14,24,0.55)'; ctx.beginPath(); ctx.ellipse(e[0], e[1], er * 1.12 * sq, er * 1.12, 0, 0, TAU); ctx.fill();      // V2.3: dark socket, silver-gold iris, black pupil, one small glint - no cartoon white
    const ir = ctx.createRadialGradient(e[0] - er * 0.15 * side, e[1] - er * 0.15, er * 0.1, e[0], e[1], er);
    ir.addColorStop(0, 'hsl(44,60%,72%)'); ir.addColorStop(0.65, 'hsl(38,45%,45%)'); ir.addColorStop(1, 'hsl(30,40%,22%)');
    ctx.fillStyle = ir; ctx.beginPath(); ctx.ellipse(e[0], e[1], er * 0.95 * sq, er * 0.95, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#05070c'; ctx.beginPath(); ctx.ellipse(e[0] + er * 0.08 * Math.sign(ct || 1), e[1], er * 0.5 * sq, er * 0.5, 0, 0, TAU); ctx.fill();
    if (v > 0.25) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(e[0] - er * 0.25, e[1] - er * 0.3, er * 0.16, 0, TAU); ctx.fill(); }
    ctx.globalAlpha /= a;
  };
  eye(1); eye(-1);

  // 10. near pectoral fin and, when the tail swings towards us, the tail - last, so they overlap the body
  if (pf[0].D >= 0) pf[0].draw();
  if (pf[1].D >= 0) pf[1].draw();
  if (tailD >= 0) drawTail();
}

/** A prawn: a curved chain of shiny segments (spheres), seen through the same yaw, with legs, feelers and a tail fan. */
export function prawn3d(ctx, c, t, slices) {
  const hu = 16 + (c.hue % 12);                                  // V2.3: a natural shrimp: translucent grey-pink with a warm tint, not a bright toy
  const L = c.len, segs = 7, yaw = yawOf(c.face, c.spin), ct = Math.cos(yaw), st = Math.sin(yaw), ast = Math.abs(st);
  const sw = Math.sin(t * 5 + c.phase);
  const P = (x, y, z) => [x * ct + z * st, y, -x * st + z * ct];
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const k = i / (segs - 1), x = L * (0.36 - k * 0.7), y = -Math.sin(k * Math.PI * 0.95) * L * 0.2 + sw * 0.05 * L * k, z = Math.sin(t * 5 + c.phase - k * 2.2) * L * 0.05 * k;
    const p = P(x, y, z);
    pts.push({ X: p[0], Y: p[1], D: p[2], r: L * (i === 0 ? 0.135 : 0.118 - k * 0.05), k });
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // feelers (long, from the head) and legs (little, under every second segment)
  ctx.strokeStyle = hsl(hu, 40, 62, 0.9); ctx.lineWidth = 0.8;
  for (let s = -1; s <= 1; s += 2) {
    const a = P(L * 0.42, -L * 0.1, s * L * 0.03), m = P(L * 0.7, -L * (0.3 + 0.04 * sw), s * L * 0.12), b = P(L * 0.98, -L * 0.2 + sw * L * 0.04, s * L * 0.22);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.stroke();
  }
  ctx.strokeStyle = hsl(hu, 35, 36, 0.85); ctx.lineWidth = Math.max(1, L * 0.014);
  for (let i = 1; i < segs - 1; i += 2) for (let s = -1; s <= 1; s += 2) {
    const q = pts[i], sw2 = Math.sin(t * 7 + i + c.phase) * 0.03 * L;
    const b = P(L * (0.4 - q.k * 0.8) - L * 0.04, 0, s * q.r * 1.3);
    ctx.beginPath(); ctx.moveTo(q.X, q.Y + q.r * 0.5); ctx.lineTo(b[0], q.Y + q.r * 1.7 + sw2); ctx.stroke();
  }
  // tail fan (flat in the plane of the body)
  const tl = pts[segs - 1], fx = tl.X - L * 0.04 * Math.sign(ct || 1), fy = tl.Y;
  const dx = L * 0.17 * ct, fan = [[fx, fy], [fx - dx, fy - L * 0.1], [fx - dx * 1.25, fy + L * 0.01], [fx - dx, fy + L * 0.11 + sw * L * 0.02]];
  // segments, far to near, each a shaded sphere with a darker rim line = shell plates
  const order = pts.map((q, i) => ({ q, i })).sort((a, b) => a.q.D - b.q.D);
  ctx.globalAlpha *= 0.85; ctx.fillStyle = hsl(hu, 42, 56, 0.9); ctx.beginPath(); ctx.moveTo(fan[0][0], fan[0][1]); for (let i = 1; i < fan.length; i++) ctx.lineTo(fan[i][0], fan[i][1]); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = hsl(hu, 30, 30, 0.45); ctx.lineWidth = 0.7; ctx.stroke(); ctx.globalAlpha /= 0.85;
  for (const o of order) {
    const q = o.q, rx = q.r * (1.25 * Math.abs(ct) + 0.95 * ast), ry = q.r;
    const g = ctx.createRadialGradient(q.X - rx * 0.35, q.Y - ry * 0.45, ry * 0.1, q.X, q.Y, ry * 1.25);
    g.addColorStop(0, hsl(hu, 45, 78)); g.addColorStop(0.45, hsl(hu, 42, 60 - q.k * 8)); g.addColorStop(1, hsl(hu, 35, 30));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(q.X, q.Y, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = hsl(hu, 30, 24, 0.4); ctx.lineWidth = 0.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(70,40,30,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.X, q.Y, ry * 0.96, 0.5, 2.6); ctx.stroke();      // overlapping shell plate edge
  }
  // eyes on the head (the side that faces us)
  for (let s = -1; s <= 1; s += 2) {
    const v = s * ct; if (v < -0.2) continue;
    const e = P(L * 0.43, -L * 0.13, s * L * 0.07), er = Math.max(1.6, L * 0.032);
    ctx.fillStyle = '#1a0a30'; ctx.beginPath(); ctx.arc(e[0], e[1], er, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(e[0] - er * 0.3, e[1] - er * 0.3, er * 0.3, 0, TAU); ctx.fill();
  }
}

/** V3.1: a real-looking shore crab, seen from above and a little in front, scuttling sideways on four pairs of jointed legs.
 *  Each foot is planted on the sand while the body slides past it, then lifts and steps ahead (alternating tetrapod gait, driven by c.gait which
 *  the model advances only while the crab really moves). Domed shell with side teeth, ridges and a rim, tapered tube legs with a lit edge,
 *  two big claws (slow wave when it rests, to the mouth when it feeds), eyes on stalks that peep and dip. Canvas 2D only. */
function tube(ctx, pts, w0, w1, dark, lite) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < pts.length - 1; i++) {
      const k = i / (pts.length - 1), w = (w0 + (w1 - w0) * k) * (pass ? 0.42 : 1);
      ctx.strokeStyle = pass ? lite : dark; ctx.lineWidth = Math.max(0.8, w);
      ctx.beginPath(); ctx.moveTo(pts[i][0] - pass * w0 * 0.12, pts[i][1] - pass * w0 * 0.14); ctx.lineTo(pts[i + 1][0] - pass * w0 * 0.12, pts[i + 1][1] - pass * w0 * 0.14); ctx.stroke();
    }
  }
}
export function crab3d(ctx, c, t) {
  const hu = 6 + (c.hue % 10);
  const L = c.len, g = c.gait || 0, moving = c.pause > 0 ? 0 : 1, dir = c.dir || 1;
  const rest = 1 - moving, feed = rest * Math.max(0, Math.sin(t * 1.3 + c.phase * 3)) ** 2;       // brings food to its mouth now and then
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const legDark = hsl(hu, 46, 24), legLite = hsl(hu + 4, 55, 52);
  const S = L * 0.2;                                                                               // stride length
  // ---- eight walking legs: planted foot slides back with the body, then lifts and steps ahead
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 4; i++) {
    const ph = g + (((i + (s > 0 ? 1 : 0)) % 2) * Math.PI) + i * 0.35;
    const p = (((ph / (Math.PI * 2)) % 1) + 1) % 1;                                                // 0..1 inside one step
    const stance = p < 0.62;
    const off = moving ? (stance ? S * (0.5 - p / 0.62) : -S * 0.5 + S * ((p - 0.62) / 0.38)) * -dir * -1 : 0;   // foot along x relative to the body
    const lift = moving && !stance ? Math.sin(Math.PI * (p - 0.62) / 0.38) * L * 0.09 : 0;
    const hx = s * L * (0.25 - i * 0.012), hy = -L * 0.03 + i * L * 0.05;
    const fx = s * L * (0.58 + (i === 1 || i === 2 ? 0.06 : 0)) + off * 0.6, fy = L * (0.12 + i * 0.075) - lift;
    const kx = hx + (fx - hx) * 0.52 + s * L * 0.03, ky = Math.min(hy, fy) - L * 0.2 - lift * 0.5 + (i - 1.5) * L * 0.01;
    tube(ctx, [[hx, hy], [kx, ky], [fx, fy]], L * 0.058, L * 0.03, legDark, legLite);
    ctx.strokeStyle = hsl(hu, 40, 20); ctx.lineWidth = Math.max(1, L * 0.022);                      // pointed foot tip (dactyl)
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + s * L * 0.012, fy + L * 0.055); ctx.stroke();
    ctx.fillStyle = hsl(hu + 6, 58, 62); ctx.beginPath(); ctx.arc(kx, ky, Math.max(1.2, L * 0.022), 0, TAU); ctx.fill();            // knee joint
  }
  // ---- shell: underside lip (thickness), dome, side teeth, ridges, rim light
  const rx = L * 0.34, ry = L * 0.225;
  const shell = (dy) => { ctx.beginPath(); for (let a = 0; a <= 64; a++) { const th = a / 64 * TAU, sn = Math.sin(th), cs = Math.cos(th); const x = cs * rx * (1 + 0.04 * Math.abs(sn)), y = sn * ry * (sn < 0 ? 0.82 : 1) + dy; if (a) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); };
  ctx.fillStyle = hsl(hu, 45, 15); shell(L * 0.045); ctx.fill();
  for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 5; k++) {                                  // side teeth of the shell
    const th = Math.PI * (s > 0 ? -0.42 + k * 0.13 : 1.42 - k * 0.13), x = Math.cos(th) * rx * 1.02, y = Math.sin(th) * ry * 0.9;
    ctx.fillStyle = hsl(hu, 48, 26); ctx.beginPath(); ctx.moveTo(x, y - L * 0.025); ctx.lineTo(x + s * L * 0.035, y + L * 0.005); ctx.lineTo(x, y + L * 0.03); ctx.closePath(); ctx.fill();
  }
  const dome = ctx.createRadialGradient(-rx * 0.3, -ry * 0.55, L * 0.02, 0, 0, rx * 1.05);
  dome.addColorStop(0, hsl(hu + 8, 62, 68)); dome.addColorStop(0.4, hsl(hu + 2, 58, 50)); dome.addColorStop(0.8, hsl(hu, 50, 32)); dome.addColorStop(1, hsl(hu, 45, 20));
  ctx.fillStyle = dome; shell(0); ctx.fill();
  ctx.strokeStyle = 'rgba(255,225,190,0.5)'; ctx.lineWidth = Math.max(1, L * 0.018); shell(0); ctx.save(); ctx.clip(); ctx.translate(-L * 0.012, -L * 0.014); ctx.stroke(); ctx.restore();   // lit rim, upper left
  ctx.strokeStyle = hsl(hu, 45, 14, 0.9); ctx.lineWidth = 1.1; shell(0); ctx.stroke();
  ctx.save(); shell(0); ctx.clip();
  ctx.strokeStyle = 'rgba(40,12,6,0.30)'; ctx.lineWidth = Math.max(1, L * 0.016);                 // grooves between the shell regions
  ctx.beginPath(); ctx.arc(0, -ry * 0.1, rx * 0.5, 3.6, 5.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-rx * 0.2, ry * 0.05); ctx.quadraticCurveTo(0, ry * 0.3, rx * 0.2, ry * 0.05); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-rx * 0.55, ry * 0.2); ctx.quadraticCurveTo(-rx * 0.3, ry * 0.5, -rx * 0.1, ry * 0.6); ctx.moveTo(rx * 0.55, ry * 0.2); ctx.quadraticCurveTo(rx * 0.3, ry * 0.5, rx * 0.1, ry * 0.6); ctx.stroke();
  for (let i = 0; i < 40; i++) { const a = (i * 2.399) % TAU, r = ((i * 0.37) % 1) * 0.92; ctx.fillStyle = i % 3 ? 'rgba(40,15,8,0.17)' : 'rgba(255,225,190,0.16)'; ctx.beginPath(); ctx.arc(Math.cos(a) * rx * r, Math.sin(a) * ry * r, Math.max(0.7, L * 0.011), 0, TAU); ctx.fill(); }
  const gl = ctx.createRadialGradient(-rx * 0.35, -ry * 0.5, 0, -rx * 0.35, -ry * 0.5, rx * 0.5);                      // wet sheen
  gl.addColorStop(0, 'rgba(255,255,255,0.38)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  ctx.restore();
  // ---- eyes on stalks: peep up and dip down
  for (let s = -1; s <= 1; s += 2) {
    const up = 0.75 + 0.25 * Math.sin(t * 1.7 + s + c.phase), ex = s * L * 0.085, by = -ry * 0.78, ey = by - L * 0.11 * up;
    tube(ctx, [[ex, by], [ex * 1.05, ey]], L * 0.035, L * 0.03, hsl(hu, 40, 22), hsl(hu, 50, 50));
    ctx.fillStyle = '#0d0408'; ctx.beginPath(); ctx.arc(ex * 1.05, ey, Math.max(2, L * 0.04), 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(ex * 1.05 - L * 0.012, ey - L * 0.014, Math.max(0.8, L * 0.013), 0, TAU); ctx.fill();
  }
  // ---- two claws: wave slowly at rest, held low while scuttling, to the mouth when feeding
  for (let s = -1; s <= 1; s += 2) {
    const mine = s > 0 ? 1 : 0.8, wave = Math.sin(t * 1.6 + c.phase + s) * L * 0.03, ph = feed * (s > 0 ? 1 : 0.5) * (0.5 + 0.5 * Math.sin(t * 4 + s));
    const sx = s * L * 0.22, sy = -ry * 0.55;
    const cx = (s * L * 0.34) * (1 - ph * 0.7) + 0, cy = (-L * 0.42 + wave + moving * L * 0.06) * (1 - ph * 0.4) - ph * L * 0.05;
    const ex = s * L * 0.44, ey = -L * 0.2 - wave * 0.5;
    tube(ctx, [[sx, sy], [ex, ey], [cx, cy + L * 0.04]], L * 0.07, L * 0.05, legDark, legLite);
    const ang = s * 0.5 - (cx - ex) * 0.004, fw = L * 0.145 * mine, fh = L * 0.1 * mine;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    const open = 0.18 + 0.55 * (Math.sin(t * 2.2 + c.phase * 2 + s) * 0.5 + 0.5) * (moving ? 0.5 : 1) + ph * 0.3;
    const hand = ctx.createRadialGradient(-fw * 0.3, -fh * 0.5, fh * 0.1, 0, 0, fw);                                 // big claw hand
    hand.addColorStop(0, hsl(hu + 8, 60, 66)); hand.addColorStop(0.55, hsl(hu + 2, 56, 44)); hand.addColorStop(1, hsl(hu, 46, 24));
    ctx.fillStyle = hand; ctx.beginPath(); ctx.ellipse(0, 0, fw * 0.8, fh, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = hsl(hu, 45, 16, 0.9); ctx.lineWidth = 1; ctx.stroke();
    for (let f = -1; f <= 1; f += 2) {                                                                                // fixed finger (f<0) and moving finger (f>0), with teeth
      const a = f > 0 ? -open : 0.05;
      ctx.save(); ctx.translate(0, -fh * 0.6); ctx.rotate(a * s * f * 0.9 + (f < 0 ? 0 : 0));
      ctx.fillStyle = hsl(hu, 46, f < 0 ? 30 : 36); ctx.beginPath(); ctx.moveTo(-fw * 0.3, 0); ctx.lineTo(-fw * 0.08 * f, -fh * 1.9); ctx.lineTo(fw * 0.3, -fh * 0.05); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = hsl(hu, 45, 16, 0.8); ctx.lineWidth = 0.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,235,210,0.7)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-fw * 0.05 * f, -fh * (0.25 + k * 0.28), Math.max(0.5, L * 0.007), 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  }
}
