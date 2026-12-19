# clock-compass (V2.4)

Under the "Open now / closed" pill on the first screen: a **compass**, the **time and date** (DD-Mon-YYYY HH:MI:SS, day name in the
chosen language) and, beside them, the **devotional radio** switch (`features/devotional-radio/RadioButton.jsx`).
* Clock: one update a second, none while the tab is hidden.
* Compass: turns with a phone / tablet compass sensor (`deviceorientationabsolute`); a desktop PC has no sensor, so it shows north up with a gentle idle sway.
* Pure helpers + tests: `clockText.js`, `clock.test.mjs`.

**V3.0:** drawn in the top HEADER beside Home on every customer screen (no longer on the first screen); compact + shivering look in `features/header-clock`; the needle has an inner `needle-quiver` group.
