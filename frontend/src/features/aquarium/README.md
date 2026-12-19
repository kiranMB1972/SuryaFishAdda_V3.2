# aquarium

The live aquarium: one creature per dish, name + price tags, self-throttling.

* **Files:** model.js (world), perf.js (governor), draw.js (canvas), Aquarium.jsx
* **Tests:** aquarium.test.mjs
* **Used by / endpoint:** Home.jsx (hero), Order.jsx (band); server: v2/aquarium
* **Rule:** keep it self-contained; see `docs/ARCHITECTURE_V2.md`.

## V2.2
* `shape3d.js` - the creatures as small 3D models (fish lathe with yaw, prawn spheres, crab dome). `draw.js` only lays out the tank (sand, weeds, shadows, labels, depth order).
* Show fish SALMON / BANGDA come from `scene.showpieces` (no price, `show: true`, `hitTest` skips them).
* `perf.js` levels carry `slices` (16 / 11 / 8 / 6). Tests: `aquarium.test.mjs` (incl. a fake-canvas smoke test over every shape, turn angle and level).

## V2.4 (colour + sea floor)
* `species.js` - real species colours (menu fish, reef fish) and `assignSpecies` (two dishes of one shape never share a colour). `shape3d.js` draws the species' stops, fins and marks (spots, pearls, stripe, waves, dots, speckles, scale rims, clownfish bands, blue-tang mark) plus extra volume light.
* `reef.js` - colourful swaying weeds / sea fans (`makeWeeds`, `drawWeed`) and the still floor painted once per size (`paintFloor`: sand, pebbles, coral heads, starfish, scallops, cowries, conches). `perf.js` levels carry `weeds` (1 / 0.6 / 0.35 / 0.2).

## V3.1 crab
The crab is drawn by `crab3d` (see `shape3d.js`): oblique top view, 8 jointed tube legs on an alternating gait (`c.gait`), claws that wave / feed, eyes on stalks. `model.js` advances `c.gait` only while `pause <= 0`.

## V6.0 (Dec 18 2026)
- **Sharp tags:** name + price tags are drawn on their own canvas (`.aquarium-labels`) at the screen's pixel density, snapped to whole screen pixels. The speed saver can no longer blur them.
- **No see-saw:** `perf.js` does not climb back to a level it has fallen from twice, and climbing needs 10 calm runs (was 6). That was the "repeated blurring".
- **HD fish** at full quality (drawn at up to 1.25x screen density).
- **Up-and-down movers:** jellyfish (rise and sink) and seahorses (bob), `verticalPlan()` (pure, tested); fewer on a slow PC.
