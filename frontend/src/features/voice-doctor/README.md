# voice-doctor (V2.2)

Header link **Check voices** (it glows `!` when a language has no voice that fits the rule). Opens a panel: which voice each language will use on THIS PC,
a sample per language ("Hear" / "Audition all languages"), "Reload voices", and plain steps + links (Windows Speech settings, new Edge) for what is missing.
Ported lean from `PDF_To_Voice_JSON_Translation_V5_4_3` (voice-doctor.js).

* **Fish Adda rule (differs from the school prototype):** a voice of another country is NEVER used - no Indian voice for Spanish / French, no foreign accent for Indian languages. If only such a voice exists it is reported as "not used" and the text is shown only.
* A page cannot install a voice pack, a driver or a browser update; Windows / Edge ask the person. The panel says so and gives the shortest steps.
* Never opens by itself. Samples stop the page's own narration first.
* Files: `logic.js` (pure + injected speech engine), `VoiceDoctor.jsx`, `voice-doctor.css`. Tests: `logic.test.mjs` (errors, exceptions, abnormal and show-stopper cases, each with its reason).
