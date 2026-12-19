# Feature: games (V5.0)

Three small family-friendly 3D games - **Night Racer**, **Star Flyer**, **Jungle Runner** - behind a gently "breathing" 🎮 Games button.

- **Lightweight:** three.js is a separate lazy chunk. Nothing is downloaded or run until the Games window is opened. One light, low-poly shapes, pixel ratio capped at 1.5, low-power GPU hint. The game stops when its window closes or the browser tab is hidden.
- **Rush rule:** 6 PM to 10 PM (`rushNow`) the games are off: the button stops breathing and the window only says to come back after 10 PM. A game that is open when 6 PM arrives closes itself.
- **Controls:** left / right arrows or A / D, space or up arrow to jump (Jungle Runner); on a phone swipe left / right, tap to jump, or use the three buttons.
- **Code:** `gameRules.js` (pure rules, tested), `engine3d.js` (drawing), `GamesButton.jsx`, `games.css`.
- **Honest limit:** these are small arcade games, not console-quality titles. Hundreds of such games would break the lightweight rule, so there are three.

- **V5.2:** `Esc` or the **✕ Exit** button (top of the window) leaves the games at once, and nothing else happens: no browser-history step is used, so it never jumps to another address.
- **V5.2: 13 worlds.** Ten more (Snow Sled, Desert Dash, Neon City Drive, Mud Rally, Moon Rover, Ocean Dive, Sky Glider, Lava Hop, Candy Run, Temple Dash) join the first three. Honest note: they are new worlds (colours, sky, obstacles) on the same three simple mechanics, not ten separate HD titles - that is what keeps the app light.

## V6.0 (Dec 18 2026)
- **F1 Grand Prix** (cockpit) and **Superbike Ride** (rider's eyes, leans into lane changes): `DEFS[].view`, faster (`speed`/`max`), antialiased, sharper pixels. The 13 older games stay as light as before.
- **Engine sound** `engineSound.js` (Web Audio, made live, no files) + `soundRules.js` (pure: gears, notes, what the device can play). Sound: **HD (high F1 pitch) / Normal / Off**, remembered per device. HD is only offered where the output is 44.1 kHz stereo or better.
- **Always back to Surya Fish Adda:** ✕ Exit, Esc, Backspace / Enter while playing, browser Back, voice "Exit"; **5-second watchdog** closes a hung game (or a 3D start that never comes) and shows a notice.
- **Voice:** a game's name starts it (features/voice-pick).
- **Look:** blue glowing button with a small shiver, spinning game pad and light-blue smoke (rests 6-10 PM and with reduce-motion). The window is see-through with a soft blur, and the buttons are semi-transparent gold.

## V6.0 - games only through port 8093 (owner, Dec 18 2026)
- The 3D engine file (built under the neutral name `/assets/sfa-play-*.js`, see vite.config.js) is given out only after `POST /api/v6/games/ticket` from a page of this server (`v6/gamelock`: HttpOnly, SameSite=Strict cookie, 30 min, key only in server memory). Pasting the file's address, linking it from another site or downloading it gets **403**, and the browser is told not to keep a copy (`no-store`).
- The engine runs only inside the app's page (`window.__fishaddaApp`) and not inside another site's frame; every page sends `frame-ancestors 'self'`, so no other website can show the app inside its own page.
- The games have **no address of their own** (a window inside the app, not a page), so there is no game URL to copy. Inside the Games window, selecting, copying, right-click and dragging are switched off.
- Honest limit: anything a browser has shown can be saved by an expert with developer tools. This stops copying addresses, hot-linking and casual cloning.
- **Own names only:** the engine file is called `sfa-play-<hash>.js` (no "engine3d" or "three.js" in sight), every running game shows "Surya Fish Adda Games · <game>" over it, and the browser tab says "Surya Fish Adda · Games". The buttons are plain buttons, not links, so no game address ever shows at the bottom of the window.

## V6.0 - shown names
On screen every game shows an edited name (`SHOWN` in gameRules.js: Midnight Highway ... Kollegala Grand Prix, Kaveri Superbike), with a "Surya Fish Adda Games · <name>" badge over the running game. The original names in `DEFS` are kept as they are in the source. `VOICE_DEFS` lets the voice accept the shown name and the original name.

## V6.1 - real race sound (`raceAudio.js`)
Pulse-built engine: one cycle = 6 (F1 V6) or 4 (inline-4 bike) separate combustion pulses, looped faster with the revs. Then drive / distortion, body resonance, air filter, HD turbo whistle, intake and wind. Effects: gear-change crackle, tyre screech on lane changes, a layered crash (thud, metal, debris), a star chime. `makeCycle()` and `rpmOf()` are tested. It works in an OfflineAudioContext too (that is how the demo MP3s were made). The Games button now sits in the top-right corner beside "Hotel admin".


## V7.0 - Hell Fury (six driver-seat games) and real sound
- Rules `gameRules.js` (`hell` per game, `hellTick`): 3-5 lanes, lane-cutters, wrong-way traffic, two-lane walls, falling rocks, near miss (+15 / +30), NITRO every 3 near misses, game director fury. All tested.
- Look `hellScene.js`: Kenney CC0 GLB models (shared, cloned) + three.js UnrealBloom / RGBShift / Vignette; rain, embers, lamps, lava, tunnel rings, hairpin sway; the glow switches itself off on a slow PC.
- Sound `kitAudio.js`: howler.js + real CC0 recordings in `public/assets/sfa-play-kit/` (see CREDITS.txt). `raceAudio.js` (synth) was removed.
- Karaoke: words heard in the Games window light up gold one by one.
- The engine (`engine3d.js`) `start()` is now async (a hell game loads its models first, once per page). The watchdog waits up to 15 s for that.
