# Surya Fish Adda: Kollegala

> **New to the project? Read [START_HERE.md](START_HERE.md) first.**

Online and at-the-hotel ordering for **Surya Fish Adda**, Kollegala, Chamarajanagara District, Karnataka. Fish menu only, 6 AM to 10 PM, voice ordering in 8 languages.
Built by WebNine Technology, Kollegal.

## V8.2 (Dec 19 2026)
- **Welcome starts at once:** the spoken "Switching to X." (Sobhana) is no longer played before the welcome; it caused the 1-second Malayalam-sounding voice and the 3-5 s wait on every tap. Speech files unchanged.
- **Recording:** a browser TAB / WINDOW share (no microphone) is refused at once - narration voices are only in an "Entire screen" + "Share with system audio" share.
- **Phones:** one voice warning at a time instead of a stack of three. A phone with no voice data installed cannot speak: Settings > Text-to-speech > Speech Services by Google > install voice data (English India, Tamil, Malayalam ...).
- **Render:** start-up watchdog (STARTUP-WATCH in the log), cloud DB timeouts, lighter Java options in the Dockerfile.

## What is new in V8.1 (Dec 19 2026)
- **Games window = live online races only.** The built-in (JavaScript) games are no longer offered: 3 car + 3 bike real 3D races on CrazyGames (safe-listed https hosts only, own HD engine sound). Esc / Back / closing the race window returns to 8093. Edit `RACES` in `features/games/onlineRace.js` to change a race. There is no free public Xbox / official F1 web endpoint (Xbox Cloud Gaming needs a paid Microsoft subscription), so none is called.
- **Recording** (Record button -> the browser's own share window -> MP4 saved on this PC): a share with NO sound is refused at once with the exact switch to turn on. Voices are only recorded with "Entire screen" + "Share with system audio" ON (same as every screen recorder website: the browser owns that window).

## What is new in V8.0 (Dec 19 2026) - SOUND FIRST
- **Speaker is the primary hardware, the microphone is optional.** New `features/audio-ready/` counts the PC's audio outputs and inputs (read-only). No speaker -> a red note "No speaker found on this PC - sound is off. Everything is shown as text and captions." No microphone -> a calm note "No default Microphone in current PC" (flashes 8 s, then stays small and blue; tapping the greyed mic orb flashes it again). Speakers + no microphone (the owner's PC) = only the calm note, the app narrates as usual.
- **No more voice-model panels:** "Voice for English: Microsoft Sobhana ..." is gone; the voice name and any voice fallback go to the run log only. Real problems ("No <language> voice on this PC") still show.
- **Windows sound check (the "driver / shell" answer):** `Check_Audio.bat` + `Check_Audio.ps1`, run by Build_all.bat and Run_All.bat, read Windows itself (Audio service, active speakers / microphones, sound-driver status, Edge version). Read-only; never stops a build or the app. A browser page cannot see drivers - Windows can; for customers' own phones/PCs the browser check above is what counts.
- **Accessibility parity test** (`features/access-parity`): every spoken command (language, order, games, quiet) has a tap/key twin; nothing needs the microphone; everything spoken is also written on screen. Deaf / hard-of-hearing visitors read; speech-impaired or stammering visitors tap - nobody is blocked or nagged.
- **Speech system untouched** (speech-guard SHA-256 tests pass; `lib/voice.js`, `vendor/speech.js` identical to V7.1).

## What is new in V7.3 (Dec 19 2026)

- **"Tap to start" is always there** on the first screen (it no longer vanishes after a language tap). A tap starts the welcome or plays it again, and also un-pauses the narration. The first tap on an empty part of the screen starts the welcome too. The speaker button still pauses it.
- **The welcome text never waits for a voice.** If a voice does not start (online voice "synthesis-failed"), the "Switching to ..." line is given at most 2.2 s, then the welcome text appears and each line stays long enough to read. (Your recording of Dec 19 showed an empty welcome and a silent track for exactly this reason.)
- **No microphone on the PC:** a red flashing sticker "No default Microphone in current PC" appears in the bottom-left corner on every screen, the mic orb is greyed and crossed, and listening is not started. Plug a microphone in and it goes away by itself.
- **Recording:** when a recording ends with a completely silent sound track, a warning panel says so and why (the app was silent / "Share system audio" off). Recording code otherwise unchanged.
- **Removed:** the Back button (Home stays), the line "Razorpay TEST mode: ... success@razorpay ...", and the "I paid Rs 1" button.
- **Rs 1 test payment:** the box now says "Rs 1 Test payment (If done) will be deducted in your final bill" (also in Kannada). Opening the test registers it for the hotel; the QR stays Rs 1.00; when the hotel confirms "Rs 1 received" in Hotel admin, Rs 1 is taken off the final bill (existing V4.0 bill logic).
- **Signature:** small blue flame under "claude.ai enhanced" (text stays gold); the rising gold bubbles are gone.
- **SPEECH SYSTEM UNTOUCHED (owner rule):** `lib/voice.js`, `vendor/speech.js` and the other voice files are byte-for-byte V7.1. `features/speech-guard` fails the build if any of them changes (SHA-256 baseline + Sobhana / Indian-English / fallback checks). Changing speech on purpose = update `speech-baseline.json` in the same release.

## What is new in V7.2 (Dec 19 2026)

- **Build_all.bat / Run_All.bat fix the database address themselves:** if `AIVEN_JDBC_URL` holds only the host name, the batch file asks for the Aiven PORT once (not a secret), saves it as the Windows variable `AIVEN_PORT` and checks again. Nothing else is stored. User and password stay in `AIVEN_USER` / `AIVEN_PASSWORD`.
- **Grand Prix LIVE:** F1 (Super Star Car) and superbike (Super Bike The Champion) open as real online 3D races in a full-screen window - see the V7.1 notes below; Esc / Back / closing that window returns to the app.
- **Voice:** Sobhana reads both English and Malayalam (default accent 'sobhana').

## What is new in V7.1 (Dec 18 2026, night)

- **Grand Prix LIVE (Dec 19):** the two flagship buttons open a real online 3D F1 / superbike race in its own full-screen window (needs internet; allow pop-ups for 8093 once). Esc, Backspace, the Back button or closing that window returns to Surya Fish Adda. Only https and only the portals listed in `frontend/src/features/games/onlineRace.js` (`SAFE_HOSTS`) can be opened; to change a race, edit `RACES` there (same safe hosts).

