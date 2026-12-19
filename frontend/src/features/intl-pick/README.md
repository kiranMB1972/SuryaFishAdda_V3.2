# intl-pick (V2.4)

International narration languages as one drop-down **beside "Choose your language"** on the first screen:
Español (Spain voice), Français (France voice), Italiano (Italy voice), Português (Brazil voice).
Replaces the V2.2 `intl-links` (the shivering links under "Hotel admin"), so the header is one line lower and its gold line moved up.

* A pick dispatches `fishadda:intl {code}`; `pages/Home.jsx` switches language and plays the welcome (starting it if needed).
* Voices: ORIGINAL accents only - es-ES, fr-FR, it-IT, pt-BR (`lib/voice.js voiceFits`). No fitting voice on the PC -> text only.
* The order screen keeps its own language drop-down (`features/order-lang`, International group) - the new languages appear there by themselves (`LANGS` with `intl: true`).
* Tests: `voice.test.mjs` (accent rules, incl. Italian / Portuguese).
