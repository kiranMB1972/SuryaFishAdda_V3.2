# keep-clear (V3.0)

Owner, Dec 11 2026 (3rd picture): *"'Place order' & 'Speak your order' buttons overlapping. Fix it somehow."*

The floating "Speak your order" button (features/speak-button) keeps the place the customer dragged it to, but while it would cover an important
control - **Place order**, the mobile / name boxes, a delete button, the bulk box, or anything marked `data-keep-clear` - it slides smoothly to the
nearest free spot (above / below / left / right) and slides back when the way is clear (page scrolled, cart changed, window resized).

* `keepClear.js` - `clearSpot(pos, w, h, rects, vw, vh)` pure maths + `KEEP_CLEAR` selector. Tests: `keepClear.test.mjs`.
* Checked on scroll / resize (once per frame at most) and twice a second while the order screen is open - a few rectangles, no cost on old PCs.
