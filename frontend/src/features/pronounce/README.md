# pronounce (V3.0)

Owner, Dec 11 2026: *"The English pronunciation of the town Kollegala is not correct ... currently it sounds like spelling: Kolegla."*

* `sayAs(text, lang)` swaps local names for a sound-alike just before a Latin-letter voice (en, es, fr, it, pt) speaks. The screen keeps the real spelling.
* Default: `Kollegala -> Kollay-gaala` (Kannada ಕೊಳ್ಳೇಗಾಲ = Ko-llay-gaa-la), plus Kollegal, Chamarajanagara, Bangda.
* The hotel admin can tune each language: Admin > **Pronunciation** (`word = sounds like`, one per line) with a **Test** button. Server: `v30/pronounce`.
* Hook-up: one line in `lib/voice.js` `speak()`; rules loaded once by `App.jsx` (`loadPronounce`). Offline -> the defaults.
* Tests: `pronounce.test.mjs` (same cases as Java `PronounceRulesTest`).
