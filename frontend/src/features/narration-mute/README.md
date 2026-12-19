# narration-mute (V2.2, button moved in V2.3)

One switch that silences **every** spoken narration: welcome speech, menu narration, notices / warnings / errors read aloud, kitchen "token ready".
The text stays on screen and in the top-right panels.

* **The button** is the round speaker above the language list on the first screen (Home.jsx). Click = mute (stops the voice at once); click again = unmute and replay the welcome. The header button of V2.2 was removed in V2.3 (two buttons confused the owner).
* The choice is remembered in the browser (`localStorage`, key `fishadda.muted`); blocked storage still works for the visit. It also holds on the order screen.
* Single choke point: `speak()` in `lib/voice.js` returns `false` while muted (one marked line); `voice.js` registers `stopSpeaking` so muting cuts the current voice.
* Files: `state.js` (pure). Tests: `state.test.mjs`. Words: `mute`, `unmute` in `lib/i18n22.js`.
