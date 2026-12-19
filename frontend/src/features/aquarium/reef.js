// Feature: aquarium (V2.4) - the sea floor. Owner (Dec 10 2026): "add more colourful weeds at the floor, some starfish, shells, conches".
// PERFORMANCE: everything that does not move (sand, pebbles, starfish, scallops, cowries, conches, coral heads) is painted ONCE into its
// own small canvas per tank size and then stamped every frame (one drawImage). Only the weeds sway, and they are simple filled ribbons.
// The perf governor's level decides how many weeds sway (all / half / a few / none at the lightest level).
// Canvas 2D only, no images: works in old Edge.
import { rng } from '../confetti-notices/confetti.js';

const TAU = 6.2832;
const hsl = (h, s, l, a) => 'hsla(' + (((h % 360) + 360) % 360) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')';

/** Natural seaweed / sea-grass colours: kelp greens, red algae, purple, golden-brown, coral orange, sea-lettuce lime. */
export const WEED_COLOURS = [[132, 55, 34], [96, 58, 42], [350, 58, 42], [286, 42, 40], [36, 62, 40], [16, 72, 48], [160, 50, 30], [72, 64, 44]];

/** The weeds that sway: built once from the seed (same tank, same garden). n = scene.weeds from the Java service. */
export function makeWeeds(w, h, n, seed) {
  const r = rng(seed || 77);
  const out = [];
  const count = Math.max(6, Math.round(n * 2.2));
  for (let i = 0; i < count; i++) {
    const c = WEED_COLOURS[Math.floor(r() * WEED_COLOURS.length)];
    const kind = r() < 0.6 ? 'ribbon' : r() < 0.75 ? 'grass' : 'fan';
    out.push({ x: (i + 0.5) * (w / count) + (r() - 0.5) * (w / count) * 0.8, h: h * (0.12 + r() * 0.24), phase: r() * TAU, hue: c[0], sat: c[1], lit: c[2],
      kind, blades: kind === 'grass' ? 4 + Math.floor(r() * 4) : kind === 'ribbon' ? 2 + Math.floor(r() * 2) : 1, wid: 5 + r() * 7, far: r() < 0.35 });
  }
  return out;
}

