# to-top (V2.2)

Floating "back to top" pill, bottom-left, on every customer screen. The words come from `toTop` in `lib/i18n22.js` (every language).
It appears after a real scroll and glides the page up slowly (ease-in-out, 1.8-3.4 s) using `features/glide-scroll`.
The first screen also glides to the top by itself when the welcome narration finishes (Home.jsx, `AFTER_WELCOME_MS` rest first).
Files: `logic.js` (pure), `ToTopButton.jsx`, `to-top.css`. Tests: `logic.test.mjs`.

## V6.0
Moved from the bottom-left (it covered the Games button) into the header tools. While you scroll it floats in the top band (top-left), because the header itself scrolls away. It has a soft blue edge.
