# lang-own (V3.0)

Owner bug, Dec 11 2026: *"Konkani is chosen and the message shown is 'Kannada selected'. Same with Tulu."*

Tulu and Konkani borrow the Kannada words (Sanskrit borrows Hindi). The "selected" message borrowed the word "Kannada" too.
Fix: `lib/i18n30.js` `OWN_30` holds the words that must name the chosen language itself; `t()` looks there FIRST, then the borrowed words.
Tests: `own.test.mjs` (every language names itself).