- **DB-status fix (Dec 19):** Build_all.bat / Run_All.bat read AIVEN_JDBC_URL the forgiving way - full `jdbc:mysql://HOST:PORT/db?...`, `mysql://...`, `HOST:PORT`, or only the host name plus a second variable `AIVEN_PORT` (optional `AIVEN_DB`). A value that cannot be read shows a plain 'What to do' (never a Java stack trace); the app then starts on its offline database instead of failing.
- **Voice listens while she talks.** The listener never pauses during the welcome. Say a language ("Tamil"), "Order", "Games" or "Stop" and the welcome is cut at once; a tap on a button switches at once too. What the app itself is saying is never taken as a command (echo guard: a heard line whose words are all in the spoken text is dropped; long lines are ignored). Another language may follow after 1.2 s; the same language heard twice is one request. Best with headphones; on a loudspeaker the echo guard is a safety net, not a miracle.
- **Every switch is narrated.** Sobhana says "Switching to Tamil." in English first, then the welcome starts in the new language (voice or tap).
- **No false "Voice needs the internet".** That text now shows only when the browser itself is offline. A short hiccup of Edge's speech service shows "Reconnecting voice..." and retries after 1.5 s, 3 s, 4.5 s ... (at most 10 s).
- **Engine sound, fixed.** The V7.0 pitch dropped at every one of 6 gears (the "stammer and cough") and the car loop was short. Now: one continuous climb, glided every 40 ms, a 6 % dip for a shift; THREE layers of the real recordings - body, a deeper half-speed layer (depth) and a higher layer (the "scream") that grows above a third of top speed. Loops re-cut with a 0.3 s equal-power cross-fade (no click).
- **Two flagship games:** **Pole Position 3D** (car, driver seat) and **Apex Hunter 3D** (bike, driver seat) in a new "Grand Prix 3D" menu section: daylight circuit, rivals, sweepers, km/h + gear read-out, the layered engine sound, the fury director. The games menu scrolls inside its window (768 px laptops).
- **Field fixes after the owner's PC test (same V7.1):**
  - **Screen recording:** "Recording could not start" no longer appears after a recording ends (Edge's own "Stop sharing" bar made the "Save where?" window refuse; now the video is saved to Downloads instead). The hint "Choose Entire screen and tick Share system audio" is silent and disappears the moment you have chosen, so it is no longer in the video or heard by the microphone. While recording, info / warning notices are held (run log only), and the voice host rests (no guide, no listening). Errors still show.
  - **Tulu:** Edge writes "Tullu" when you say Tulu - it now means Tulu (and the screen always spells Tulu). Words one letter off ("Tamill") and "Inglis / Ingles" for English are understood too.
  - **The mic ignores the app's own spoken messages** (it had shown "8093 hears: choose entire screen and tick").
  - **Default language:** the chosen language is remembered for the browser tab only; every fresh start (Run_All) opens in Kannada. Before, a Malayalam pick stayed forever.
  - **Sobhana:** Edge sometimes refuses to let Sobhana (a Malayalam voice) read English and switches to Neerja by itself; the warning panel for that is gone (run log only).
  - **Layout:** the 110 px empty strip above the footer is gone and the main screen is one inch narrower (1084 px, was 1180 px) - less vertical scrolling.

- Not changed: the real F1 / superbike HD recordings are still needed from the owner (see REQUESTS_CHECKLIST.md, open question 0). Only road-car and Kenney bike recordings are in the kit, so the top-end "F1 scream" is a layered approximation, not a real F1 engine.

## What is new in V7.0 (Dec 18 2026, evening)

1. **Six Hell Fury games** ("hell" = the hottest, wildest racing; nothing religious), all from the driver's seat. They sit in their own 🔥 section of the Games window.
   - Cars: **Redline Highway** (night, wrong-way traffic racing at you), **Monsoon Ghat Fury** (rain, hairpin sway, slippery steering), **Blazing Canyon** (lava strips, embers, falling rocks).
   - Bikes: **Truck Gap Terror** (5 lanes of trucks, two-lane walls with thin gaps), **Thunder Tunnel** (strobing tunnel lights, top speed 105), **Firestorm Rush** (desert fire, embers, sway, mixed traffic).
   - What happens: lane-cutters jump into your lane in front of you. A car flashing past right beside you is a near miss (+15, "CLOSE ONE!"); a wrong-way one is "GOD SAVE ME!" (+30). Every 3 near misses = **NITRO** (35 % faster, the view stretches, double score). A hit means brakes, then the crash, shake and colour split.
   - Original names stay in the source (gameRules.js `DEFS`); the screen shows the names above (`SHOWN`).
2. **Built from ready-made parts, not from scratch** (owner's rule):
   - 3D traffic, motorcycle and forest: **Kenney "Starter Kit Racing" models (CC0)**, loaded with three.js's own GLTFLoader.
   - Glow, colour split and vignette: **three.js's own effect passes** (UnrealBloomPass, RGBShiftShader, VignetteShader). The glow switches itself off after about 2 s of slow frames on a weak PC.
   - Sound player: **howler.js** (MIT), the standard web-game audio player.
3. **Real recordings only for the race sound** (`kitAudio.js`). The V6.0/V6.1 synthesised engine ("cat whine") is removed.
   - Car engine: a real recording (modman34, CC0), cut into a seamless loop.
   - Bike engine: Kenney's motorcycle loop (CC0).
   - Tyre squeal: a real 1996 Chrysler (audible-edge, CC0). Skid and impact: Kenney (CC0).
   - Playback speed and pitch follow the revs through 6 gears, with a lift on each upshift, a squeal on lane changes, and skid then impact on a hit. Credits: `frontend/public/assets/sfa-play-kit/CREDITS.txt`.
   - The HD F1 and superbike recordings (freesound #150338, #41855, #235261 and Mixkit bikes) need the owner's download (freesound login). They replace the two engine loops when they arrive.
4. **Game director** (`v7/gamedirector`, Java, JUnit, no AI model). Your last scores per hell game (kept in your own browser) set the fury level: **Warm / Hot / Blazing / Inferno**. Beginners get fewer cutters and a lower top speed; good players get the full fury.
5. **Games only on the hotel's own network** (`fishadda.games.internet=false`, the default). The games open only on the hotel PC and its own Wi-Fi. Over the internet (e.g. Render) the Games button is hidden and the server refuses the game files (403). The game kit (models + sounds, `assets/sfa-play-kit/`) is behind the game lock too.
6. **Karaoke captions in the Games window:** what you say appears word by word, lighting up gold. Voice still opens games ("Games"), starts them by name ("Redline Highway", "Thunder Tunnel"…) and closes them ("Exit").
7. **Signature:** "claude.ai enhanced" (a link to claude.ai) in tiny gold 3D text at the bottom-right end of the WebNine footer. Gold smoke rises from it and it shivers like a highlighted word. It rests during the 6-10 PM rush and with reduce-motion.

## What was new in V6.1 (Dec 18 2026, afternoon)

1. **Voice host (fixes "voice pick is not working, no hint").** V6.0 listened only BEFORE the welcome started, so where the welcome had begun nothing was heard. Now the Home screen always listens (opening hours, PC Edge, online).
   - **Sobhana speaks the guide** when Home is quiet: "Just say your language… Say International… Say Games… Say Order…" (at most every 3 minutes).
   - **Mic orb + live pill:** "8093 is listening!", then "8093 hears: <your words>" while you speak, and "8093 is speaking" while the app talks. The orb grows and glows with your REAL voice level, and turns red if the mic is blocked.
   - **What was heard** pops up as an "8093 HEARD" confetti flash, and Sobhana answers.
   - **Beyond language names** (`features/voice-pick/brain.js`, no AI model, tested): "Hey Surya" (a time-of-day greeting); 60+ world languages it recognises but cannot speak yet ("I heard Swahili. Sorry, I cannot speak Swahili yet…"), plus 14 other writing systems (Amharic, Chinese…); dish prices ("How much is fish fry?" → "Fish Fry is 120 rupees"); the menu; opening hours; "Who made you?" → "built by WebNine Technology, Kollegala".
   - The app never reacts to its own voice: listening pauses while it speaks, and for 0.7 s after.
2. **Games by voice speak too:** opening Games, Sobhana says what to say. A game's name starts it ("Starting Kaveri Superbike"), and "Exit" brings you back ("Back to Surya Fish Adda").
3. **Games button moved to the top-right corner, beside "Hotel admin"** (same glow, shiver, spin and smoke). The header leaves room for it on 1366 px laptops.
4. **Real race sound** (`features/games/raceAudio.js`, replaces the V6.0 oscillator "whine"). The engine is built from separate combustion pulses (6 per cycle for the F1 V6 turbo, 4 for the inline-4 superbike), looped faster as the revs climb through 6 gears, then shaped by distortion, exhaust resonance, air filter, turbo whistle and wind. Gear changes crackle; lane changes screech the tyres. A hit is brakes, impact thud, crumpling metal and flying debris; the last life is a bigger crash. Stars chime. No audio files: nothing added to the zip.
5. **Sobhana is the default host voice for English, deeper and warmer** (pitch 0.86, rate 0.88). The customer can still pick South Indian or Philippine English on the order screen. If a device has no Sobhana voice, the next pleasant Indian-English female voice (Neerja) takes over with the same warm tuning. Kannada, Tulu and Konkani use the Kannada female voice (Sapna) tuned the same way, because Edge's Malayalam voice cannot read Kannada script.
6. **REQUESTS_CHECKLIST.md**: every request of the owner, its status and the open questions.

### Honest notes for V6.1
- Listening needs Edge on a PC or laptop, online. **Edge on phones and tablets cannot listen** (no speech-to-text): the orb stays grey there and taps work as before. See REQUESTS_CHECKLIST.md, open question 1.
- The voice pipeline was tested end to end with a simulated microphone (18 checks, all passed); the real microphone and real speech-to-text must be tried on the hotel PC.
- If Edge wants one tap before it may speak, the mic orb bounces: one tap anywhere and Sobhana speaks.

## What was new in V6.0 (Dec 18 2026)

1. **Location is never asked again in the app's own Edge window.** The Edge launcher gives the app's own Edge profile (never your normal Edge) the location permission for `http://localhost:8093`, the same way the microphone was already allowed. A V5 profile is updated once; its old settings are kept as `Preferences.v5.bak`. Phones and other browsers still ask once (no website can skip that).
2. **One live tab on this PC, in ANY browser** (`v6/tabs` + `features/one-tab/serverTabs.js`). Every page on this PC sends a tiny heartbeat every 3 s. The newest window wins. Older tabs in Chrome, in your normal Edge or in any other profile show "open in another window" and stop all their work. Phones, tablets and Render visitors are never tracked.
3. **Run_All / Stop see every open tab.** Before the app stops, the server tells every open 8093 tab on this PC to close and says how many there were. The old message "No Surya Fish Adda Edge window was open" (V5.2 only looked at the app's own Edge profile) is fixed.
4. **The version is shown by Run_All.bat** ("Surya Fish Adda V6.0", read from `fishadda.version`) in the title, at the start and in the "running" line.
5. **Back to top no longer covers Games.** It lives in the header tools and floats in the top band (top-left) while you scroll. It also has a soft blue edge.
6. **Games button = the hot option:** blue glow, a small shiver every few seconds, the game pad spins 360°, light-blue smoke rises. It rests during the 6-10 PM rush and when "reduce motion" is set. The footer text starts after it, so "Built by WebNine Technology" is never covered.
7. **Games window is see-through:** only a faint purple tint and a soft blur, so the aquarium always stays in view. The game buttons are semi-transparent gold.
8. **Games always return to Surya Fish Adda:** the ✕ Exit button, Esc, Backspace or Enter (Return) while playing, the browser's Back, or saying "Exit". A game that stops drawing for 5 seconds (hung) is closed automatically, with a notice in the top-right panel.
9. **Two new HD driver-seat games:** **F1 Grand Prix** (cockpit view: nose, halo, front wheels, red-and-white kerbs, grandstands) and **Superbike Ride** (the rider's view: tank, handlebars, the bike leans into lane changes). The engine sound is made live by the browser (no audio files, nothing added to the zip). **Sound: HD (high F1 pitch) / Normal / Off.** HD is the default where the device can play it (44.1 kHz stereo or better).
10. **"No, change it" keeps you on the address screen.** The countdown is paused (⏸) while you type: each typing signal gives 2 more minutes, up to 15 minutes after the order (`v6/addressedit`). The cursor waits at the END of the address text. "Yes, deliver here" books it with the corrected address. (V5.2 cancelled the booking and went back to the menu.)
11. **Sharp dish names and prices in the aquarium.** The cause of the "repeated blurring": the speed saver lowered the picture's sharpness on a busy PC and raised it again every few seconds, and the tags were stretched with the fish. The tags are now drawn on their own full-sharpness layer, at the screen's real pixel density. The speed saver no longer see-saws: a level it has fallen from twice is not climbed back to. At full quality the fish are also drawn at the screen's density (HD).
12. **New things that move up and down in the aquarium:** jellyfish that drift up and sink back, and seahorses that bob by the weeds (fewer on a slow PC).
13. **Voice pick (new microservice: `features/voice-pick` + `v6/voicepick`).** On the Home screen, just say a language: "Kannada", "Tamil", "ಕನ್ನಡ", "Tamizh", "Hindi", "Spanish" and so on (all 12 + 4). The welcome starts in it. The FIRST clear voice wins, and everything else is ignored for 8 s, so a second person behind cannot switch it. Two languages in one breath are ignored. Saying "Games" opens the Games window. In the Games window, say a game's name ("Jungle Runner", "Formula one", "Bike"...) to start it, or "Exit" to leave. Settings are in `application.properties` (`fishadda.voice-pick.*`): on/off, listening hours (default 06:00-22:00), rest during the 6-10 PM rush (default on), lock seconds, games by voice.
14. **Device sense (`features/device-sense`):** the app tells a phone, tablet, laptop (it has a battery) and desktop PC apart, and also a phone in "desktop site" mode. It marks the page (`html.dev-phone` ...) so sizes fit, and logs it once per device kind.
15. **Sound enhancement (PC):** Run_All checks the sound device (read-only) and prints its state. If the device has a problem, or you run `Run_All.bat sound`, it offers **Y/N** (8 s, default N): **Y** → Windows asks for administrator rights → press **Yes** → `scripts\Sound_Driver_Update.ps1` looks for a newer **sound** driver on **Windows Update only** (Microsoft-signed), installs it in its own window and writes the result to `Run Anomolies\Updates.log`. The app keeps running meanwhile.
16. **AIR Chennai** is always in the radio's AIR state box beside Karnataka. It is looked up in the free radio directory by "Chennai", like Bengaluru and Mysuru. The admin can still add stations in Admin > AIR & songs.
17. **Games only through port 8093 (game lock, `v6/gamelock`).** The games' engine is built under a neutral name (`sfa-play-*.js`). The server gives it out ONLY to a page of this app that first asked for a 30-minute ticket (HttpOnly, SameSite=Strict cookie, key kept only in server memory). A copied or pasted address, a link from another site or a download tool gets **403**. The browser is told not to keep a copy. The engine also refuses to run outside the app's page or inside another site's frame, and every page sends `frame-ancestors 'self'`. The games have no address of their own. Inside the Games window, selecting, copying, right-click and dragging are off, and the browser tab reads "Surya Fish Adda · Games".
18. **Shown names (owner, Dec 18 2026):** while the games are on screen, they show edited names: Midnight Highway, Comet Chase, Forest Sprint, Frost Glide, Dune Rush, Glow Street, Muddy Track, Lunar Drive, Deep Blue, Cloud Wings, Fire Jumps, Sweet Sprint, Ruins Run, **Kollegala Grand Prix** (F1), **Kaveri Superbike**. A badge over the running game reads "Surya Fish Adda Games · <name>". The original names stay unchanged in the source code and the services (`gameRules.js` DEFS; `SHOWN` holds the screen names). Voice accepts both.

### Honest notes for V6.0 (test these on the hotel PC)
- **Listening (voice pick)** uses Edge's own online speech service: PC Edge, online only. Edge on phones cannot listen, so phones keep "Tap to start". Offline: "Tap to start" as before.
- **Speaking without a tap after a voice pick:** Run_All adds the Edge policy `AutoplayAllowlist` for this app's address only (the supported way, no unsupported flag). Whether Edge's speech engine follows it must be checked on the PC. If it doesn't, the welcome text still types out and a tap plays it.
- **Phones:** no website can get administrator rights or change drivers on a phone. Phone sound is updated only by the phone itself (Settings > System / Software update). The Games window says so on phones.
- **AIR Chennai**: this test machine cannot reach the radio directory, so the live Chennai streams are untested here. If none plays, paste a stream address in Admin > AIR & songs > Tamil Nadu.
- Edge's handling of a tab it won't let a script close: that tab shows a quiet "stopped / open in another window" card instead.
- **Game lock limit:** anything a browser has shown can be saved by an expert with developer tools. The lock stops copied addresses, hot-linking and casual cloning, not a determined reverse-engineer.

## What was new in V5.2

1. **Order screen header strip:** the language dropdown, the English accent and the name-typing buttons (En / your language / keyboard) now sit in the top header panel, so the menu and order panels start higher and the page scrolls less.
2. **"Yes, deliver here" / "No, change it"** are at the top of the address panel.
3. **"Hotel admin"** is pinned small at the top right corner in every language (long Malayalam / Tamil words no longer push it to the left).
4. **Back** button beside Home (all windows except Home): goes to the window opened before.
5. **Games:** Esc or the Exit button closes the games straight to the screen underneath (no browser history is used). Ten more worlds were added (13 in all) on the same three light mechanics.
6. Not changed: the voice for Malayalam is chosen as ml-IN (Microsoft Sobhana); please test tomorrow and tell me which text was spoken in Telugu.

## What is new in V5.1

1. **Learn / YouTube costs the app nothing:** for the languages other than Spanish and French the Learn button is only a link; YouTube opens in its own browser tab and loads nothing through port 8093. Spanish / French embed a player only after a lesson is picked.
2. **Customers never set keys:** `Run_All.bat` makes `BANK_SMS_KEY` and `APPROVE_SECRET` by itself (kept in your secrets.properties) and sets the owners' link address (cloud address when hosted, otherwise this PC's Wi-Fi address). The app writes `%USERPROFILE%\SuryaFishAdda\bank_sms_setup.txt` with the 3 lines the owner's SMS-forwarder app needs.
3. **Messaging order** (`FISHADDA_DISPATCH_ORDER`): hotel Android phone, WhatsApp, MSG91, Fast2SMS, your shell script, e-mail, **Twilio last**. Twilio is skipped after `TWILIO_UNTIL` (set to today + 45 days by `Setup_Twilio.bat` / `Run_All.bat`). WhatsApp supports an approved template (`WHATSAPP_TEMPLATE`) for business-started messages. New `shell` channel: `scripts/notify.sh` / `notify.cmd`.
4. **Welcome SMS** (`v5/welcome`): one text to +918217740188 on the first start (`FISHADDA_WELCOME_TO` to change, `FISHADDA_WELCOME_AGAIN=true` to resend).
5. `Build_all.bat` checks for the Twilio login and runs `Setup_Twilio.bat` once if it is missing (the login is never inside the zip).
7. **AIR Bangalore (HLS) fix:** new Edge / Chrome say they can play HLS natively but then fail with NotSupportedError, so hls.js was never used. The library is now used on every browser with Media Source support. If it still fails, the log line now says why (`HLS networkError manifestLoadError` etc.).
6. `NEW_CHAT_INTRO.txt`: project introduction in points for a new Claude chat.

## What is new in V5.0

1. **Twilio** - run `Setup_Twilio.bat` once: it asks for the SID, token (typed hidden) and your Twilio number and saves them in `%USERPROFILE%\SuryaFishAdda\secrets.properties`, never in this folder. A TRIAL account only sends to numbers verified in the Twilio console; for customers upgrade it or use MSG91 / Fast2SMS (DLT). **Hot games**: see 7.
2. **Radio**: "AIR" is one button with a joined state button beside it (AIR Karnataka, AIR Chennai, AIR Delhi, AIR Mumbai, AIR Andhra, AIR Kerala ...).
3. The station button shows the full city channel name.
4. **AIR Bangalore / Chennai**: a station you pick stays selected; if it cannot play, the top-right panel and `Errors.log` say why (with the station address) instead of silently jumping to another one. Chennai, Kochi, Visakhapatnam and others added to the metro list.
5. **Learn**: Spanish and French keep their lessons; Russian, Mandarin, Japanese and Korean are commented out. Learn follows the chosen language and opens a free YouTube lesson search for it.
6. **Map button**: opens a small map inside the app (no openstreetmap.org page, no "429") plus a Google Maps link.
7. **Games** (`features/games`): Night Racer, Star Flyer, Jungle Runner, lazy-loaded, off 6-10 PM, with a breathing 🎮 button.
8. **Header words** (date, radio ON/OFF, location chip, Hotel admin) follow the chosen language (`features/header-words`).
9. **Rs 1 instant check** (`v5/instantpay`): the owner's phone forwards the bank's "Rs 1 credited" SMS to `POST /api/v5/bank-sms` (header `X-Bank-Key` = `BANK_SMS_KEY` in secrets.properties); a match by UPI reference, or the only one waiting, confirms the customer at once. Otherwise both owners get an SMS with a one-tap Approve link (needs `FISHADDA_PUBLIC_URL`; signed with `APPROVE_SECRET`, random if not set). Two customers paying at the same moment are never guessed - the owners' link decides.

## What is new in V1.1
* `StopApplication.bat` stops the app.
* The delivery address is written out in words under the map. Google is asked first; if Google refuses (the log says why, for example the Geocoding API is not switched on), OpenStreetMap is asked instead.
* Gold up / down arrows beside the menu scroll the page (tap = one step, hold = keep scrolling).
* The main order screen holds only the menu and the bill. Voice ordering and the language buttons live in a floating, draggable window opened by the round gold button.
* Every message, warning and error is also spoken. Sobhana is the house voice for English and Malayalam; the other languages use their own female natural voice (switch `SOBHANA_FOR_ALL_LANGUAGES` in `frontend/src/lib/voice.js` to try Sobhana for all).
* The bill shows each line's quantity, price and amount, with a delete button per line.
* "Speak your order" turns tangerine while listening; Esc (or a second tap) stops listening.
* Purple screen with HD gold 3D buttons, frames and headings; version shown beside the name.
* A language switch takes effect at once: the old voice and listening stop, old-language notices are cleared.
* Most human voices: Edge "Online (Natural)" neural voices first, gently raised pitch, spoken sentence by sentence.
* Razorpay online payment ("Pay online now") beside the UPI-to-mobile option, verified on the server and marked paid automatically.
* New welcome lines (see `frontend/src/lib/i18n.js`, `WELCOME_LINES`).

## The two scripts you use

| Script | What it does |
|---|---|
| `Build_all.bat` | Checks Java 21 (installs it with winget if missing), then runs `BuildAllJUNIT.bat`: compiles, runs **all** JUnit tests, makes `target\SuryaFishAdda.jar`. The first build downloads libraries once and needs internet. |
| `StopApplication.bat` | Stops the running app (port 8093). `Run_All.bat stop` does the same. |
| `Run_All.bat` | Runs `RunAllJUNIT.bat` (quick checks, offline), starts the app on **port 8093**, opens **Microsoft Edge**. Press a key in its window to stop it. `Run_All.bat stop` also stops it. It builds by itself on the first run. |

Node.js is **not** needed. The React pages are already built into `src\main\resources\static`. You only need Node after changing React code: `cd frontend`, then `npm install`, then `npm run build`.

## Secrets: never in this folder

Passwords and keys stay on the hotel PC only, in

```
%USERPROFILE%\SuryaFishAdda\secrets.properties
```

| Name | Used for |
|---|---|
| `AIVEN_JDBC_URL`, `AIVEN_USER`, `AIVEN_PASSWORD` | Aiven MySQL cloud database. Its own database `suryafishadda`, which is created automatically and never mixed with SuryaHomeStay's tables. |
| `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_FROM` | SMS to customers (token confirmed, on the way). A **trial** account only reaches the Verified Caller IDs. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Online payment by Razorpay (UPI, card, net banking). The server makes the order and checks Razorpay's signature, so a paid booking is marked paid automatically. `rzp_test_…` keys = TEST mode, no real money moves. The secret never leaves the server. |
| `GOOGLE_MAPS_API_KEY` | Turns the customer's GPS point into a written address in their language (Google **Geocoding API**). It is used on the server only, so customers' phones never see the key. |
| `UPI_ID_SURYA`, `UPI_ID_PRADEEP` | Each partner's exact UPI ID, copied from their own UPI app. It enables the "Open UPI app" button and the QR code. |
| `FISHADDA_ALERT_MOBILE` | Hotel alert SMS (new online order, "I have paid by UPI"). Default for testing: **+91 82177 40188**. |
| `FISHADDA_UPI_TEST`, `UPI_ID_TEST` | **UPI test mode is ON in V1.0**: customers are shown only the test number **+91 82177 40188** (the developer's own), so a real payment can be tried end to end. Put `FISHADDA_UPI_TEST=false` to switch to Surya / Pradeep. |

A Windows environment variable with the same name wins over the file. **Without the file the app still runs fully offline** on a local database (`data\`), with SMS going to the log only and customers typing their address.

## How it works

* **Customers (no login)** open `http://<hotel PC IP>:8093/` on their phone.
  * **Tap to start** plays the welcome, spoken by **Sobhana** (Edge's Malayalam female voice). Browsers allow sound only after the first tap.
  * Customers choose a language (Kannada, Tamil, Telugu, Malayalam, Urdu, Arabic, Persian or English), then tap dishes or **speak** the order ("ಎರಡು ಮೀನು ಫ್ರೈ", "two fish fry and one prawn curry").
  * **At the hotel** (GPS within 150 m): the token is given at once.
  * **Away from the hotel:** the GPS point is shown on the map with the written address. "Is this your delivery address?" flashes in the top-right panel and is spoken again and again. If there is no answer within 90 s, the order is **auto-cancelled** and a fresh booking is offered. Only a confirmed order gets a token, so the tokens of the day stay 1, 2, 3 … with no gaps.
  * **Payment:** cash, or UPI to **Surya 98456 74576** or **Pradeep 99861 00110** (same joint account). The customer taps "I have paid" (UPI reference optional), and the admin checks the bank app and marks it paid.
* **Hotel admin (the only login)** opens `#/admin`. The first login is user name `admin`, password `admin123` (made once, on the very first run, when no login exists; `application.properties` key `fishadda.seed.admin-password` or the FISHADDA_ADMIN_PASSWORD variable); change it on the **Admin logins** tab.
  * **Counter:** offline orders, tokens, served, paid.
  * **Kitchen:** new → cooking → ready, with voice announcements.
  * **Delivery:** address, map, call, picked up, delivered.
  * **Admin:** today's bookings, menu, prices and costs, names in all 8 languages, expenses, profit / loss.

### Tokens (condition 3)
* The primary key is **token number + booking time** (`DD-Mon-YYYY HH:MM:SS:MS`, for example `07-Dec-2026 13:10:05:123`).
* There is an extra database rule, **UNIQUE (business date, token)**, and a row-locked daily counter. These make a duplicate token impossible, even with two orders in the same millisecond. Tokens restart at 1 every day.
* The customer's mobile number is an optional reference for orders at the hotel. Delivery orders need it.

### End-of-day profit / loss (R)
* The report runs automatically at 10:15 PM, and also from Admin → Profit / loss → **Make report**.
* The app writes the day's CSV files into `reports\YYYY-MM-DD\`. **R** (`Rscript`, base R only, no packages) then makes `eod_report.html` and `eod_chart.png`.
* If R is not installed, the app makes the same HTML report itself.
* R download: https://cran.r-project.org/bin/windows/base/

### Spring AI (optional, off by default)
* The built-in voice-order reader is instant and offline, and it always goes first.
* To let an AI understand unusual sentences it misses, install [Ollama](https://ollama.com), run `ollama pull qwen2.5:1.5b`, and add `FISHADDA_AI=ollama` to the secrets file.
* With AI off, nothing extra is loaded.

## Inside (one jar, one port)

```
React pages (frontend/, built into static/)  ──HTTP──►  Spring Boot 3.4 (Java 21), port 8093
                                                          ├─ order service     (tokens, pending online orders)
                                                          ├─ payment service   (UPI claims, paid)
                                                          ├─ report service    (EOD, R runner)
                                                          ├─ voice service     (8-language reader + Spring AI helper)
                                                          └─ Camel routes      (booking events → screens + SMS,
                                                                                auto-cancel sweep 5 s, EOD timer)
                                                          ▼
                                     Aiven MySQL (cloud)  or  H2 file database (offline)
```

There is no Kong, message broker or second server. The services talk through Camel routes, so any of them can later become its own microservice without rewriting.

## Settings (`src/main/resources/application.properties`)

| Setting | Default | Notes |
|---|---|---|
| `fishadda.hotel-lat` / `fishadda.hotel-lng` | 12.1543 / 77.1100 | **Set these to the hotel's exact point.** In Google Maps, long-press the spot at the hotel and copy the numbers. |
| `fishadda.at-hotel-radius-metres` | 150 | |
| `fishadda.max-delivery-km` | 10 | |
| `fishadda.address-confirm-seconds` | 90 | |
| `fishadda.delivery-charge` | 30 | |
| `fishadda.opens` / `fishadda.closes` | 06:00 / 22:00 | |

## Phones on the hotel Wi-Fi
Customers on the same Wi-Fi use `http://<PC IP>:8093/`. Allow port 8093 in Windows Firewall once.
Phones only allow GPS on `https://` or `localhost`. To use the location feature from customers' own phones, put the app behind HTTPS, for example with a hosting service or a reverse proxy with a certificate. Without HTTPS, customers type their address and everything else works.


## What is new in V1.2
- Welcome speech in the chosen language (10 languages); Sobhana for English and Malayalam, soft female voices for the rest; admin can edit the words (Welcome speech tab).
- International dropdown: Spanish and French.
- Screen and voice recorder to MP4 (Save as), Share menu (WhatsApp, Telegram, Instagram) with auto-close, admin Share and social tab.
- Smart guardian: kitchen, delivery, payment, database and loss-making dish watch; Needs attention card for admin; novice helpers (phone fix, repeat-order and big-quantity checks, Did you mean).
- Async, virtual-thread engine with gateway interfaces and Java Streams; Build_all.bat reports Aiven DB UP/DOWN.
- Make_Client_Release.bat (run Build_all.bat release), docs\sql scripts and DeveloperInstructions.pdf.

## What is new in V1.3
- One Language dropdown in the header on every screen (all 10 languages, native name plus English name); hover on any language button shows its English name.
- Voice fix: a voice may speak a language only when its own language matches. English is read by Neerja (South Indian) or Rosa (Philippines, female) - chosen in the header, remembered - never by the Malayalam voice. Arabic and Persian use their own voice, or the Urdu (India) voice when the PC has none, so they are never silent. A panel notice names the voice used.
- New languages: Hindi (Swara), Tulu and Konkani (written in Kannada letters, read by the Kannada voice) - screens, menu names, welcome words and share messages. Tulu and Konkani screens use the Kannada texts; their welcome and share words are their own (please have a native speaker read them once; the admin can edit them in the Welcome speech tab).
- Voice vault: Run_All.bat checks (read-only, in the background) the shared C:\Users\<you>\MS_Edge_VoiceModelsBackup_*.ZIP made by the PDF_To_Voice_JSON_Translation project, and logs the offline Windows voices; the app uses an installed voice at once and never waits for a download. Log: %LOCALAPPDATA%\SuryaFishAdda\voice-vault.log.

## V2.3 & V2.2 additions (Dec 10 2026)
* **3D aquarium** (`features/aquarium/shape3d.js`): every fish is a small 3D model (sliced body, rotates by a yaw angle while it turns, so you see the snout, the far eye going behind the head, then the tail). Both gill covers breathe (red filaments show while the cover lifts); prawn is a chain of shiny spheres, crab has a glossy dome with snapping claws; soft shadows on the sand, depth layers. The perf governor now also lowers the slice count (16 / 11 / 8 / 6).
* **Salmon and Bangda** swim in the tank as show fish: name tag only, **no price**, not tappable, not dishes (Java: `CreatureFactory.showpieces(lang)`, sent as `showpieces` in `/api/v2/aquarium`).
* **Underwater sound: removed** (owner decision, Dec 10 2026). The fish make no sound; the gills breathe visually.
* **Mute / unmute narration** (V2.3): the ONE round speaker button above the language list on the first screen (`features/narration-mute` + Home.jsx). It stops / starts every spoken narration (welcome, menu, notices, kitchen call); remembered in the browser; text stays on screen. The header button of V2.2 was removed (it duplicated this one). One check in `speak()` of `lib/voice.js`.
* **International languages drop-down**: switched OFF (commented in Home.jsx) in V2.3 - the Espanol / Francais links under Hotel admin do the same.
* **Faster start (V2.3)**: see the header of `Run_All.bat`. Quick JUnit skipped when this jar already passed; DB check overlaps with closing the old Edge window / microphone / voice vault; app no longer below-normal priority; class-data archive `target\fishadda.jsa`; schema stamp after the first good start (cloud only); polling every 1 s on `/`; `v23/warmup` asks the app's own public pages once, asynchronously (java.net.http + CompletableFuture), when it is ready.
* **Real look (V2.3)**: `features/aquarium/shape3d.js` - natural counter-shaded colours, fine scale texture (one cached pattern), faint edges, 10-ray translucent fins, realistic eyes, sliding sheen, translucent shrimp, pitted crab shell; `draw.js` - marine snow, water veil, glassy bubbles, hazier far fish. Still canvas-2D pseudo-3D (sliced bodies rotating in depth), not WebGL - on purpose, for old school PCs.
* **Check voices** (V2.2, header link, `features/voice-doctor`): shows which voice each language will use on this PC, plays a sample, explains what is missing (Windows Speech settings, new Edge). Original accents only - a voice of another country is never used. Glows when a voice is missing.
* **Tests**: every new V2.2 feature has tests for errors, exceptions, abnormal input and show-stopping cases, each with its reason in a comment (`RunLogAbnormalTest`, `CreatureFactoryAbnormalTest`, `narration-mute/state.test.mjs`, `voice-doctor/logic.test.mjs`). Run `BuildAllJUNIT.bat` (Java) and `npm run test:features` in `frontend` (browser side).
* **Back to top**: after the welcome narration finishes the first screen glides slowly back to the top; a floating "back to top" pill (words in every language, `lib/i18n22.js`) appears after scrolling (`features/to-top`).
* **Language dropdown moved** from the header to the top of the order screen (`features/order-lang`), with the International group (Spanish, French). The first screen keeps its own board (no Spanish / French there).
* **Spanish / French narration links** under "Hotel admin" (`features/intl-links`), shivering and breathing. Voices: only Spain (es-ES) and France (fr-FR) - `lib/voice.js voiceFits`.
* Version 2.2 (pom, package.json, application.properties, App.jsx).

### V2.2 - Run log and the "Run Anomolies" folder (Dec 10 2026)
* **Everything is logged** in `logs/suryafishadda.log`: every call of every service (`/api/**`, V1.x included - `ApiRequestLogger`), every HTML / JS / CSS file served (`static.html|js|css`), what the pages do (`WEB`, from `features/run-log`), Spring / Hibernate / Camel lines, R / Kong / AI actions.
* **`Run Anomolies/`** (folder next to `logs`, setting `fishadda.runlog.folder`): `Errors.log`, `Exceptions.log` (with stack trace) , `Updates.log` (start-up, version, DB UP/DOWN, every successful change `update.*`), plus `READ_ME.txt`. Replaces `Run Anomolies/Errors.log`.
* Java: `v22/runlog` (AnomalyFolder, AnomalyAppender, RunLogConfig, ApiRequestLogger, RunLogRules, ClientLogRules, ClientLogController). `ProcessLog.exception(source, action, throwable)` is the way to log an exception. `POST /api/v22/clientlog` takes the browser's lines (150 a minute).
* Front end: `features/run-log` (browser queue; any code can report with the window event `fishadda:log`). Admin "Process log" tab has a "Pages (HTML, JS, CSS)" source.
* Also: a missing page / file is now 404 + warning (was a 500), refused requests are warnings (`api.refused`), `db.check` is logged on every database check.
* **First-time developers: read `START_HERE.md`.**

## What is new in V2.1
- Language tap auto-starts the welcome (confetti + gold 3D language name floating out); small hovering "Tap to start"; see-through language board; buttons 1 mm smaller per side.
- 3D gold heading and address; welcome typed with a soft typewriter sound and auto-scrolled.
- One full-screen aquarium behind every customer screen (fish with breathing gills, slow turn-arounds, tap a fish to add the dish); the menu is smoked glass on it.
- Slow, easy up/down scrolling.
- Bulk orders (more than 10 plates): box with 11 pre-typed, spoken notice, pay FIRST (Rs 1 test once, then the real QR for +918217740188 and the bulk bill); SMS for success/failure; kitchen cannot start an unpaid bulk order.
- Microphone allowed without a question (Edge policy + launcher flag; see features/mic-ready).
- The repeating "Voice for ..." notice is fixed (notice-policy). Java Streams are used for every loop/condition setting in the new Java code.

## What is new in V2.0
Every V2.0 feature is its **own small microservice** (a Java package + a React feature folder, each with its own tests and README) - the V1.x code was not mixed up. Read `docs/ARCHITECTURE_V2.md` first.

* **Home icon** replaces the "V1.4" pill: one click from any screen to the first screen. The version shows when the mouse rests on the icon, and in the footer.
* **Welcome speech control**: double-click the language that is already selected, press the little speaker icon beside "Choose your language", or press Esc twice - the welcome stops. "Order now" stops it too.
* **Order screen narration**: the voice introduces the menu - every dish with its price - in the language chosen right now, then how to order. Esc twice stops it. (Service: `v2/narration`.)
* **One floating "Speak your order" button** (the language buttons are gone from it - the top drop-down chooses the language). Drag it anywhere; it remembers its place. (`features/speak-button`.)
* **"Your name" in your own language**: small `En` and `ಕನ್`-style buttons; type phonetically on the English keys (suresh -> ಸುರೆಶ್) or use the on-screen letter keyboard. Esc twice returns to English. (Service: `v2/keyboard` + `features/name-input`.)
* **Live aquarium** behind the first screen and above the menu: every dish on today's menu swims in it with its name and price; tap a creature on the order screen to add that dish. It slows itself down on slow PCs and sleeps when the tab is hidden. (Service: `v2/aquarium`.)
* **Confetti** when a message / warning / error panel goes away.
* **Thin 3D text** everywhere (1-2 px of depth, so small text stays sharp) and a royal-purple, gold-framed "Choose your language" board. All of it lives in one file, `features/theme-3d/theme3d.css` - delete the import in `main.jsx` to get the flat look back.
* **Edge only**: `Run_All.bat` closes the app's old Edge window and opens ONE fresh one. The links printed in the command window carry `?open=edge`, so Ctrl+click (which opens the default browser, often Chrome) hands over to Edge. The plain address `http://localhost:8093/` still works in Chrome when pasted. (`services/edge-launcher` + `v2/launcher`.)
* **Process log**: what R, Kong, Camel, Spring AI and the Java services did is written into the existing log (`logs\suryafishadda.log`, search for `PROCESS [`), failures, exceptions and updates ALSO into the `Run Anomolies` folder (warnings are ignored there) (V2.2), and shown in the Admin tab "Process log". (`v2/processlog`.)

### Files to read
| File | For |
|---|---|
| `HELPME.md` | something is wrong - quick answers |
| `docs/ARCHITECTURE_V2.md` | the map of the services and how to add a new one |
| `docs/DeveloperInstructions_V2.md` | build, test, debug, release |
| `docs/AI_REFERENCE.md` | written for the next AI assistant that works on this project |

## What is new in V1.4 (includes the V1.3.1 fixes)
- English was silent: the voice engine is now the school project's EdgeSpeech (frontend/src/vendor/speech.js, the same file as V5_4_4): start watchdog, one engine kick, then the next voice of the language takes over, pauses after cancel, restart after an outside cancel. "Neerja Indic" (a multi-language variant) is tried after the ordinary Indian English voices. If a voice does not start, a panel names the voice that took over.
- Indian accents only (Spanish and French excepted; English also the Philippine female voice by your rule): Arabic is read by the Urdu (India) voice, Persian by a Persian (India) voice else Urdu (India). Gulf / Iranian / Pakistani voices are never used.
- Sanskrit added (Devanagari, Hindi voice Swara, Hindi screen texts and dish names, own welcome and share words - please have a Sanskrit reader check them).
- Messages (top-right panels) move to the LEFT on the first screen when the "Choose your language" panel is on the right, and to the right when it is on the left (Urdu, Arabic, Persian).

## V2.4 additions (Dec 10 2026)
* **Colourful, real-looking aquarium** (`features/aquarium/species.js`, `reef.js`): every dish swims as a REAL, naturally coloured sea fish (red snapper, golden trevally, parrotfish, mahi-mahi, coral grouper, karimeen / pearl spot, rohu, kingfish, yellowfin tuna, Indian mackerel) - two dishes of the same shape never share a colour; the background fish are reef fish (yellow tang, clownfish, blue tang, neon damsel, royal gramma, red cardinal). Extra volume light (lengthwise roundness, shoulder highlight). Sea floor: colourful swaying weeds (green, red, purple, golden, coral) and sea fans, coral heads, starfish, scallops, cowries and pink-lipped conches. Still canvas-2D (old school PCs): the still floor is painted ONCE and stamped every frame; the perf governor also thins the weeds.
* **"Choose your language" = a colourful 3D sticker** (`features/lang-sticker`, CSS only): white die-cut edge, slight tilt, lifted shadow, gloss band, peeling corner, one candy colour per language, gold = chosen. No more screws / nailed board.
* **International drop-down beside the heading** (`features/intl-pick`): Español, Français, **Italiano (Italy voice)**, **Português (Brazil voice)**. The links under Hotel admin are gone, so the header is one line (48 px) and its gold line moved up.
* **Italian and Portuguese** end to end: words (`lib/i18n24.js`), voices (`lib/voice.js`: it-IT Elsa / Isabella, pt-BR Francisca / Thalita - original accents only), server (`v24/intlmore/MoreLanguages` + one marked hook line each in MenuCatalog, WelcomeService, NarrationTemplates, SocialService, CreatureFactory, MenuItem, VoiceOrderParser, KeyboardLayouts). Dish names are NOT new DB columns.
* **Closed-hours lock** (`features/closed-lock`): before 6 AM / after 10 PM "Order now" is disabled and "Please come back to order tomorrow morning" (or "at 6 AM this morning") flashes under it, in the chosen language; a tap speaks it.
* **Compass + clock** (`features/clock-compass`): DD-Mon-YYYY HH:MI:SS + day name in the chosen language; the compass follows a phone / tablet sensor, north-up on a PC.
* **Devotional radio** (`features/devotional-radio`, `features/sound-conductor`, Java `v24/radio`): radio ON / OFF icon beside the clock; YouTube's own visible player in a small floating card. Songs per language = admin's links (Admin > Radio) + ticked results of the daily search "Holy devotional songs in <language>" (needs `YOUTUBE_API_KEY`); nothing chosen = the found songs play. Never clashes with narration: dips to 10 % while the app speaks, back up 1.5 s after (2 s fade); pauses while the customer speaks an order; language change waits for the song to end; morning 6-9 AM switches itself on at the first tap unless switched off today; off on staff screens.
* **Complaint log** (Admin tab + header link "Complaint log"; Java `v24/complaint`): token + day (+ words) -> that order's own log lines, every problem within N minutes of it, the day's totals and a one-line verdict.
* **Fixes**: "Check voices" now closes on a second click (and on a click outside); admin login has "Back to the main screen" + Esc; the yellow Edge bar "unsupported command-line flag --use-fake-ui-for-media-stream" is gone (flag removed; microphone still allowed by the Edge policy + a first-start site permission in the app's own Edge profile); `StopApplication.bat` also closes the app's own Edge window (polite close, then force after 3 s; other Edge windows untouched).
* Version 2.4 (pom, package.json, application.properties, App.jsx).

### V2.4 radio microservice upgrade - LIVE radio (owner, Dec 10 2026: "use any free tool for a live radio of morning holy songs")
* **Live first**: devotional stations from **Radio Browser** (https://www.radio-browser.info), a free, open, community directory of internet radio - no key, no account, no new server or port. Java (`v24/radio`: `RadioRules.livePaths / pickStations`, `MiniJson`, `RadioService.findLive`) looks them up at most once a day per language (DNS server list `all.api.radio-browser.info`, fallback de1 / nl1 / at1 / fi1, User-Agent `SuryaFishAdda/2.4`) and keeps up to 4 per language in `app_setting` (`radio.live.<lang>`). Only online, MP3 / AAC, non-HLS, SSL-clean stations (old Edge plays them); https first, then the most voted.
* The browser plays the station **sound only** with its own `<audio>` element (`features/devotional-radio/engines.js createLiveEngine`): a station that does not start in 10 s or breaks is skipped; when all fail the radio switches off with a spoken notice. Each start is reported once a day to the directory's click counter (`POST /api/v24/radio/played/{id}`), as the directory asks.
* **YouTube second** (`createYouTubeEngine`): admin's links + ticked search results, YouTube's visible player. When both exist the card has a LIVE / YT switch (remembered).
* Same sound rules for both engines (dip to 10 % under narration, pause for the microphone). Language change: LIVE switches at once (a live station has no "end of song"); YouTube still finishes the song first.
* Admin > Radio: "Find live stations now", the live stations found (with a listen link), and the links box also takes a station's own stream address (https://...mp3 / aac).
* Kong: nothing to change - the radio's calls are ordinary `/api/...` calls; the sound goes from the station straight to the browser (never through the app, so no load on the hotel PC). If the site is ever served over https, http-only stations would be blocked by the browser: the picker already prefers https stations.
* Spring AI was not needed for this; it stays optional (keeps the project lean).

## V3.0 changes (Dec 11 2026)
* **Screen recording now carries the translator's voice** (`components/Recorder.jsx` + `features/rec-voice`). Root cause: Edge reads the narration with its own speech engine, and that sound is never part of a shared **tab's** audio - a tab only gives the page's own sounds (the typing clicks). Windows **"Entire screen" + "Share system audio"** hears everything the speakers play. Now: Edge's share window opens on "Entire screen" with system audio asked for; if a tab / window is still chosen (or the tick is forgotten), the **microphone is mixed in** (it hears the voice from the speakers, no echo cancelling) and the tab's own sound is lifted x1.6; a notice says what to choose next time; a muted voice is warned about before recording. MP4 H.264 / AAC 48 kHz and "Save where?" are unchanged.
* **Compass + time-stamp + radio switch in the top header, beside Home** (`features/header-clock`), on every customer screen. It **shivers** (a short shake every ~5 s, pauses under the mouse) and the compass needle quivers like a real one. Transform-only CSS.
* **"Choose your language" = a TRANSPARENT sticker spread on the aquarium glass** (`features/glass-decal`, CSS only, loaded last): clear tinted vinyl (fish visible behind), no lift-off shadows, no thick frame, no tilt; gloss band, fine raised edge, slightly see-through printed chips, a small see-through corner curl. No backdrop blur (old PCs).
* **Muted = red and glowing** (`features/mute-glow`): the speaker on the language sticker turns red and glows while the narration is muted, and a red glowing speaker pill stays in the header of every customer screen (one tap = voice on).
* **Radio = a slim one-line bar** (~40 px instead of ~130 px) (`features/radio-bar`, host `features/devotional-radio/DevotionalRadio.jsx`): docked in the top header while it plays (its own slim row under the brand line on screens narrower than 1760 px); **✥ Move** drags it ANYWHERE (unrestricted, remembered), a tap lifts it off the header, **⤒** docks it again; its own **mute** (red glow; the clock's radio button shows MUTE in red too); a **station list**; channel groups **Devotional** (the V2.4 list) / **All stations** of the language (up to 20) / **International** (2 each of 16 world languages, up to 32) from Java `v30/radiodial` (`GET /api/v30/radio/channels?lang=&group=all|world`, Radio Browser, async CompletableFuture, kept in memory for the day).
* **Kollegala said the local way** (`features/pronounce`, Java `v30/pronounce`): before an English / Spanish / French / Italian / Portuguese voice speaks, local names are swapped for a sound-alike (`Kollegala = Kollay-gaala`, Kannada ಕೊಳ್ಳೇಗಾಲ = Ko-llay-gaa-la); the screen keeps the real spelling. Admin > **Pronunciation** edits the rules per language (one `word = sounds like` per line, **Test** button). Stored in `app_setting` key `pronounce.<lang>` (no new table).
* **"Place order" and "Speak your order" never overlap** (`features/keep-clear`): the floating speak button keeps the customer's chosen place, but while it would cover Place order, the mobile / name boxes or a delete button it slides to the nearest free spot and back when clear.
* **Bug: Konkani / Tulu said "ಕನ್ನಡ ಆಯ್ಕೆಯಾಗಿದೆ" (Kannada selected)** (`features/lang-own`, `lib/i18n30.js`): borrowed-word languages (Tulu, Konkani -> Kannada; Sanskrit -> Hindi) now name THEMSELVES ("ಕೊಂಕಣಿ ಆಯ್ಕೆಯಾಗಿದೆ.", "ತುಳು ಆಯ್ಕೆಯಾಗಿದೆ.", "संस्कृतम् चुनी गई।"). `t()` looks in `OWN_30` first.
* **JUnit + Spring logger** (`src/test/java/.../v30/testlog/SpringLogTestWatcher`): EVERY JUnit test (old and new) writes `TEST PASS / FAIL / SKIP <Class.method> (n ms)` through SLF4J / Logback (logger `fishadda.junit`), switched on once in `src/test/resources/junit-platform.properties` (auto-detected extension) - no test class had to change. The new services and tests log with SLF4J too. New tests: `RadioDialRulesTest` (6), `PronounceRulesTest` (4); front end: `rec-voice` (8), `radio-bar` (4), `pronounce` (4), `keep-clear` (4), `lang-own` (4).
* Version 3.0 (pom, package.json, application.properties, App.jsx, radio User-Agent).

* **Where recordings are stored + the saved hint** (`components/Recorder.jsx`, `features/rec-saved-hint`). Recordings are **MP4** (H.264 + AAC), named `SuryaFishAdda_YYYY-MM-DD_HHMMSS.mp4`. Edge opens a **"Save as" window that starts in the Videos folder**; the recording is stored in the folder the person picks (a web page is never told the full path, so the app shows the file name and says "in the folder you chose"). Browsers without that window download it to the **Downloads** folder. After a **successful** save a bubble under "Record screen + voice" says so (20 s, tap to close); not shown on Cancel or failure. A very old Edge that cannot make MP4 saves WebM and the hint says so.

### V3.1 (Dec 11 2026)
* **Commented out (kept in the source to bring back):** the "Surya Fish Adda Kollegala" text beside the Home button (`App.jsx`, `.brand-link`) and the "Check voices" button (`App.jsx`, `VoiceDoctor`; the feature stays in `features/voice-doctor`).
* **Share** shows only a gold 3D icon (the word is its hover hint and screen-reader name). **Record screen + voice** is a 3D gold button; it turns red while recording (a warning). CSS: `features/gold-tools/gold-tools.css`, loaded last.
* **Crab redrawn** (`features/aquarium/shape3d.js crab3d`, `model.js`): seen from above and a little in front, domed shell with side teeth, grooves and a lit rim, eight tube legs with knees, two toothed claws, eyes on stalks. It scuttles sideways: each foot is planted while the body slides past, then lifts and steps ahead (`c.gait` advances only while the crab moves, with a small surge each step). At rest the claws wave and now and then go to its mouth, the eyes peep up and down.
* Version 3.1 (pom, package.json, application.properties, App.jsx, radio User-Agent). Zip name `SuryaFishAdda_V3.1.zip`.

* **Radio, V3.1:** (1) no repeated brand: several "SomaFM ..." become the one best-liked station (same first word + country; "Radio" / "FM" alone are not a brand) in Devotional (live), All stations and International; (2) **Voice of Germany - Deutsche Welle** pinned first in International; (3) new **AIR (All India Radio)** choice beside the others, with a **state box**: Karnataka (AIR Mysuru, Bengaluru ...) comes from the free directory plus the admin's own; other states show only what the admin saves in **Admin > AIR & songs** (`Name | stream address`, 12 per state); (4) new **YouTube songs** choice: free YouTube player, admin's links per language (+ a daily "<Language> songs" search when a free YOUTUBE_API_KEY is set). Code: `v30/radiodial` (AirSongsRules, AirSongsStore, AirSongsAdminController), `features/radio-air`.

* **V3.1 fix - "No songs are set for this language yet" on AIR / YouTube songs** (owner screenshot, Dec 11 2026). Causes and cures: (1) the AIR search asked the directory only for entries that carry the state "Karnataka", but many AIR entries have no state - it now ALSO asks for all India and tells the state by the city in the name (AIR Mysuru, Bengaluru, Dharwad ... = Karnataka; `AirSongsRules.CITIES`), any letter case; (2) when the directory is slow the first answer is empty while the lookup goes on in the background - the radio now waits 7 s and asks again (twice) before giving up; (3) the message is now the right one: AIR says no stations were found for the state (check internet / admin can add), YouTube songs says no links are set (admin: Admin > AIR & songs, or a free YOUTUBE_API_KEY). YouTube songs stay empty until the admin pastes links or a key is set - there is no key-free YouTube search. AIR streams that are HLS (.m3u8) cannot play in old Edge and are skipped; the admin can paste an MP3/AAC address instead.

* **V3.1 radio filter (owner, Dec 11 2026):** no station from, or in the language of, **China, Japan, Korea (North and South), Pakistan or Afghanistan** is offered in ANY list (Devotional live, All stations, International): Japanese / Chinese / Korean are gone from the International languages, and `RadioRules.BLOCKED_COUNTRIES` (CN JP KR KP PK AF) plus the station-language words (Chinese, Mandarin, Cantonese, Japanese, Korean, Pashto, Dari) drop any directory entry. Urdu / Persian lists are therefore shorter (Indian / Iranian stations only). **English versions:** International now also holds one English-language station per non-English country (Germany, France, Spain, Italy, Netherlands, Russia, Turkey, Qatar, Egypt, Brazil, Switzerland, Sweden, Poland, Czechia, Romania, Portugal, Austria, Finland, Greece, UAE, Indonesia, Vatican), titled "Germany (English) - name" (`RadioDialRules.ENGLISH_VERSIONS`). Tests: `blockedCountriesNeverAppear`, `englishVersionsOfOtherCountries`.

* **English versions, widened (owner, Dec 11 2026: "Russian, French, Spain, Europe, St Petersburg - English version"):** besides the countries above, International also offers an English station for **St Petersburg (Russia)** (directory state "Petersburg"), **Europe** as a whole (tag europe), Belgium, Denmark, Norway, Hungary, Bulgaria, Serbia, Croatia, Slovakia, Lithuania, Latvia, Estonia and Ukraine. One per place, titled "Place (English) - name". If the directory has no English station for a place, that place is simply not listed.

## V3.1 - international radio in English only, and the "Learn" button (Dec 11 2026)

- **International list = English stations only.** Deutsche Welle ("Voice of Germany") stays first; then English stations, including the English versions of other countries (France, Spain, Russia, St Petersburg, Europe ...). Stations in languages of non-English countries are no longer listed (code: `v30/radiodial/RadioDialRules.java`, `WORLD_LANGS` holds only English).
- **Learn button** (gold, top of the screen, beside Share). It is NOT a radio channel: it plays free YouTube lessons in YouTube's own visible player. Pick Spanish, French, Russian, Mandarin, Japanese or Korean, then a lesson. Nothing loads until the button is pressed.
- **Where the lessons come from:** the admin's pasted YouTube links (Admin > "AIR & songs" > "Learn a language"; saved as `radio.learn.<code>`), and once a day a YouTube search "Learn <Language> for beginners lesson" if a free `YOUTUBE_API_KEY` is set (saved as `radio.lfound.<code>`). French starts with two free playlists (French vocabulary, French phrasebook) until the admin saves his own; the other five languages start empty - add links or set the key. Embedding is chosen by each YouTube owner: if a link does not play, remove it.
- **Endpoints:** `GET /api/v30/radio/channels?lang=&group=learn&state=<es|fr|ru|zh|ja|ko>`; admin `GET /api/admin/v30/radio/learn`, `PUT /api/admin/v30/radio/learn/{code}` (body `{"text": "links, one per line"}`).
- **Logging:** `update.learn` (admin saves), `radio.learn` (daily search, quota/network problems as warnings), `radio.dial` line `learn.<code>: N YouTube lesson item(s)`.
- **Code:** Java `v30/radiodial/AirSongsStore.java` (`LEARN`, `learn(code)`, `saveLearn`), `AirSongsAdminController`; React `features/learn-lang/` (README in the folder's words.js/LearnLang.jsx), admin section in `features/radio-air/AirAdminTab.jsx`. JUnit: `AirSongsRulesTest.learningLanguages`, `RadioDialRulesTest.worldIsEnglishOnly`, `worldListIsEnglishAndBounded`.

## V3.2 - AIR and YouTube songs fixed (Dec 11 2026)

**What the owner saw:** choosing AIR showed "No AIR stations were found for Karnataka just now", and YouTube songs showed "No YouTube songs are set for this language yet"; the radio fell back to Devotional.

**Causes found and fixes**
- **AIR:** the directory often lists AIR streams with a blank or UNKNOWN codec, and the old filter threw those away (it only accepted a stated MP3 / AAC). AIR now uses a looser test (blank / UNKNOWN codec is accepted; HLS `.m3u8`, broken and SSL-error streams are still skipped). AIR also goes by other names, so the name test now accepts Rainbow, FM Rainbow, Kaamanbilu, FM Gold, Vividh Bharati, Prasar Bharati and Akashvani as well as AIR / All India Radio, and two more directory searches (Rainbow, Kaamanbilu) were added.
- **YouTube songs:** the list is empty until the admin pastes links or a free YOUTUBE_API_KEY is set. It no longer shows an empty list: with no links, the same language's live radio stations are listed as "Songs · <station>", so the choice always plays. Links or a key, when present, come first.
- **Why-it-is-short log line:** every AIR lookup writes `radio.air` to the log / Run Anomolies, e.g. `Karnataka: directory answered 9 of 9 questions, 312 entries, 4 AIR station(s) kept`. If it says "NO directory server answered", the cause is internet / firewall / DNS for radio-browser.info; if it says "none was a plain MP3/AAC AIR stream", the directory only has HLS streams for AIR.
- **Known limit:** many official AIR streams are HLS (`.m3u8`). Edge cannot play HLS without an extra library (hls.js), which was not added in this version to keep the project lean. When only HLS AIR streams exist, the admin can paste MP3 / AAC stream addresses in Admin > AIR & songs.
- JUnit: `AirSongsRulesTest.airWithBlankCodecAndRainbowNamesIsKept`. Code: `v24/radio/RadioRules.playableLoose`, `v30/radiodial/AirSongsRules`, `RadioDialService`.

## V4 (Dec 15 2026) - phone voice, Open-in-Edge, real owners as payees
* **Voice on phones:** Edge/Chrome on a phone list few or no voices. V3.2 then showed "No voice ... on this PC" and stayed silent. V4 recognises phone Edge (`EdgA/`, `EdgiOS/`), lets the phone's own speech engine speak the language (kn/ta/te/ml/hi/ur/ar + Spanish/French) when no voice is listed, unlocks phone audio on the first tap, and shows once per language how to install the phone's voice data (Android: Speech Services by Google > Install voice data). Messages say "phone" on a phone.
* **Open in Edge (phones):** `features/mobile-edge` + `v4/mobileedge`. Mobile build: `FISHADDA_MOBILE_GATE=strict`; PC/LP build: `off`.
* **Payments:** the developer's number is removed. Payees: Pradeep +91 99861 00110, Suryakanth +91 98456 74576 (UPI ID via `UPI_ID_PRADEEP`, `UPI_ID_SURYA`). Razorpay not registered yet - the "Pay online" button stays hidden until keys exist.

### V4.1 - one build for PC / laptop AND phone
Same zip everywhere. On the first load every visitor is checked (`GET /api/v4/edge-policy`, logged as e.g. "phone + Edge -> app opens"):
PC (Edge or not) and phone Edge open the app at once; a phone in Chrome / WhatsApp sees the Open-in-Edge button (`FISHADDA_MOBILE_GATE=strict`, default).
Languages incl. Tulu and Konkani (read by the Kannada voice) are in this build.
**Test the phone view on a PC:** Edge > F12 > Ctrl+Shift+M (device toolbar) > choose a phone > reload. To see the Open-in-Edge screen use the user agent of Chrome-on-Android; to see the app as phone Edge use a custom user agent ending in `EdgA/131.0.0.0`.
**Test on a real phone:** run the app on the PC (Run_All.bat), phone on the same Wi-Fi, open http://<PC-IP>:8093 (microphone needs https, so voice ORDERING is best tested on Render); or just use the Render link.

## V4.0 (Dec 16 2026)
- **One tab only**: `frontend/src/features/one-tab` (BroadcastChannel; newest tab wins, older tab shows a card and tries to close) + `services/edge-launcher` deletes Edge's session-restore files of the app's own profile before opening, so old tabs are not restored.
- **Pay now by UPI + Rs 1 test**: `v4/retest` (Java) + `features/retest` (React). Customer pays Rs 1 by QR, taps "I paid Rs 1"; hotel taps "Rs 1 received" (Counter / Admin); Bill - Rs 1 = Net, QR then carries the net amount.
- **Floating token card**: `features/token-float` (small chip top right under the header; hover/tap for token, date, status, net, bill link when Paid).
- **Bill PDF + SMS link**: `v4/bill` (hand-written PDF, no library). `GET /api/v4/bill/{customerKey}` only when Paid. SMS link needs `FISHADDA_PUBLIC_URL` (Render sets `RENDER_EXTERNAL_URL` itself). No e-mail in V4.0.
- **Login bubbles**: `features/login-bubbles` (bubbles pop into outward water drops; off for reduced-motion).
- **Mobile switch notice**: `features/mobile-switch` (once per visit, Edge on a phone).
- **Phone voice**: `features/phone-voice` - Edge on a phone speaks but cannot listen; shows the keyboard-microphone hint and "Open in Chrome" (Android). Chrome on Android listens normally (needs https).
- Twilio: never put keys in files. Set `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_FROM` as environment variables (Render) or in `%USERPROFILE%\SuryaFishAdda\secrets.properties`.

## V4.1 (Dec 16 2026) - guaranteed SMS / e-mail / WhatsApp dispatch
Design note: `docs/V4.1_Dispatch_Design.md`. Code: `v41/dispatch` (Java), `frontend/src/features/dispatch-admin` (Hotel admin "Messages" panel).
- Every message goes into the table `dispatch_outbox` first; a Camel timer (3 s) sends it, fails over from channel to channel, retries 5 s / 15 s / 1 min / 5 min / 15 min / 1 h, then parks it as FAILED for the admin to resend. Restart-safe.
- Channels (each only used when its key is set; set as environment variables, e.g. on Render, never in files):
  | Channel | Keys |
  |---|---|
  | Twilio (existing) | `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_FROM` |
  | MSG91 | `MSG91_KEY`, `MSG91_TEMPLATE` (DLT flow template), `MSG91_VAR` |
  | Fast2SMS | `FAST2SMS_KEY`, `FAST2SMS_ROUTE` (dlt), `FAST2SMS_SENDER`, `FAST2SMS_TEMPLATE` |
  | Hotel Android phone | `ANDROID_SMS_URL` (e.g. http://phone-address:8080), `ANDROID_SMS_AUTH` (e.g. `Basic xxxx`) - an "SMS gateway" app on the hotel phone |
  | WhatsApp Cloud API | `WHATSAPP_PHONE_ID`, `WHATSAPP_TOKEN` |
  | Gmail e-mail | `MAIL_USER` (gmail address), `MAIL_PASSWORD` (Google App Password), `HOTEL_ALERT_EMAIL` |
- Order of trying: `FISHADDA_DISPATCH_ORDER` (default `twilio,msg91,fast2sms,android,whatsapp,email`). Switch the whole thing off with `FISHADDA_DISPATCH=false` (old direct sending returns).
- With no channel configured (development) messages are only written to the log, marked `log-only`.
- Rules decide; the advisor suggests (move a failing channel down, resend failed) and the hotel admin approves in Hotel admin > Today > Messages. `DispatchTools` holds the Spring AI `@Tool` methods (read / advise only; AI stays off by default).
- Not used: e-mail-to-SMS carrier gateways (no public ones for Indian carriers).
- Limits: "SENT" = accepted by the provider, not a delivery receipt; Indian SMS needs DLT registration; WhatsApp free text only within 24 h of the customer's message.

## V4.1.1 (Dec 16 2026) - AIR radio message and saved list
- Bug (owner screenshot): "The radio needs the internet." appeared on a working connection whenever every station failed to start. Now: offline -> that message; online -> "These radio stations did not answer just now (the internet is fine)" and AIR/Songs fall back to the devotional radio by themselves (`DevotionalRadio.jsx` allFailed).
- Cause of "AIR faulty again": the last good AIR list lived only in memory; a restart or a Render free-tier sleep emptied it, and a slow directory then left no stations. The last good Karnataka list is now also saved in the database (`radio.aircache.<state>`, `AirSongsStore.airCache/saveAirCache`) and used whenever the directory is slow. Test: `AirCacheRoundTripTest`.
- Not changed (needs the owner's OK): playing HLS (.m3u8) AIR streams needs a small player library, loaded only when AIR is chosen.

## V4.1.2 (Dec 16 2026) - from the owner's Errors.log
- **Bug:** `Table 'suryafishadda.dispatch_outbox' doesn't exist` every 3 s (Aiven MySQL did not get the V4.1 table from ddl-auto) and the watchdog route failed. Fixes: `DispatchSchema` creates `dispatch_outbox` and `booking_retest` at start-up (`CREATE TABLE IF NOT EXISTS`, same SQL at the end of `docs/sql/01_schema.sql`); the dispatcher rests 60 s on database trouble instead of failing every 3 s; `SmsService` sends directly when the outbox is unavailable (no message is ever lost); `target` column widened to 120 for e-mail addresses.
- **Not a bug:** `daily_counter` / `booking` duplicate-key errors on 2026-12-07 come from the JUnit tests (fixed test date), not from real orders.
- **Radio failures now reach Run Anomolies/Errors.log** (owner: log every abnormal behaviour): every station failed (with each station's reason), no stations for a group, YouTube player unreachable. Single-station failures stay warnings in the process log.

## V4.1.3 (Dec 16 2026) - AIR: a web page was in the list
- From the owner's Errors.log: `every station failed to play (group air): Karnataka · onlineradiofm.in did not play (NotSupportedError)`. The AIR list held ONE entry, a web page address (the admin box turns a bare address into a station named after its host). A browser's audio player answers a web page with NotSupportedError.
- New `StreamRules` / `StreamProbe` (`v30/radiodial`): the admin's own AIR entries are asked once an hour what they really are (response header only). A web page or a playlist / HLS address is skipped and written to `Run Anomolies/Errors.log` as `radio.station ... skipped: it is a web page, not a radio stream`. A silent server is kept.
- An empty AIR result from the directory is now an ERROR line `radio.air` (was info) with the reason (no server answered / entries but none a plain MP3/AAC stream).
- What the admin should paste: a DIRECT stream address (ends in .mp3 / .aac, or an Icecast / Shoutcast address with a port), e.g. from radio-browser.info "Copy stream URL" - never a station's web page.

## V4.1.4 (Dec 16 2026) - HLS player for official AIR streams
- Owner allowed the small HLS player library. `hls.js` (npm) is a separate lazy chunk (about 190 KB gzipped): it is downloaded ONLY when an HLS (.m3u8) station is about to play on a browser without native HLS (Safari / iPhone need nothing). `features/devotional-radio/hlsHelper.js` + `engines.js` (`dropHls` on every station change / destroy). Every other radio and the whole app are unchanged.
- Server: AIR now accepts `.m3u8` addresses from the directory and from the admin's box (`RadioRules.parseStreamAir`, `StreamRules.HLS` is playable); plain playlists (.pls / .m3u) and web pages are still skipped. Other radio groups still refuse HLS (unchanged).
- A fatal HLS error (network, manifest, CORS) is written as `station ... did not play (HLS networkError manifestLoadError)` and, when every station fails, to Errors.log with those reasons.
- Honest limit: hls.js reads the stream with the browser's own network calls, so the station's server must allow it (CORS). A server that does not will show `HLS networkError` in the log - then that station cannot be played in a web page, whatever the player.

## V4.1.5
- AIR: the directory is also asked for the two home cities by name (Mysuru, Mysore, Bengaluru, Bangalore).
- A radio address that starts with `http://` is tried as `https://` when the page itself is `https://` (Render) - browsers block the plain one.
- Every "did not play" log line now ends with the station's address, so Errors.log shows exactly which one failed.

## V4.1.6
- Radio: a short buffering stall of a live stream no longer ends the station. Any sign of sound cancels the stall timer; after 12 s of real silence the SAME station is reconnected once, and only then does the radio move to the next one.

## V4.1.7
- AIR shows directory stations of metro cities only: Bengaluru, Mysuru, Mangaluru (Karnataka), Chennai, Mumbai, Pune, Delhi, Kolkata, Hyderabad, Ahmedabad. The admin's own entries are always kept. Other states show only what the admin added.

## V4.2.0
- Locator (`frontend/src/features/locator`): the app finds the customer when it opens, keeps a marker with its accuracy, reuses it when an order needs the exact location, watches quietly for movement, tracks the path while the customer moves and asks them to stop (red Stop tracking button; it also ends by itself after 2 minutes standing still). Nothing is sent to the server until an order is placed.

## V4.2.1
- Address screen: the Google embed is replaced by a map with a pin the customer drags (or taps) to the exact door (Leaflet + OpenStreetMap, loaded only on map screens). The server (`POST /api/customer/orders/{id}/pin`) checks the point (India, delivery radius), updates the distance and the written address; the typed text is never overwritten.
- Delivery screen: a map of the orders to deliver (hotel + one numbered pin per order) with Open in Maps in each pin.
- Not stored: the accuracy of an order's location is not kept on the booking, so weak fixes are not flagged yet.

## V4.2.2
- **Door-step confirmation** (`v42/doorstep`, `features/doorstep`): when a delivery order is PAID, the customer's own phone is asked - by an SMS link (`/#/where/<key>`, needs `FISHADDA_PUBLIC_URL` or Render) and a glowing button on the token card - to confirm the exact door on a map. The answer fixes the order's location (distance, address, maps link) and flashes on the hotel's Delivery screen: "door confirmed" or, when the pin moved 150 m or more, "door pin corrected - use this pin". State is kept in `app_setting` (no new table).
- A website cannot find a person from a phone number or a Wi-Fi name; only the customer's device, with their permission, can say where it is. That is why the question is asked on the customer's own phone.
- **Device notice**: once per session a confetti notice says which device opened the portal (phone / tablet / PC-laptop, system, browser).
