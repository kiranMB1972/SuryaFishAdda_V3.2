# name-input

"Your name" typed in English or the chosen language (phonetic + on-screen letters). Map comes from the Java keyboard service.

* **Files:** translit.js (engine), firstTwo.js, keyboardApi.js, NameInput.jsx
* **Tests:** translit.test.mjs + fixtures/*.json (real Java output)
* **Used by / endpoint:** Order.jsx; server: v2/keyboard
* **Rule:** keep it self-contained; see `docs/ARCHITECTURE_V2.md`.
