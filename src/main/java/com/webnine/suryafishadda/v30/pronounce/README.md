# v30/pronounce - how the voices SAY local names (V3.0)

Owner, Dec 11 2026: *"The English pronunciation of the town Kollegala is not correct ... it sounds like spelling: Kolegla. Make it sound more human, a local Kollegala accent."*

Kannada ಕೊಳ್ಳೇಗಾಲ = **Ko-llay-gaa-la**. An English voice squeezes the written word into "Kolegla", so before speaking the browser swaps the word
for a sound-alike spelling (`Kollegala = Kollay-gaala`). The SCREEN always shows the real name; only the voice gets the sound-alike.

* Languages: en, es, fr, it, pt (Latin-letter voices). Indian-script voices already say the name correctly in their own script.
* Defaults in `PronounceRules.DEFAULTS`; the admin can change them: Admin > **Pronunciation** (one `word = sounds like` per line, **Test** button speaks it).
* Stored in the existing `app_setting` table, key `pronounce.<lang>` (no new table).
* Endpoints: `GET /api/v30/pronounce` (public), `GET/PUT /api/admin/v30/pronounce[/{lang}]` (admin).
* Front end: `frontend/src/features/pronounce/` (same whole-word, longest-first replacement as `PronounceRules.apply`).
* Tests: `src/test/java/.../v30/pronounce/PronounceRulesTest.java`, `frontend/src/features/pronounce/pronounce.test.mjs`.
