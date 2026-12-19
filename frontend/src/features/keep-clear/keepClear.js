// Feature: keep-clear (V3.0) - the floating "Speak your order" button never sits on top of an important control.
// Owner, Dec 11 2026 (3rd picture): "Place order & Speak your order buttons overlapping. Fix it somehow."
// The customer's chosen place for the button stays remembered; only while it would cover "Place order", the mobile / name boxes or a
// delete button, it slides to the nearest free spot (above, below, left or right) and comes back when the way is clear. Pure maths here.

/** Selector of what must never be covered (order screen + any element marked data-keep-clear). */
export const KEEP_CLEAR = '[data-keep-clear], .cart .cta, .cart .field, .cart .name-input, .cart .cl-del, .bulk-box';

const hit = (a, b, gap) => a.x < b.right + gap && a.x + a.w > b.left - gap && a.y < b.bottom + gap && a.y + a.h > b.top - gap;

/**
 * pos = {x, y} the button's wanted top-left, w/h its size, rects = viewport rectangles {left, top, right, bottom} to keep clear.
 * Returns the wanted spot when it is clear, else the nearest clear spot inside the window (margin 8), else the wanted spot.
 */
export function clearSpot(pos, w, h, rects, vw, vh, gap = 10) {
  const list = (rects || []).filter((r) => r && r.right > r.left && r.bottom > r.top && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw);
  const clamp = (x, y) => ({ x: Math.min(Math.max(8, x), Math.max(8, vw - w - 8)), y: Math.min(Math.max(8, y), Math.max(8, vh - h - 8)) });
  const free = (p) => !list.some((r) => hit({ x: p.x, y: p.y, w, h }, r, gap));
  const start = clamp(pos.x, pos.y);
  if (free(start)) return start;
  const cands = [];
  list.filter((r) => hit({ x: start.x, y: start.y, w, h }, r, gap)).forEach((r) => {
    cands.push(clamp(start.x, r.top - h - gap - 1), clamp(start.x, r.bottom + gap + 1), clamp(r.left - w - gap - 1, start.y), clamp(r.right + gap + 1, start.y));
  });
  const ok = cands.filter(free).sort((a, b) => Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y));
  if (ok.length) return ok[0];
  const left = Math.min(...list.map((r) => r.left));                                    // last try: left of everything that must stay clear
  const p = clamp(left - w - gap - 1, start.y);
  return free(p) ? p : start;
}
