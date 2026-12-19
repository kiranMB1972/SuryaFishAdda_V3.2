# radio-bar (V3.0)

Owner, Dec 11 2026: *"Provide a mute button to the live Radio. Add more and all possible online/web radio channels for all languages, including
international voices too. Reduce the height of the radio panel and fit it at the top most panel when played. The Move button should make the
radio panel hover / be dragged to any corner / side of the main screen / order screen. Unrestricted location movement required for radio only."*

* The V2.4 player card is now a **slim one-line bar** (~40 px). While it plays it is **docked in the top header** (`RadioSlot.jsx` keeps the space beside the clock).
* **✥ Move**: hold and drag it anywhere on the screen (any corner / side, over any screen); a tap lifts it off the header. **⤒** puts it back at the top. Remembered.
* **Mute** (speaker icon): red and glowing while muted - the clock's radio button turns red too. The station keeps playing silently (instant unmute). Remembered.
* **Channel groups**: Devotional (the V2.4 list, unchanged) / All stations of the language / International voices -> `GET /api/v30/radio/channels` (`v30/radiodial`).
  A **station list** picks any station; ⏭ = next. A group with no stations right now falls back to Devotional.
* The bar always lives in `<body>` (portal) and is never moved to another parent, so the YouTube player (when used) is never reloaded.
* Files: `store.js` (mute / place / group, tested in `store.test.mjs`), `RadioSlot.jsx`, `radio-bar.css`. Host: `devotional-radio/DevotionalRadio.jsx`.
