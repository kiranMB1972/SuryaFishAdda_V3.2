# Surya Fish Adda - owner's request checklist (kept by Claude, updated every version)

Legend: ✅ done and tested here · 🧪 done, must be tested on the hotel PC / a real phone · 🗣 needs the owner's answer · ⛔ not possible (why) · ⏳ planned

## Standing rules (always apply)
| Rule | Status |
|---|---|
| Always ask before releasing a zip (released only when the owner asks, e.g. "give me V6.1") | ✅ |
| One root folder in the zip; no target / node_modules | ✅ |
| Release works on PC / laptop AND mobile (device auto-detected on port 8093) | ✅ device-sense · 🧪 real phones |
| Only Build_all / Run_All / StopApplication batch files (helpers run from them) | ✅ |
| Every new feature = its own module (Java package / feature folder) with JUnit or node tests + README | ✅ |
| Lightweight: warn before anything heavy (new servers, ports, big downloads) | ✅ (no new server or port in V6.0 / V6.1) |
| Help documents updated every version | ✅ README, HELPME, START_HERE, NEW_CHAT_INTRO, feature READMEs |
| Plan big features with the owner first (90 % planning) | ✅ mobile voice / React Native → see "Open questions" |

## V6.0 requests (Dec 18 2026, morning)
| # | Request | Status |
|---|---|---|
| 1 | "localhost:8093 wants to know your location" allowed by default | ✅ app's Edge profile · ⛔ phones / other browsers always ask once (browser rule) |
| 2 | Run_All closes old 8093 tabs in Chrome / Edge, opens a fresh window | ✅ one live tab per PC, any browser |
| 3 | Stop said "No Surya Fish Adda Edge window was open" although one was | ✅ counts tabs in every browser |
| 4 | Back to top overlapped Games | ✅ top band (V6.0); Games moved to the top-right corner (V6.1) |
| 5 | "No, change it" must go to the address box | ✅ cursor at the end, countdown paused while typing |
| 6 | Version number shown by Run_All | ✅ "Surya Fish Adda V6.1" |
| 7 | Blurry fish names / prices; HD aquarium | ✅ sharp label layer, no see-saw; jellyfish + seahorses move up and down |
| 7b | Smaller "Surya Fish Adda" heading, lighter panel | ⏸ owner said "ignore it for now" |
| 8 | Games window transparent, gold semi-transparent buttons, aquarium always visible | ✅ |
| 9 | Say a language → welcome in that language; first voice wins; games by voice; Exit | ✅ V6.1 voice host · 🧪 real microphone |
| 10 | Listening hours permanent in application.properties | ✅ fishadda.voice-pick.* |
| 11 | Games button: blue glow, shiver, spinning icon, blue smoke | ✅ |
| 12 | A hung / closed game must return to the 8093 screen (Esc, Back, Close, Return) within 5 s | ✅ watchdog + keys + voice "Exit" |
| 13 | HD sound choice; sound driver update with admin "Yes" | ✅ PC: Windows Update sound driver after Y + admin Yes · ⛔ phones: no website can update phone drivers |
| 14 | New F1 car and bike driver-seat games | ✅ Kollegala Grand Prix, Kaveri Superbike |
| 15 | AIR Chennai in the radio | ✅ · 🧪 live streams |
| 16 | Games only through port 8093, no copy / clone, no copyable URL | ✅ game lock (403 for copied addresses) · honest limit: an expert can still save what a browser shows |
| 17 | Games show edited names on screen, originals kept in the source | ✅ |

