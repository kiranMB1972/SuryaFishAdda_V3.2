# Feature: voice-pick (V6.0)

Say a language on the Home screen ("Kannada", "Tamil", "ಕನ್ನಡ", "Tamizh", "Spanish" ... all 16) → the welcome starts in it. Say "Games" → the Games window opens.
In the Games window: say a game's name ("Jungle Runner", "Formula one", "Bike" ...) → it starts; "Exit" → leave.

- `words.js` (pure, tested): language words, game words (full name + a unique first word + `say` aliases), exit words, the **first-voice-wins lock**. Two languages in one breath = ignored.
- `listener.js`: one continuous Edge listener (en-IN). It runs only while wanted, rests when the tab is hidden, and stops cleanly when offline or blocked (the screen works with taps as before). It also reads the settings (`GET /api/v6/voice-pick`) and reports picks (`POST /api/v6/voice-pick/heard`).
- `VoiceMic.jsx`: the green "listening" dot with a short hint.

Limits: PC Edge only, online only (Edge's speech service). Edge on phones cannot listen. Speaking right after a voice pick depends on Edge following the `AutoplayAllowlist` policy (scripts/Edge_Mic_Allow.ps1). If it doesn't, the welcome text types out and one tap plays it.

## V6.1 - the voice host
- `VoiceHost.jsx`: Home always listens (before and after the welcome). Sobhana speaks the guide, the mic orb + live pill show listening / hearing / speaking, and what was heard pops up as an "8093 HEARD" flash with a spoken answer. It pauses while the app speaks, and steps aside while the Games window listens (`fishadda:games-state`). Every spoken line is also sent as `fishadda:host-said` (tests and logs).
- `host.js` (pure): commands, guide texts, when the guide is due, the polite "sorry".
- `brain.js` (pure): Hey Surya, world languages (60+ names, 14 writing systems), dish prices (longest dish name wins), menu, hours, who made you.
- `micLevel.js`: the real microphone loudness for the orb (about 20 updates a second, only while listening and visible).
- `listener.js`: + `onInterim` (the words while they are being said).
- Tested: node tests for every rule file + an end-to-end run with a simulated microphone (18 phrases, all passed).

(V6.1: the V6.0 text hint `VoiceMic.jsx` + `voice-pick.css` were removed - replaced by the mic orb and the live pill in `VoiceHost.jsx`.)
