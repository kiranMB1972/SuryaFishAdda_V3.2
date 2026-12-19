# sound-conductor (V2.4)

The one owner of the speaker so the radio and the narration never clash. `lib/voice.js` sends `fishadda:sound`
(`signal.js`: speech on/off with its length, mic on/off, stop); `conductor.js` (pure, tested in `conductor.test.mjs`) turns that into the radio's
volume / pause ten times a second. Numbers: dip to 10 %, fade down 0.5 s, rest 1.5 s, fade up 2 s, watchdog = 95 ms per character + 3 s.
