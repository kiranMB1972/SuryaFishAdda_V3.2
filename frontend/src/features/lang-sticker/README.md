# lang-sticker (V2.4)

CSS only. Turns the first screen's "Choose your language" board into a colourful glossy 3D **sticker** on the aquarium glass
(white die-cut edge, slight tilt, lifted shadow, gloss band, peeling corner, one candy colour per language, gold = chosen).
The V2.0 board screws (`::before` / `::after` in `theme-3d`) are re-used as the gloss band and the peeling corner.
Also makes the header one line tall now that the International links live beside the heading (`features/intl-pick`).
Imported last in `main.jsx` so it only overrides `theme-3d` / `home-layout`.

**V3.0:** overridden by `features/glass-decal` (transparent sticker spread on the glass, loaded last).
