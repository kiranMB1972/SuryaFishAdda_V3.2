# START HERE - Surya Fish Adda V6.0 (sections below grew version by version; see README.md "What is new in V6.0") (for a developer seeing this project for the first time)

Read this page first. It takes about 15 minutes and tells you what the project is, how to run it, where everything is, and what to do when something breaks.
Built by WebNine Technology, Kollegal.

## 1. What is this?
A fish-menu ordering app for the hotel **Surya Fish Adda, Kollegala**. Customers open a web page (no login), pick a language, listen to a welcome, choose dishes (tap or by voice) and order.
The hotel admin logs in to see the counter, kitchen and delivery screens. One program does everything: a Java **Spring Boot** server that also serves the web pages. Port **8093**. The browser must be **Microsoft Edge**.

```
 Customer's Edge  --->  Spring Boot jar (port 8093)  --->  Database (Aiven MySQL online, or built-in H2 when offline)
   React pages            REST services, Camel routes,        R (optional) makes the end-of-day report
   (already built)        Spring AI (optional), logging       Kong (optional, only when put on the internet)
```

## 2. The only two things you run
| You want to | Double-click | What it does |
|---|---|---|
| Build + test | `Build_all.bat` | checks Java 21 (installs it with winget if missing), compiles, runs all JUnit tests, packages the jar, tells you if the cloud database is UP or DOWN |
| Run | `Run_All.bat` | starts the app (quick tests only when the jar changed), opens ONE Edge window on http://localhost:8093/ |
| Stop | `StopApplication.bat` (or any key in the Run window) | stops it |
| Make the client's runnable package | `Build_all.bat release` | builds `Release\SuryaFishAdda_Client` |

Every other `.bat` / script is called by these two. You never run them yourself.
**Node.js is NOT needed** to build or run: the React pages are already built into `src/main/resources/static`.

## 3. First run, step by step
1. Unzip the project to a short folder, for example `C:\SuryaFishAdda`.
2. Double-click `Build_all.bat`. Wait for "BUILD SUCCESS" and the line `[DB] ...`. If it says Java 21 is needed, let it install, close the window and double-click again.
3. (Optional, for the cloud database, SMS, maps, payments) create `%USERPROFILE%\SuryaFishAdda\secrets.properties`. Names of the keys: `AIVEN_JDBC_URL, AIVEN_USER, AIVEN_PASSWORD, TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM, GOOGLE_MAPS_API_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, FISHADDA_UPI_TEST, UPI_ID_SURYA, UPI_ID_PRADEEP`. Without `AIVEN_JDBC_URL` the app simply runs **offline on a local H2 database** - good for learning. Never put this file in the project folder.
4. Double-click `Run_All.bat`. Edge opens. Tap the gold "Tap to start" button (browsers allow sound only after a tap; it stays on the first screen, tap it again to hear the welcome again).
5. Hotel admin: click "Hotel admin" (top right). First login: user **admin**, password **admin123** (set in `application.properties`, "First admin login", or by the FISHADDA_ADMIN_PASSWORD variable); change it on Admin > Admin logins.

## 4. Map of the project (what lives where)
| Folder / file | What is in it |
|---|---|
| `src/main/java/com/webnine/suryafishadda/` | the server. `web/` = REST controllers, `service/` = business rules, `domain/` + `repo/` = database, `camel/` = timed routes, `gateway/` = SMS / maps / payment |
| `.../v2/<name>/` .. `.../v24/<name>/`, `.../v30/<name>/` | one **microservice per feature** (narration, aquarium, keyboard, launcher, processlog, bulkpay, noticepolicy, **runlog**, radio, complaint, **radiodial**, **pronounce**). Each has its own README |
| `src/test/java/` | JUnit tests (same folder names) |
| `frontend/src/pages/` | the screens: `Home` (first screen), `Order`, `Admin`, `Counter`, `Kitchen`, `Delivery` |
| `frontend/src/features/<name>/` | one folder per front-end feature (aquarium, to-top, intl-links, order-lang, run-log, narration-mute, voice-doctor ...) each with its README and tests |
| `frontend/src/lib/` | shared code: `voice.js` (speaking), `i18n.js` + `i18n21.js` + `i18n22.js` (all words in 14 languages), `api.js` (server calls) |
| `src/main/resources/static/` | the BUILT pages that the jar serves (you do not edit these by hand) |
| `src/main/resources/application.properties` | all settings, with comments |
| `docs/` | `AI_REFERENCE.md`, `ARCHITECTURE_V2.md`, `DeveloperInstructions_V2.md`, `sql/` (create / insert / update / delete / view scripts) |
| `DeveloperInstructions.pdf` | tables, schema and SQL scripts + this guide |
| `logs/` and `Run Anomolies/` | created when the app runs - see section 6 |