## V6.1 requests (Dec 18 2026, afternoon)
| # | Request | Status |
|---|---|---|
| 18 | Voice pick did not work, no hint | ✅ fixed: Home now listens before AND after the welcome |
| 19 | Spoken guide like the 8089 app ("say your preferred language ...", Games, International, Order) | ✅ Sobhana speaks it on arrival (at most every 3 min) |
| 20 | What was heard flashed with confetti + spoken reply | ✅ "8093 HEARD" flash + Sobhana's answer |
| 21 | "8093 is listening!" mic hint, new-gen behaviour | ✅ live pill, mic orb that moves with your real voice level, words shown while you speak |
| 22 | Recognise a language it cannot speak (e.g. African) and say so | ✅ 60+ world languages by name + 14 writing systems ("I cannot speak Swahili yet ...") · ⛔ true language-ID from sound alone needs a speech model (see open questions) |
| 23 | Something to gasp about | ✅ "Hey Surya", dish prices by voice, menu, open hours, "Who made you?" → WebNine Technology |
| 24 | Games button in the top panel beside "Hotel admin" | ✅ |
| 25 | Real F1 / bike engine sound (not a "cat whine"), crash, screech, turning | V6.1 synth rejected by owner → V7.0: REAL recordings only (see 33-35) |
| 26 | Sobhana's voice (English) default, deeper and pleasant; others similar if she is missing | ✅ host voice default (changeable on the order screen); Neerja with the same warm tuning if Sobhana is missing · ⛔ Sobhana cannot read Kannada script → Kannada uses Sapna, tuned the Sobhana way |
| 27 | React Native or Flutter? | Answered: neither today - React (web) on Spring Boot + Camel, port 8093. React Native = a separate phone app → 🗣 plan below |
| 28 | Voice must work on mobile / tablet, near 100 % accurate, quick | 🗣 see open questions (Edge on phones cannot turn speech into words) |
| 29 | All JUnit tested | ✅ Java: JUnit for every new package · front end: node tests for every new rule file + a simulated-microphone end-to-end test (18 checks) |
| 30 | Keep this checklist | ✅ this file |

## V6.1 → V7.0 requests (Dec 18 2026, evening)
| # | Request | Status |
|---|---|---|
| 31 | "Original F1 race bike / car engine sounds" - no designed sound | ✅ synth removed; real CC0 recordings via howler.js · 🗣 HD F1 / superbike files need the owner's download |
| 32 | HD / near-4K, high-depth sound | ✅ path ready: 48-96 kHz / 24-bit sources → high-bitrate OGG · 🗣 waiting on freesound #150338, #41855, #235261, Mixkit bikes (WAV/FLAC) |
| 33 | Bugatti, Hayabusa, Ferrari, Renault, BMW-Williams, Honda/McLaren sounds | Searched: no free real recordings of those exact machines that may be used commercially (most are videos, mods or AI); options given (free CC0 F1 / paid studio library) · brand names never used as game names (trademarks) |
| 34 | Use the owner's freesound / Mixkit links | ⛔ this workspace cannot download from freesound / Mixkit (login + network) → owner downloads and attaches, or allows cdn.freesound.org |
| 35 | 6 hell games (3 car, 3 bike), driver-seat only, twitchy, turns, "God save me" | ✅ Redline Highway, Monsoon Ghat Fury, Blazing Canyon, Truck Gap Terror, Thunder Tunnel, Firestorm Rush |
| 36 | "Hell" = hottest racing, not religious | ✅ renamed "Devil's Highway" / "Hellfire Canyon"; no religious imagery |
| 37 | Don't design from scratch - use ready-made online tools | ✅ Kenney CC0 3D models, three.js built-in effect passes, howler.js; real CC0 recordings |
| 38 | Java / Spring AI coordinated design | ✅ Java game director (rules + JUnit, no AI model - lighter); Spring AI not needed here · React Native: not used (web app) |
| 39 | Voice open / close, karaoke | ✅ "Games" / game names / "Exit" by voice; karaoke captions light up the words you say |
| 40 | LIGHTWEIGHT | ✅ +1 small library (howler ~10 KB gz); game kit ~670 KB loaded only when a hell game starts; glow auto-off on slow PCs; no new server or port |
| 41 | Games not available on the internet | ✅ fishadda.games.internet=false: only the hotel PC + its own Wi-Fi; elsewhere hidden + 403 |
| 42 | Signature "claude.ai enhanced" (link), bottom-right of the WebNine footer, gold 3D tiny text, gold smoke, shiver | ✅ (rests 6-10 PM and with reduce-motion) |

