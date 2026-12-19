# Architecture V2.0 - the service map

One application (one jar, one port 8093) made of small, separate **feature services**. A fix for one feature stays inside its folder.
Hybrid rule (decided with the owner): light features are modules in the one jar; the Edge launcher is a separate tiny program.
Reason: no new ports or servers on old school / hotel PCs, yet every feature can be debugged, tested and replaced on its own.

```
browser (React)                                   Java (Spring Boot, port 8093)
  features/<name>/  ---- /api/v2/<name> ---->     com.webnine.suryafishadda.v2.<name>/
  (UI + pure logic + tests)                       (Controller + plain-Java core + tests)
```

## The services
| Feature | Java package (`v2/`) | Endpoint | React folder (`frontend/src/features/`) | Plain-Java core (unit-tested) |
|---|---|---|---|---|
| narration | `narration` | `GET /api/v2/narration/menu?lang=` | `narration` | `NarrationComposer`, `NarrationTemplates` |
| keyboard | `keyboard` | `GET /api/v2/keyboard/{lang}` | `name-input` | `KeyboardLayouts` |
| aquarium | `aquarium` | `GET /api/v2/aquarium?lang=` | `aquarium` | `CreatureFactory` |
| launcher | `launcher` | `GET /api/v2/edge/open` (this PC only) | `edge-handoff` | `EdgeOpenRules` + `services/edge-launcher/EdgeLauncher.java` |
| processlog | `processlog` | `GET /api/admin/process-log` (admin login) | `process-log` | `ProcessLog`, `ErrorFile`, `KongLogParser`, `LogTail`, rules |
| (front end only) | - | - | `esc-twice`, `welcome-control`, `home-button`, `speak-button`, `confetti-notices`, `theme-3d` | each has a pure-logic file + `*.test.mjs` |

## Rules for every service
1. **Own folder, own tests, own README.** Nothing is shared with another service. Never import from another feature folder (one exception: `aquarium/model.js` borrows the seeded random generator from `confetti-notices`; if that ever hurts, copy the 10 lines).
2. **Plain-Java / plain-JS core first**, thin Spring / React shell second. The core has no framework in it, so its test needs no application.
3. **Old (V1.x) code is only touched at a hook-up point** - a one-line import or call marked `V2.0`. The hook-ups are: `App.jsx`, `pages/Home.jsx`, `pages/Order.jsx`, `pages/Admin.jsx`, `main.jsx`, `ReportService.runR`, `AiOrderHelper.understand`, `application.properties`.
4. **Contracts are tested from both sides.** `features/name-input/fixtures/*.json` are the real JSON of the Java keyboard service; the node tests read them.
5. **Decoration never costs performance** (aquarium governor, confetti capped at 28 pieces, reduced-motion respected).

## Process log (how helper processes are logged)
```
R (Rscript)   ReportService.runR      -> ProcessLog.info/error  [R]
Spring AI     AiOrderHelper           -> ProcessLog             [AI]
Camel         CamelProcessNotifier    -> every route start / run / failure   [CAMEL]
Kong          Start_Kong.bat -> logs\kong.log -> KongLogTailer -> KongLogParser   [KONG]
V2.0 services V2CallLogger (/api/v2/**) + EdgeLaunchController                  [JAVA]
                         |
                 ProcessLog (static facade, ring buffers)
                         |-- sink --> existing SLF4J log  logs\suryafishadda.log   ("PROCESS [R] ...")  everything
                         |-- sink --> AnomalyFolder       Run Anomolies\Errors / Exceptions / Updates .log
                         `-- Admin tab "Process log" (GET /api/admin/process-log)
```
Levels: ERROR = failure only. WARN = slow / refused / fell back. INFO = routine. Nothing is skipped. Secrets are redacted.

## How to add a new feature service
1. Java: `v2/<name>/` with `<Name>Core.java` (plain), `<Name>Controller.java` (`/api/v2/<name>`), `<Name>CoreTest.java` in `src/test/java/.../v2/<name>/`.
2. React: `frontend/src/features/<name>/` with `<name>.js` (pure), `<Name>.jsx`, `<name>.css`, `<name>.test.mjs`, `README.md`.
3. Hook it up with the smallest possible edit in a page (mark it `V2.x`).
4. It is logged automatically (`V2CallLogger`). Add a row to the table above and a line to `docs/AI_REFERENCE.md`.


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

## V2.4 - scalability review (owner's question, Dec 10 2026: "is the whole project's scalability best planned?")
**Verdict: right-sized for one hotel and a good base to grow - but not yet a multi-branch / internet-scale system, and it should not become one until it is needed.**

What already scales well
* One Spring Boot jar on Java 21 **virtual threads** (thousands of waiting requests cost almost nothing), async work with CompletableFuture, gzip, a small React build (legacy build for old Edge).
* The database is the single source of truth for orders: token numbers come from `daily_counter` with a unique key (`ix_booking_key`), so no duplicates even with many screens; indexes on the business day and phone.
* Every feature is its own package / folder (v2 .. v24): a feature can later be moved out into its own service without untangling old code.
* Decorations protect the ordering path: the aquarium governs its own frame rate / resolution, the radio loads nothing until switched on, logs are rotated (10 MB x 14, 200 MB cap).

Where the ceiling is (and the step that lifts it, only when needed)
| Limit today | When it starts to matter | The step |
|---|---|---|
| Admin logins (`AuthService`) and live screens (`EventHub` SSE) are kept in memory | a second copy of the app behind a load balancer; a restart logs the admin out | keep ONE instance per hotel (fine for years); for many branches: sessions in the DB (or a signed token), events via the DB / a small broker |
| Camel `seda:notify` queue is in memory | the PC loses power between "order saved" and "SMS sent" (the order itself is safe in the DB) | a "notification pending" flag in the DB, re-sent at start-up |
| Local H2 when offline | two PCs writing the same offline file | offline mode = one counter PC only (as now); online = Aiven MySQL |
| Aiven free plan: few connections | many branches / many admin screens at once | a paid plan or a bigger Hikari pool; one database per branch group |
| One hotel's settings in `app_setting` | a chain of hotels | a `branch_id` column in booking / menu / setting (planned change, not code yet) |

What NOT to add now (to keep the source clean - owner's rule): Kubernetes, Redis, Kafka, a second gateway, more ports. Kong stays optional. The single jar + one port 8093 is the strength of this project on hotel / school PCs.


## V3.0 additions (Dec 11 2026)
| Java package | Front end | What |
|---|---|---|
| `v30/radiodial` | `features/radio-bar` (+ host `devotional-radio`) | channel groups All / International for the radio; slim bar, dock / float, mute |
| `v30/pronounce` | `features/pronounce` | sound-alike spelling for Latin-letter voices (Kollegala); admin tab |
| test `v30/testlog` | - | JUnit extension: every test logs through SLF4J (auto-detected) |
| - | `features/rec-voice` | recording keeps the translator's voice (system audio / microphone mix) |
| - | `features/header-clock`, `glass-decal`, `mute-glow`, `keep-clear`, `lang-own` | header clock, transparent sticker, red mute glow, speak button off Place order, own language names |
No new port, server, table or library. Two new public endpoints (`/api/v30/radio/channels`, `/api/v30/pronounce`) and two admin endpoints (`/api/admin/v30/pronounce[/{lang}]`) - ordinary `/api/...` calls, nothing to change in Kong.