## 5. How a request travels (follow one order)
1. Customer taps "+" on a dish: `pages/Order.jsx` keeps the cart in the browser.
2. "Place order": `lib/api.js` sends `POST /api/customer/orders`.
3. `web/CustomerController` -> `service/BookingService` -> checks the rules (`BusinessRules`), gives the next **token number** (starts at 1 every day, never repeats), saves to the database.
4. Camel routes (`camel/OrderRoutes`) handle the timers (auto-cancel when the address is not confirmed, end-of-day report). The kitchen screen gets a live update.
5. Every step above leaves a line in the log (section 6).

## 6. Logs - where to look when something is wrong
Two places, both created next to the program:

**`logs/suryafishadda.log` = EVERYTHING.** Every call of every service, every page file loaded (HTML, JS, CSS), every action the pages report, every Spring / Hibernate / Camel line, R / Kong / Spring AI actions. Routine lines too. Lines look like `PROCESS [JAVA] api.menu 12ms - GET /api/menu -> 200`. Source = `JAVA` (server), `WEB` (what the browser did), `R`, `KONG`, `CAMEL`, `AI`, `SPRING`.

**`Run Anomolies/` = only errors, exceptions and updates (warnings are ignored here; they stay in the full log)** (open this first):

| File | Meaning |
|---|---|
| `Errors.log` | something failed |
| `Exceptions.log` | an exception, with its stack trace (server, Spring, Hibernate, Camel, and JavaScript errors from the browser) |
| `Updates.log` | start-up and version, database UP / DOWN changes, every successful change (new order, menu edit, setting) |
| `READ_ME.txt` | the same table, in the folder |

Rules: ERROR means a real failure only; nothing is skipped; passwords and tokens are never written; a file past 5 MB becomes `.old` and starts again. The Admin screen has a "Process log" tab (filter by source, now including "Pages (HTML, JS, CSS)").

Quick recipes (Windows command window in the project folder):
* what broke: `type "Run Anomolies\Errors.log"`
* the stack trace: `type "Run Anomolies\Exceptions.log"`
* everything one service did: `findstr "api.customer" logs\suryafishadda.log`
* what the pages did: `findstr "PROCESS \[WEB\]" logs\suryafishadda.log`