/** One weed, drawn at its swing for time t. base = y of the sand line. f = size factor of the tank. */
export function drawWeed(ctx, wd, t, base, f) {
  const sway = Math.sin(t * 0.8 + wd.phase) * 14 * f;
  const dim = wd.far ? 0.62 : 1;
  if (wd.kind === 'fan') {                                                    // a sea fan: a lacy fan on a short stalk, rocking gently
    const r = Math.min(wd.h * 0.24, 28 * f), cx = wd.x + sway * 0.25, cy = base - r * 0.75;
    ctx.fillStyle = hsl(wd.hue, wd.sat + 10, wd.lit + 6, 0.42 * dim);
    ctx.beginPath(); ctx.moveTo(wd.x, base); ctx.arc(cx, cy, r, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = hsl(wd.hue, wd.sat, wd.lit + 16, 0.7 * dim); ctx.lineWidth = Math.max(0.8, f);
    ctx.beginPath(); for (let k = 0; k <= 12; k++) { const a = Math.PI * (1.1 + k * 0.066); ctx.moveTo(wd.x, base); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.stroke();
    return;
  }
  for (let b = 0; b < wd.blades; b++) {
    const off = (b - (wd.blades - 1) / 2) * wd.wid * f * 0.9, hh = wd.h * (0.72 + 0.28 * Math.sin(b * 2.1 + wd.phase)), sw = sway * (0.8 + b * 0.12);
    const x0 = wd.x + off, wid = (wd.kind === 'grass' ? 2.2 : wd.wid) * f;
    const tipX = x0 + sw * 1.2, tipY = base - hh;
    const g = ctx.createLinearGradient(0, base, 0, tipY);
    g.addColorStop(0, hsl(wd.hue, wd.sat, wd.lit - 12, 0.95 * dim)); g.addColorStop(1, hsl(wd.hue + 8, wd.sat + 6, wd.lit + 14, 0.85 * dim));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x0 - wid / 2, base);                          // a tapered ribbon: two curved edges meeting at the tip
    ctx.bezierCurveTo(x0 - wid / 2 + sw * 0.5, base - hh * 0.35, x0 - wid * 0.4 - sw * 0.3, base - hh * 0.7, tipX, tipY);
    ctx.bezierCurveTo(x0 + wid * 0.4 - sw * 0.3, base - hh * 0.7, x0 + wid / 2 + sw * 0.5, base - hh * 0.35, x0 + wid / 2, base);
    ctx.closePath(); ctx.fill();
    if (wd.kind === 'ribbon' && !wd.far) { ctx.strokeStyle = hsl(wd.hue, wd.sat, wd.lit + 22, 0.35); ctx.lineWidth = Math.max(0.6, f * 0.7); ctx.beginPath(); ctx.moveTo(x0, base); ctx.quadraticCurveTo(x0 + sw * 0.3, base - hh * 0.55, tipX, tipY); ctx.stroke(); }
  }
}

// ---------- the still things on the sand (painted once) ----------

function starfish(g, x, y, R, hue, rot, r) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, 0.62);              // lying on the sand, seen at an angle
  g.fillStyle = 'rgba(30,15,5,0.3)'; g.beginPath(); g.ellipse(2, R * 0.25, R * 1.05, R * 0.75, 0, 0, TAU); g.fill();   // shadow
  const path = () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.38 : R * (0.92 + r() * 0.12); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (!i) g.moveTo(px, py); else g.quadraticCurveTo(Math.cos(a - Math.PI / 10) * rr * 0.9, Math.sin(a - Math.PI / 10) * rr * 0.9, px, py); } g.closePath(); };
  const gr = g.createRadialGradient(-R * 0.15, -R * 0.2, R * 0.05, 0, 0, R);
  gr.addColorStop(0, hsl(hue, 85, 66)); gr.addColorStop(0.6, hsl(hue, 80, 50)); gr.addColorStop(1, hsl(hue - 6, 70, 34));
  path(); g.fillStyle = gr; g.fill(); g.strokeStyle = hsl(hue, 60, 26, 0.7); g.lineWidth = 1; g.stroke();
  g.fillStyle = hsl(hue + 20, 90, 82, 0.8);                                   // bumpy skin: little bright knobs along each arm
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(Math.cos(a) * R * k * 0.2, Math.sin(a) * R * k * 0.2, Math.max(0.7, R * 0.05), 0, TAU); g.fill(); } }
  g.restore();
}

function scallop(g, x, y, R, hue, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(30,15,5,0.28)'; g.beginPath(); g.ellipse(2, R * 0.15, R * 1.05, R * 0.4, 0, 0, TAU); g.fill();
  const gr = g.createLinearGradient(0, -R, 0, R * 0.2);
  gr.addColorStop(0, hsl(hue, 70, 82)); gr.addColorStop(1, hsl(hue, 55, 52));
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, R * 0.15);
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.08 + i * 0.07), rr = R * (i % 2 ? 0.95 : 1.02); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.9); }
  g.closePath(); g.fill();
  g.strokeStyle = hsl(hue, 45, 40, 0.55); g.lineWidth = 0.9; g.beginPath();   // ribs fanning out from the hinge
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.1 + i * 0.1); g.moveTo(0, R * 0.12); g.lineTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.85); } g.stroke();
  g.fillStyle = hsl(hue, 50, 60); g.fillRect(-R * 0.22, R * 0.05, R * 0.44, R * 0.16);   // the little "ears" of the hinge
  g.restore();
}