## V7.0 field feedback (Dec 18 2026, 16:07 - owner's PC, Edge)
| # | Request | Status |
|---|---|---|
| 43 | "Voice needs the internet" flashes although the PC is online | ✅ V7.1: only when truly offline; else "Reconnecting voice..." |
| 44 | User must not wait for the welcome; always listening; spoken or tapped language switches at once | ✅ V7.1 barge-in + echo guard (tested with a simulated microphone; a real loudspeaker echo is not testable here) |
| 45 | Every switch narrated by Sobhana in English | ✅ V7.1 "Switching to Tamil." then the welcome (Sobhana kept, owner's choice; her English has a Malayalam accent) |
| 46 | "8093 is listening!" attentive voice input stays | ✅ |
| 47 | The old 2D bike / car games are not impressive | ⏳ later version (owner: functionality first) |
| 48 | More high-depth engine sound; "stammering and coughing", no F1 scream | ✅ V7.1 smooth climb + 3 layers · 🗣 a real F1 scream still needs the owner's WAV downloads |
| 49 | Add one live 3D HDD-sound F1 race game and one bike game, the bestest | ✅ V7.1 Pole Position 3D + Apex Hunter 3D |
| 50 | Release V7.1 | ✅ |
| 51 | "Recording could not start" after stopping; recording shows the hint text and the wrong voices | ✅ fallback save, silent hint removed on choose, notices held + voice host rests while recording (live recording itself not testable here) |
| 52 | "Tullu" must be Tulu everywhere; English / Tulu voice request not responsive | ✅ Tullu = Tulu (voice + screen), near-miss words, "Inglis"; no "Tullu" exists in the source |
| 53 | Sobhana for English and Malayalam only; Malayalam must not be the default | ✅ default = Kannada each fresh start · 🗣 see open question: Sobhana reads English with Malayalam sounds |
| 54 | Less vertical scrolling: main one inch narrower, no empty strip above the footer | ✅ |

55. ✅ (Dec 19) Build_all.bat on the owner's Windows 10 PC showed "hostname can't be null" in the DB-status step although Aiven was UP (DBeaver connected). Cause: AIVEN_JDBC_URL on that PC was not in the full jdbc:mysql://HOST:PORT/db form. Fixed: AivenUrlRules reads host-only, host:port, mysql://, quoted values; a value that cannot be read gives a plain 'what to do' and never a stack trace; the app itself uses the same reader and starts offline instead of failing. 8 new JUnit tests (282 PASS).

56. ✅ (Dec 19) Grand Prix 3D buttons now open a REAL online 3D race (F1 car / superbike, driver seat, the site's own HD engine sound) in a full-screen window. Esc / Backspace / 'Back to Surya Fish Adda' / closing that window return to the 8093 app (voice host rests meanwhile; offline and pop-up-blocked cases are explained). Safety: https only, and only curated portals (crazygames.com, poki.com) can ever open - allow-list in onlineRace.js. Old in-app GP 3D game is no longer reached from the menu.

57. ✅ (Dec 19, V7.2) Owner's PC still showed the 'PORT is missing' message (AIVEN_JDBC_URL = host name only). Check_DB.bat now asks for the port once, saves AIVEN_PORT (setx), re-checks. Owner: Sobhana reads English AND Malayalam; the 'button' remark is withdrawn.
58. ✅ (Dec 19) Online race sites chosen by rating: CrazyGames Super Star Car 9.2 (803,547 votes) and Super Bike The Champion 9.1 (547,632 votes), both desktop only. Real sound quality to be judged by the owner on his PC.

59. ✅ (Dec 19, V7.3) Tap to start always shown on Home; welcome text never held back by a silent voice; first empty-area tap starts the intro. (Recording video analysed: its audio track was silent because the app spoke nothing - no Tap button, welcome stalled on a dead voice.)
60. ✅ No microphone on the PC: red flashing sticker "No default Microphone in current PC" bottom-left; mic orb disabled; no listening.
61. ✅ Back button removed (Home stays). Razorpay TEST line removed. "I paid Rs 1" removed; message "Rs 1 Test payment (If done) will be deducted in your final bill"; deduction from the final bill via the hotel's "Rs 1 received".
62. ✅ Signature: blue flame, text stays gold, no rising bubbles. Recording: a silent sound track is reported.
63. ✅ OWNER RULE: speech system never altered; features/speech-guard tests it in EVERY version (baseline = V7.1 files, byte-identical).
64. ❓ Still to judge on the owner's PC: why Edge's online voices answer 'synthesis-failed' at times (network / Natural voice service); the app now shows the text and falls to the next voice, but real Edge + speakers must be tested by the owner.

65. (Dec 19 V8.0) Speaker = primary hardware of the 8093 page, microphone optional - DONE (features/audio-ready).
66. (Dec 19 V8.0) Remove the "Voice for X: <voice model>" confetti messages - DONE (run log only).
67. (Dec 19 V8.0) Microphone-missing note stays (he said fine); now calm after 8 s, re-flashes on orb tap - DONE.
68. (Dec 19 V8.0) Accessibility: deaf / hard of hearing / verbally impaired / stammering users must manage everything by sight and touch - DONE, guarded by access-parity tests.
69. (Dec 19 V8.0) Driver/shell check of the voice platform - DONE as Check_Audio.bat/.ps1 (Windows side, read-only); NOT tested on a real Windows PC.

70. (Dec 19, after V8.0) Recording: "Share system audio" on by default / only the tab choice / no options at all - the BROWSER owns that window (cannot be preset or reduced by a page; asked for Entire screen + system audio already). DONE instead: a share with no sound is refused at once with the exact switch to turn on (never a silent video). Open: owner to say if he wants a tab-only "one click" mode (voices are then missing).

71. (Dec 19 V8.1) Stop the built-in games; link only to live HD online F1 car / bike races - DONE (3 car + 3 bike). Xbox / official F1 free endpoint: does not exist (paid / account only) - explained.
72. (Dec 19 V8.1) Simple audio+video record button saved locally as MP4 "like other websites" - same browser share API as every site; silent shares refused with instructions. Voices need Entire screen + system audio ON.

73. (Dec 19 V8.2) 3-5 s delay + Malayalam-sounding blip on every language tap - FIXED (spoken switch note removed; welcome at once).
74. (Dec 19 V8.2) Recording without voices on tab/window share - refused with steps; voices need Entire screen + system audio.
75. (Dec 19 V8.2) Phone (Edge Android) silent - phone has no voice data installed (device setting); warnings now one at a time. OPEN: confirm after installing voice data.

## Open questions for the owner (🗣)
0. **HD race sounds (only if the online races do not satisfy):** please attach the freesound #150338 / #41855 / #235261 WAVs and the Mixkit sports-bike WAVs (or allow cdn.freesound.org) - or choose a paid studio F1 / superbike library.
1. **Voice on phones / tablets:** Edge on Android and iPhone cannot listen (no speech-to-text). Choose: (a) let phones use Chrome for voice (Chrome on Android listens with Google's service) · (b) the phone records the voice and the 8093 server turns it into words (Vosk or whisper.cpp: offline, but 50-150 MB of models and CPU on the server; whisper also tells WHICH language was spoken, even African ones) · (c) a React Native phone app (native speech recognition + TTS; separate project, APK sideload since Play Store is not paid).
2. **React Native:** start now (after Render) or after web testing passes, as noted for the mobile-app conversion?
