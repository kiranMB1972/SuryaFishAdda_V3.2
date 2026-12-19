# AI_REFERENCE - for the next AI assistant working on Surya Fish Adda
Read this file first; it saves a full code tour. (A human newcomer should start with `START_HERE.md`.) Last updated: V2.2 (2026-12-10).

## The owner and how he works (standing rules)
* Developer at WebNine Technology, Kollegal. Customer-facing screens are for a hotel in Kollegala; the owner demos to the client and partners - **never leave him looking bad**.
* **Ask questions and agree the plan before building big features**; he answers briefly and expects defaults to be assumed + stated for unanswered ones. **Do not release a zip before he confirms** (he asked for the V2.0 zip explicitly).
* **One feature = one microservice** (Java package + React feature folder + tests + README). Do not mix new code into old files. Only hook-up lines in old files, marked `V2.0`.
* **Edge only**, old PCs / old Edge, offline-first, **lightweight**. Warn him when the project gets over-crowded (too many ports / servers / technologies).
* Only `Build_all.bat` and `Run_All.bat` are run by him; every helper is called from them.
* Notices only in the top-right panels; every notice is spoken. Indian voices (Spanish / French excepted); English never US.
* Logs: ERROR = failure only; nothing else is skipped (see Process log below). Docs and JUnit for everything.

## Stack
Java 21, Spring Boot 3.4.5, Spring Data JPA (Aiven MySQL online, H2 offline), Apache Camel 4.10 (inside the same jar: SEDA + timers), Spring AI (Ollama, optional), R (Rscript, optional EOD report), Kong (optional Docker gateway, port 8000 -> 8093), React 18 + Vite 5 (built into `src/main/resources/static`; hash routes `#/order`, `#/admin`), port **8093**.

## Where things are
| Need | Path |
|---|---|
| V2.0 Java services | `src/main/java/com/webnine/suryafishadda/v2/{narration,keyboard,aquarium,launcher,processlog}` |
| V2.0 React features | `frontend/src/features/*` (each has README.md) |
| Old pages | `frontend/src/pages/*` (Home, Order, Admin, Counter, Kitchen, Delivery) |
| Voice engine | `frontend/src/lib/voice.js` + `vendor/speech.js` (EdgeSpeech) - V1.3 rules inside |
| All words in 14 languages | `frontend/src/lib/i18n.js` (`LANGS` + `T` per language) |
| Menu seed / names | `voice/MenuCatalog.java` |
| Camel routes | `camel/OrderRoutes.java` (not touched in V2.0; observed by `CamelProcessNotifier`) |
| R | `src/main/resources/r/eod_report.R`, run by `ReportService.runR` |
| Edge launcher | `services/edge-launcher/EdgeLauncher.java` (single-file Java, no libs) |
| Scripts | `Build_all.bat`, `Run_All.bat`, `StopApplication.bat`, `Start_Kong.bat`, `Check_DB.bat`, `Make_Client_Release.bat` |

## How to extend (checklist)
1. New file pair under `v2/<name>` and `features/<name>` (+ tests, README). 2. Smallest hook-up edit. 3. `npm run build` and commit the static output. 4. Update `docs/ARCHITECTURE_V2.md`, this file, `README.md`.
5. Before claiming it works: Java tests, `npm run test:features`, and a real-browser check of the screen.

## Behaviour contracts worth remembering
* Esc twice (`features/esc-twice`): stops the welcome (Home) and the menu narration (Order); in the name box returns to English typing.
* Narration restarts on every language change or return to the menu step (1.2 s delay), stops on leaving the screen.
* Phonetic typing: capital letters are the hard (retroflex) sounds; `final virama` is added to a trailing consonant in the South Indian scripts but not in Devanagari. The map is served by Java; the engine (`translit.js`) is language-blind.
* Aquarium governor steps 30 -> 24 -> 15 -> 2 fps by measuring its own frame time; hidden tab = no work; `prefers-reduced-motion` = 2 fps.
* Edge hand-off: console links carry `?open=edge`; `/api/v2/edge/open` is loopback-only and runs the launcher, which closes only Edge processes using the app's own profile folder (`%LOCALAPPDATA%\SuryaFishAdda\edge`) and opens one window. Route is whitelisted by regex.
* Speak button position is saved as a fraction of the window (`fishadda.speakPos`).

