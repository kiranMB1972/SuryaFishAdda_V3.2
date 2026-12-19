// Feature: speak-button - the maths of dragging the floating button. Pure functions (testable).

/** A press that moves less than `threshold` pixels is a click, more is a drag. */
export const isDrag = (dx, dy, threshold = 6) => Math.hypot(dx, dy) > threshold;

/** Keeps the whole button inside the window (with a small margin). */
export function clampPos(x, y, w, h, vw, vh, margin = 8) {
  return { x: Math.min(Math.max(margin, x), Math.max(margin, vw - w - margin)), y: Math.min(Math.max(margin, y), Math.max(margin, vh - h - margin)) };
}

/** Positions are stored as fractions of the window, so a resized window or another screen still shows the button. */
export const toFraction = (x, y, vw, vh) => ({ fx: vw ? x / vw : 0, fy: vh ? y / vh : 0 });
export const fromFraction = (fx, fy, vw, vh) => ({ x: fx * vw, y: fy * vh });

/** Which side of the button has room for the "Did you mean" pop-up: 'above' | 'below'. */
export const popupSide = (y, vh) => (y > vh / 2 ? 'above' : 'below');