function cowrie(g, x, y, R, hue) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(30,15,5,0.28)'; g.beginPath(); g.ellipse(2, R * 0.4, R, R * 0.35, 0, 0, TAU); g.fill();
  const gr = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.05, 0, 0, R);
  gr.addColorStop(0, '#fff8ec'); gr.addColorStop(0.5, hsl(hue, 55, 70)); gr.addColorStop(1, hsl(hue, 45, 38));
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, R, R * 0.62, 0, 0, TAU); g.fill();
  g.fillStyle = hsl(hue, 40, 30, 0.45); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-R * 0.6 + i * R * 0.15, -R * 0.15 + ((i * 7) % 3) * R * 0.08, R * 0.06, 0, TAU); g.fill(); }   // speckles
  g.fillStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.ellipse(-R * 0.3, -R * 0.3, R * 0.3, R * 0.1, -0.3, 0, TAU); g.fill();   // porcelain gloss
  g.restore();
}

/** A conch: spiral spire on one side, a wide flared lip opening in pink. */
function conch(g, x, y, R, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(30,15,5,0.3)'; g.beginPath(); g.ellipse(R * 0.1, R * 0.45, R * 1.25, R * 0.35, 0, 0, TAU); g.fill();
  const body = g.createLinearGradient(0, -R * 0.7, 0, R * 0.5);
  body.addColorStop(0, '#fbeedb'); body.addColorStop(0.5, '#e2bf94'); body.addColorStop(1, '#9c7448');
  g.fillStyle = body; g.beginPath();
  g.moveTo(-R * 1.25, 0);                                                      // spire tip (left) -> body -> siphon (right)
  g.quadraticCurveTo(-R * 0.6, -R * 0.75, R * 0.25, -R * 0.62); g.quadraticCurveTo(R * 0.95, -R * 0.4, R * 1.2, R * 0.08);
  g.quadraticCurveTo(R * 0.7, R * 0.42, -R * 0.1, R * 0.38); g.quadraticCurveTo(-R * 0.8, R * 0.3, -R * 1.25, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(110,70,35,0.55)'; g.lineWidth = 1;                     // the spiral whorls of the spire, with little knobs
  for (let i = 0; i < 4; i++) { const sx = -R * (1.05 - i * 0.22); g.beginPath(); g.moveTo(sx, -R * (0.12 + i * 0.1)); g.quadraticCurveTo(sx + R * 0.1, R * 0.05, sx + R * 0.02, R * (0.12 + i * 0.06)); g.stroke();
    g.fillStyle = '#f6e2c4'; g.beginPath(); g.arc(sx + R * 0.05, -R * (0.18 + i * 0.11), Math.max(1, R * 0.06), 0, TAU); g.fill(); }
  const lip = g.createRadialGradient(R * 0.45, R * 0.05, R * 0.02, R * 0.45, R * 0.05, R * 0.6);   // the famous pink opening
  lip.addColorStop(0, '#c2405e'); lip.addColorStop(0.45, '#f08aa0'); lip.addColorStop(1, '#ffd9c8');
  g.fillStyle = lip; g.beginPath(); g.ellipse(R * 0.42, R * 0.06, R * 0.55, R * 0.24, -0.12, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(1, R * 0.05); g.beginPath(); g.ellipse(R * 0.42, R * 0.06, R * 0.55, R * 0.24, -0.12, 3.6, 5.6); g.stroke();
  g.restore();
}

function coralHead(g, x, y, R, hue, r) {
  g.save(); g.translate(x, y);
  if (r() < 0.5) {                                                            // branching coral: little round-tipped fingers
    g.lineCap = 'round';
    const branch = (bx, by, len, a, d) => {
      const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len;
      g.strokeStyle = hsl(hue, 70, 46 + d * 6); g.lineWidth = Math.max(1.5, R * 0.16 - d * R * 0.03);
      g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
      if (d < 3) { branch(ex, ey, len * 0.72, a - 0.45 - r() * 0.2, d + 1); branch(ex, ey, len * 0.7, a + 0.45 + r() * 0.2, d + 1); }
      else { g.fillStyle = hsl(hue + 10, 90, 78); g.beginPath(); g.arc(ex, ey, Math.max(1.2, R * 0.07), 0, TAU); g.fill(); }
    };
    branch(0, 0, R * 0.55, -Math.PI / 2, 0);
  } else {                                                                     // brain coral: a ridged dome
    const gr = g.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, -R * 0.1, R);
    gr.addColorStop(0, hsl(hue, 70, 72)); gr.addColorStop(1, hsl(hue, 55, 36));
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, -R * 0.2, R, R * 0.62, 0, Math.PI, TAU); g.lineTo(R, 0); g.lineTo(-R, 0); g.closePath(); g.fill();
    g.strokeStyle = hsl(hue, 50, 30, 0.5); g.lineWidth = 1;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(0, -R * 0.05, R * (0.95 - i * 0.15), R * (0.6 - i * 0.09), 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
  }
  g.restore();
}

/** Paints the sand and every still thing on it into one canvas (made once per tank size). Returns null where there is no DOM (tests). */
export function paintFloor(w, h, f, seed) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h * 0.2));
  const g = cv.getContext('2d'); if (!g) return null;
  const top = h * 0.8, r = rng(seed || 99);
  g.translate(0, -top);
  // sand: warm dunes with ripples and fine grains
  const sand = g.createLinearGradient(0, h * 0.88, 0, h);
  sand.addColorStop(0, '#d2a95e'); sand.addColorStop(0.5, '#b38443'); sand.addColorStop(1, '#6b4a1c');
  g.fillStyle = sand; g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= w; x += 20) g.lineTo(x, h * 0.915 + Math.sin(x * 0.02) * 5 * f + Math.sin(x * 0.007 + 1) * 4 * f);
  g.lineTo(w, h); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,240,200,0.16)'; g.lineWidth = 1;
  for (let i = 0; i < 14; i++) { const y = h * (0.935 + (i % 5) * 0.012), x = r() * w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30 * f, y - 3 * f, x + 60 * f, y); g.stroke(); }
  for (let i = 0; i < Math.round(w / 3); i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,245,220,0.25)' : 'rgba(70,40,10,0.25)'; g.fillRect(r() * w, h * (0.93 + r() * 0.07), 1.2, 1.2); }
  // pebbles
  for (let i = 0; i < 18; i++) { const x = r() * w, y = h * (0.94 + r() * 0.05), rr = (2 + r() * 4) * f; const gp = g.createRadialGradient(x - rr * 0.3, y - rr * 0.4, 0, x, y, rr); gp.addColorStop(0, hsl(30 + r() * 40, 15, 72)); gp.addColorStop(1, hsl(25, 15, 32)); g.fillStyle = gp; g.beginPath(); g.ellipse(x, y, rr * 1.3, rr, 0, 0, TAU); g.fill(); }
  // coral heads at the back of the sand
  const nCoral = Math.max(3, Math.round(w / 260));
  for (let i = 0; i < nCoral; i++) coralHead(g, (i + 0.3 + r() * 0.4) * (w / nCoral), h * (0.925 + r() * 0.01), (22 + r() * 18) * f, [338, 16, 280, 8, 48][i % 5], r);
  // shells, starfish and conches on the sand (front)
  const nThings = Math.max(6, Math.round(w / 120));
  for (let i = 0; i < nThings; i++) {
    const x = (i + 0.15 + r() * 0.7) * (w / nThings), y = h * (0.955 + r() * 0.03), k = i % 5;
    if (k === 0) starfish(g, x, y, (14 + r() * 8) * f, [18, 6, 280, 32][Math.floor(r() * 4)], r() * TAU, r);
    else if (k === 1) scallop(g, x, y, (9 + r() * 5) * f, [24, 340, 40, 10][Math.floor(r() * 4)], (r() - 0.5) * 0.6);
    else if (k === 2) conch(g, x, y, (15 + r() * 6) * f, (r() - 0.5) * 0.5);
    else if (k === 3) cowrie(g, x, y, (6 + r() * 3) * f, 30 + r() * 20);
    else starfish(g, x, y, (10 + r() * 6) * f, [350, 200, 24][Math.floor(r() * 3)], r() * TAU, r);
  }
  return cv;
}