## Process log (logging design) - V2.2: see also `Run Anomolies/` and `v22/runlog`; errors file is now `Run Anomolies/Errors.log`
`ProcessLog` (static, plain Java) -> sink installed by `ProcessLogBootstrap` -> SLF4J (existing file `logs/suryafishadda.log`, lines `PROCESS [SRC] action 12ms - detail`) and `AnomalyFolder` (V2.2: `Run Anomolies/Errors|Exceptions|Warnings|Updates.log`). Sources: `R`, `KONG`, `CAMEL`, `AI`, `JAVA`. Rules: ERROR only for failures; WARN slow/refused/fallback; INFO routine; nothing skipped; secrets redacted by regex in `ProcessLog.clean`; two ring buffers (1000 all, 300 problems) feed `GET /api/admin/process-log` and the Admin tab. A 10-minute summary line carries totals. Kong: `Start_Kong.bat` copies docker output to `logs/kong.log`; `KongLogTailer` reads new lines every 5 s.

## Known limits / things not verified in V2.0
* The V2.0 build was produced in a workspace with no access to Maven Central, so the Spring classes (`*Controller`, `CamelProcessNotifier`, `KongLogTailer`, `V2CallLogger`, `ProcessLogBootstrap`) were reviewed but **not compiled there**; the plain-Java cores and tests were compiled and run (53 tests) and the React app was built and clicked through in a browser against a stand-in server fed with real Java output. **First action on the next session: run `Build_all.bat` and fix anything the compiler reports.**
* Voices could not be heard in that workspace (no speech engine): the narration order and stop behaviour are covered by node tests with a fake voice.
* Camel event class names (`CamelEvent.ExchangeCompletedEvent` etc.) are from Camel 4.x; if a Camel upgrade renames one, only `CamelProcessNotifier` changes.
* Real Edge was not available; tested in Chrome 1366x768. Old-Edge behaviour comes from the legacy build (`@vitejs/plugin-legacy`).

## Ideas parked for later
Mobile app version (owner wants it after full testing); admin-editable aquarium (hide a dish, change creature); sound effects for confetti; per-language narration wording editable by admin (like the welcome speech).


## V2.1 additions
Java: `v21/bulkpay` (BulkRules, UpiCheckRules, PaymentSmsRules, UpiCheckService, PaymentStatusService, BulkPayController: /api/v21/upi, /api/v21/upi/test-claim, /api/v21/pay/{key}/failed, /api/admin/v21/upi/vpa|verified, /api/admin/v21/pay/{date}/{token}/not-received) and `v21/noticepolicy` (GET /api/v21/notice-policy). Hook-ups in old files are marked `V2.1`. Front end: see each `frontend/src/features/*/README.md` (bulk-order, bulk-pay, glass-menu, glide-scroll, home-layout, lang-launch, mic-ready, notice-policy, title-3d, typewriter). Twilio: TWILIO_SID / TWILIO_TOKEN / TWILIO_FROM in %USERPROFILE%\SuryaFishAdda\secrets.properties. The app cannot see the bank: the hotel confirms the Rs 1 and payments in Admin > UPI check / Counter (Mark paid, Not received), or use Razorpay for automatic confirmation.

## V2.2 additions (Dec 10 2026)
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
* **`Run Anomolies/`** (folder next to `logs`, setting `fishadda.runlog.folder`): `Errors.log`, `Exceptions.log` (with stack trace) , `Updates.log` (start-up, version, DB UP/DOWN, every successful change `update.*`), plus `READ_ME.txt`. Replaces `logs/suryafishadda-errors.log`.
* Java: `v22/runlog` (AnomalyFolder, AnomalyAppender, RunLogConfig, ApiRequestLogger, RunLogRules, ClientLogRules, ClientLogController). `ProcessLog.exception(source, action, throwable)` is the way to log an exception. `POST /api/v22/clientlog` takes the browser's lines (150 a minute).
* Front end: `features/run-log` (browser queue; any code can report with the window event `fishadda:log`). Admin "Process log" tab has a "Pages (HTML, JS, CSS)" source.
* Also: a missing page / file is now 404 + warning (was a 500), refused requests are warnings (`api.refused`), `db.check` is logged on every database check.
* **First-time developers: read `START_HERE.md`.**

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