## 7. Changing things safely
* **Change a word on screen** (any language): `frontend/src/lib/i18n.js` (older words), `i18n21.js`, `i18n22.js`. Tulu and Konkani share Kannada words, Sanskrit shares Hindi.
* **Change Java code**: edit, then `Build_all.bat`. The JUnit tests tell you at once if a rule broke.
* **Change a page (React)**: needs Node.js 20+ once on the developer PC: `cd frontend`, `npm install`, `npm run test:features`, `npm run build`. The build writes into `src/main/resources/static` - **keep those built files**, because the client PC has no Node.
* **Add a new feature** (house rule: one feature = one microservice): Java `v22/<name>/` (plain-Java core + thin Spring controller + test + README), React `features/<name>/` (pure logic + component + css + test + README); touch old files only at one marked hook-up line (`V2.3`). Then add a line to `docs/AI_REFERENCE.md`. V3.0 features live in Java `v30/<name>/` and React `features/<name>/`.
* **Always use Java Streams** for any looping / conditional setting you add (owner's standing rule). Keep the project light: warn the owner before adding another port, server or technology.

## 8. House rules you must not break
Edge only - old PCs, old Edge, works offline - lightweight - decoration (aquarium) must never slow ordering - the round speaker above the language list mutes / unmutes all narration and the header has a Check voices link - every notice is shown in the top-right panels AND spoken - voices: Indian accents only, except Spanish (Spain) and French (France) - the owner demos to clients, so never leave a screen half-working.

## 9. Troubleshooting
| Symptom | Likely cause and fix |
|---|---|
| `Build_all.bat` says Java 21 needed | let winget install it, close the window, run again |
| Edge shows "server is not answering" | `Run_All.bat` window is closed or crashed - open `Run Anomolies\Errors.log` |
| `[DB] Aiven cloud database is DOWN` | Aiven service paused or wrong secrets - check the Aiven console; the app runs offline meanwhile |
| No sound / no voice | tap the page once; use Edge; Spanish / French need the Spain / France voices (connect to the internet once in Edge) |
| Page looks old after an edit | the built files were not rebuilt: `cd frontend && npm run build`, then hard-refresh (Ctrl+F5) |
| Fish look flat / PC is slow | nothing to fix: the aquarium lowers its own quality (see `logs\suryafishadda.log`, line `aquarium-level`) |

## 10. Words you will meet
Token = the number of an order for the day. Aiven = the cloud MySQL. H2 = the small offline database. Camel = the timer / route engine inside the jar. Kong = optional gateway for internet use. R = report language for the end-of-day profit / loss. Vault = the offline voice backup shared with the PDF_To_Voice project. Microservice = here, a feature with its own Java package, React folder, tests and README.

## 11. What is new in V3.0 (Dec 11 2026)
Screen recording now keeps the translator's voice (Entire screen + system audio, or the microphone mixed in when a tab is shared); compass + clock + radio switch moved to the header beside Home and shiver; the language board is a transparent sticker on the aquarium glass; muted voice / muted radio = red and glowing (plus a red pill in the header); the radio is a slim bar docked at the top, draggable anywhere, with its own mute, a station list and three channel groups (Devotional, All stations, International); Kollegala is said the local way by the English voice (Admin > Pronunciation); "Speak your order" steps off "Place order"; Konkani / Tulu / Sanskrit now name themselves when chosen; every JUnit test logs through the Spring logger. Details: `HELPME.md` (V3.0 section).

## 12. Honest status of V3.0
The front end was built and checked in Chrome on screens 1366 and 1920 wide (all browser-feature tests pass; screenshots of the header clock + docked radio bar, the transparent sticker, the red mute glow, the radio dragged to a corner, the speak button stepping off "Place order", "ತುಳು ಆಯ್ಕೆಯಾಗಿದೆ." on choosing Tulu). The plain-Java rules (`RadioDialRules`, `PronounceRules`, plus the V2.4 radio rules) and their JUnit tests were compiled and run; the new Spring classes were compiled against stand-in Spring types only (no Maven Central here). **First action: run `Build_all.bat`** - it compiles everything for real and runs every JUnit test (now with the Spring-logger lines). Not possible here: Edge's real share window and voices (please record once with "Entire screen" + "Share system audio", once with a tab), the real Radio Browser directory, hearing "Kollay-gaala" by ear.

## 13. What was new in V2.4 (Dec 10 2026) (Dec 10 2026)
Colourful real-species aquarium with a reef floor; the language board is a 3D sticker; International drop-down (Spanish, French, Italian, Portuguese) beside "Choose your language"; closed-hours lock; compass + clock; LIVE devotional radio (free Radio Browser stations, sound only; YouTube as second source) that never talks over the narration; Admin "Complaint log" and "Radio" tabs; Edge warning bar removed; StopApplication.bat also closes the app's Edge window. Details: `HELPME.md` (V2.4 section) and `docs/ARCHITECTURE_V2.md` (scalability review).

## 14. Honest status of V2.4 (kept for history)
The front end was built and tested in Chrome (149 browser-feature tests, screenshots of the first screen open / closed, the admin login, the Complaint log tab, the radio with a stand-in YouTube player (dipped to 10 % under speech, back to 60 %, paused for the microphone) and the LIVE engine with a local test stream (a broken station was skipped by itself, 10 % under speech, back to 60 %, the click reported)). The plain-Java rules of V2.4 (`RadioRules` incl. live radio, `MiniJson`, `ComplaintRules`, `MoreLanguages`) and every class with a V2.4 hook line that has no Spring in it were compiled and their tests run (21 new + 31 existing). The Spring classes (`RadioService`, `RadioController`, `ComplaintService`, `ComplaintController`, the `WelcomeService` / `SocialService` / `MenuItem` hook lines) could not be compiled here (no access to Maven Central). **First action: run `Build_all.bat` and send me any compiler message.** Not possible here: the real Radio Browser directory, the real YouTube player and search (no internet to YouTube in that workspace), the Italian / Portuguese voices by ear, real old Edge.

Recordings are saved as MP4 through Edge's "Save as" window (starts in Videos; Downloads folder in very old browsers). A hint under "Record screen + voice" confirms the file name and folder after a successful save. See `HELPME.md`.

V3.1 (Dec 11 2026): header text "Surya Fish Adda Kollegala" and "Check voices" commented out; Share = gold 3D icon; Record button = 3D gold; 3D crab with a real scuttle; radio: one station per brand (no repeated SomaFM), Voice of Germany (Deutsche Welle) in International, optional AIR choice with a state box (Karnataka built in; other states set by the admin in Admin > AIR & songs), and a free YouTube songs choice. First login: user admin, password admin123. Logs: logs\suryafishadda.log and the Run Anomolies folder. Details: HELPME.md (V3.1).

V3.2 (Dec 11 2026): AIR now accepts streams with a blank codec and the Rainbow / Kaamanbilu / Vividh Bharati names; YouTube songs fall back to the language's live radio when no links exist; each AIR lookup logs why it is short (radio.air). Details: HELPME.md (V3.2).

## V4.0 additions
See README.md "V4.0": one tab only, Rs 1 UPI test, floating token card, bill PDF + SMS link, login bubbles, mobile notice, phone voice hint.

## V4.1 additions
Guaranteed dispatch (outbox + Camel, channels Twilio/MSG91/Fast2SMS/Android phone/WhatsApp/Gmail): see README.md "V4.1" and docs/V4.1_Dispatch_Design.md.


## V8.2 (Dec 19 2026)
- **Welcome starts at once:** the spoken "Switching to X." (Sobhana) is no longer played before the welcome; it caused the 1-second Malayalam-sounding voice and the 3-5 s wait on every tap. Speech files unchanged.
- **Recording:** a browser TAB / WINDOW share (no microphone) is refused at once - narration voices are only in an "Entire screen" + "Share with system audio" share.
- **Phones:** one voice warning at a time instead of a stack of three. A phone with no voice data installed cannot speak: Settings > Text-to-speech > Speech Services by Google > install voice data (English India, Tamil, Malayalam ...).
- **Render:** start-up watchdog (STARTUP-WATCH in the log), cloud DB timeouts, lighter Java options in the Dockerfile.

## V8.1 notes
- **Games window = live online races only.** The built-in (JavaScript) games are no longer offered: 3 car + 3 bike real 3D races on CrazyGames (safe-listed https hosts only, own HD engine sound). Esc / Back / closing the race window returns to 8093. Edit `RACES` in `features/games/onlineRace.js` to change a race. There is no free public Xbox / official F1 web endpoint (Xbox Cloud Gaming needs a paid Microsoft subscription), so none is called.
- **Recording** (Record button -> the browser's own share window -> MP4 saved on this PC): a share with NO sound is refused at once with the exact switch to turn on. Voices are only recorded with "Entire screen" + "Share with system audio" ON (same as every screen recorder website: the browser owns that window).

## V8.0 notes
Speaker first, microphone optional: speakers only is a normal setup. Corner notes say what is missing, never block a tap. Voice-model panels removed. Check_Audio.bat reports the Windows sound state at Build_all and Run_All. Deaf, hard-of-hearing, speech-impaired and stammering visitors can use every screen by sight and touch.

## V7.3 notes
Tap to start is permanent on the first screen; a PC without microphone shows a red flashing sticker; the Back button, the Razorpay TEST line and the "I paid Rs 1" button are gone; the Rs 1 test is deducted from the final bill; blue flame under the signature. The speech system is unchanged and guarded by tests (features/speech-guard). See README.md "V7.3".