### V3.0 notes for the next assistant (design decisions + where the hook lines are)
* Edge speech is NOT capturable from a tab - do not "fix" recording by changing tab constraints again; system audio (Entire screen) or the microphone mix are the only two ways. `rec-voice/plan.js mixPlan()` holds the decision table.
* The radio bar is ALWAYS rendered into `<body>` (React portal) and positioned over `#radio-slot` (absolute, page coordinates) when docked, `fixed` when floating. Never re-parent it: the YouTube iframe would reload. `RadioSlot.jsx` only reserves the space.
* Radio mute = volume 0 through the conductor loop (`playVolume`), the station keeps streaming (instant unmute). Narration mute is separate (`narration-mute`).
* Hook lines marked `V3.0`: `App.jsx` (ClockCompass, RadioSlot, MutedPill, loadPronounce), `Home.jsx` (clock removed), `lib/voice.js` (`sayAs`), `lib/i18n.js` (EXTRA_30 / OWN_30 + `t()` own-word lookup), `pages/Admin.jsx` (Pronunciation tab), `main.jsx` (two CSS files), `speak-button/SpeakButton.jsx` (keep-clear), `devotional-radio/engines.js` (`playAt`, `index`), `RadioButton.jsx` (muted look), `v24/radio/RadioService.servers()` made public.
* Possible next steps the owner may ask for: per-language pronunciation for Indian-script voices (not needed so far); a "favourite stations" list per hotel (admin) on top of the radio dial.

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


## V8.1 (Dec 19 2026)
- **Games window = live online races only.** The built-in (JavaScript) games are no longer offered: 3 car + 3 bike real 3D races on CrazyGames (safe-listed https hosts only, own HD engine sound). Esc / Back / closing the race window returns to 8093. Edit `RACES` in `features/games/onlineRace.js` to change a race. There is no free public Xbox / official F1 web endpoint (Xbox Cloud Gaming needs a paid Microsoft subscription), so none is called.
- **Recording** (Record button -> the browser's own share window -> MP4 saved on this PC): a share with NO sound is refused at once with the exact switch to turn on. Voices are only recorded with "Entire screen" + "Share with system audio" ON (same as every screen recorder website: the browser owns that window).

## V8.0 (Dec 19 2026) - sound first
- `features/audio-ready/hardware.js`: `speakerState`, `stickers(speaker, mic)` (speaker first), `abilities`, `watchHardware` (devicechange). `HardwareSticker.jsx` is mounted in App.jsx (replaces NoMicSticker). `fishadda:mic-nudge` event (from the greyed orb) re-flashes the mic note.
- Voice-model notices removed from App.jsx / Home.jsx; `ui('i','voice-for',..)` and `ui('w','voice-fallback',..)` write the run log only.
- `Check_Audio.bat` / `Check_Audio.ps1` (Windows endpoints, Audiosrv, Win32_SoundDevice, Edge version) called after the DB check in Build_all / Run_All.
- `features/access-parity/parity.test.mjs`: every `SPEECH_COMMANDS` entry needs a tap twin.
- Speech files unchanged (speech-guard).

## V7.3 (Dec 19 2026)
* RULE: do not alter the speech system (lib/voice.js, vendor/speech.js, voice-pick/*, pronounce, narration-mute/state). `features/speech-guard` (SHA-256 baseline of the V7.1 files + Sobhana / Indian English / fallback checks) must pass in every release.
* Home: the Tap button is always rendered (`tapIntro`), first tap on an empty area starts the welcome, the "Switching to X." note is raced against 2.2 s so a dead voice cannot hide the welcome text.
* mic-ready/micCheck.js (enumerateDevices, no permission) -> NoMicSticker (global, App.jsx) + VoiceHost `noMic` (no listening, orb `vh-nomic`).
* rec-voice/silence.js: analyser on the recording's audio tracks; Recorder warns when a recording (5 s or longer) had no sound. Do not change tab constraints again (see V3.0 notes above).
* Payments: UpiPay shows no Razorpay test text; the Rs 1 test registers (claim) on open, QR stays 1.00 until CONFIRMED, then the net bill is minus Rs 1.
* Back button no longer rendered (features/back-button kept in source).
