# HELPME - quick answers (Surya Fish Adda V2.0 ... V6.0)

**Start / stop**: `Run_All.bat` starts (builds first if needed). Press any key in its window, or run `StopApplication.bat`, to stop.
**Only two scripts are yours**: `Build_all.bat` and `Run_All.bat`. Everything else is called from them.

## Where do I look first?
| Problem | Look here |
|---|---|
| "Something broke" | `Run Anomolies\Errors.log` (failures), `Exceptions.log` (stack traces) , `Updates.log` |
| "What happened before it broke?" | `logs\suryafishadda.log`, search for `PROCESS [` (R, KONG, CAMEL, AI, JAVA) |
| Same, on screen | Admin -> **Process log** (opens on Failures) |
| Database | `Check_DB.bat`, or the DB badge on the Admin screen |

## Common problems
| What you see | Cause and fix |
|---|---|
| Link in the command window opened Chrome | Ctrl+click opens the default browser. The page hands over to Edge by itself (needs this PC's app running). Or just paste `http://localhost:8093/` in Edge. |
| Aquarium is nearly still | It slowed itself down because the PC is slow - that is intended. Everything else keeps working. |
| Welcome / menu is silent | No voice for that language on this PC: connect to the internet once in Edge. The text is on screen. |
| Esc twice does not stop the voice | Click once inside the page first (the browser sends keys only to the page that has focus). |
| Name box types English letters in "ಕನ್" mode | Letters need a vowel or consonant sound: type `kannaDa`. Capital letters are the hard sounds (T, D, N, L). |
| Speak button went off screen | Drag it back from any edge, or clear `fishadda.speakPos` in the browser storage. |
| No Kong lines in the process log | Kong is optional. Start it with `Start_Kong.bat`; it copies Kong's output to `logs\kong.log`, which the app reads. |
| R report says "Rscript not found" | Install R, or ignore: the Java report is used. The R output (what R said) is in the process log. |
| Process-log tab says server not answering | The app is not running or you were logged out - log in again. |

## Log levels (what they mean)
* `ERROR` = a real **failure** (exception, timeout, a 5xx, a process that would not start). Only these go to the errors file.
* `WARN` = worth a look but not a failure (slow run, refused request, rate-limited, fell back to the built-in reader).
* `INFO` = routine action. Nothing is skipped: every Camel run, every Kong request, every V2.0 call has its own line.
* Passwords, tokens and keys are replaced by `***` before anything is written.

## Tests
* Java: `Build_all.bat` runs every JUnit test (`src\test\java`, the V2.0 ones are under `...\v2\<feature>`).
* Front end (needs Node, developers only): `cd frontend` then `npm run test:features`.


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
* **`Run Anomolies/`** (folder next to `logs`, setting `fishadda.runlog.folder`): `Errors.log`, `Exceptions.log` (with stack trace) , `Updates.log` (start-up, version, DB UP/DOWN, every successful change `update.*`), plus `READ_ME.txt`. Replaces `Run Anomolies/Errors.log`.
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

### V2.4 quick answers
| What you see | Cause and fix |
|---|---|
| Radio icon does nothing / "the radio needs the internet" | YouTube needs the internet. Off-line the radio stays off; everything else works. |
| Radio plays nothing for a language | No links and no search results yet: Admin > **Radio** > paste official playlist / video links, or add the YouTube key (below) and press "Search YouTube now". |
| Songs are loud over the welcome | They dip by themselves to 10 % while the app speaks. If old Edge never reports "speech finished", the song comes back after a safety time (about 0.1 s per letter + 3 s). |
| A customer complains about an order | Admin > **Complaint log** (or the header link): token + day -> the order's lines and every problem around it. |
| Edge yellow bar about "--use-fake-ui-for-media-stream" | Fixed in V2.4. If you still see it, an old Edge window is open: run `StopApplication.bat`, then `Run_All.bat`. |

### YouTube key for the automatic song search (free, once)
1. Open https://console.cloud.google.com/ with any Google account -> create a project "SuryaFishAdda".
2. "APIs & Services" -> "Enable APIs" -> **YouTube Data API v3** -> Enable.
3. "Credentials" -> "Create credentials" -> **API key** -> copy it (optionally "Restrict key" -> YouTube Data API v3).
4. In `%USERPROFILE%\SuryaFishAdda\secrets.properties` add one line: `YOUTUBE_API_KEY=the-key-you-copied` and restart with `Run_All.bat`.
Free quota: 10,000 units a day; one search = 100 units; the app searches each language at most once a day (16 languages = 1,600 units). The key never leaves the server.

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

### V3.0 quick answers
| What you see | Cause and fix |
|---|---|
| The recording has no translator voice | In Edge's share window choose **Entire screen** and tick **Share system audio**. If you pick a tab, the app records the voice through the microphone instead (keep the speakers audible) and tells you so. |
| Where is my recording? | In the folder you picked in the "Save as" window (it opens in **Videos**), as an `.mp4` named `SuryaFishAdda_date_time`. A green-edged hint under the Record button says so after saving. Old browsers: the Downloads folder. |
| A red glowing speaker in the header | The narration is muted. Tap it to turn the voice on. |
| The radio button beside the clock says MUTE in red | The radio is muted: tap the red speaker on the radio bar. |
| The radio bar is somewhere in the middle of the screen | It was moved with ✥. Press ⤒ on the bar to put it back at the top. |
| "International" / "All stations" plays nothing | The radio directory was not reachable (no internet); the bar falls back to Devotional. |
| Kollegala still sounds wrong in English | Admin > **Pronunciation** > English: change the right side (for example `Kollegala = Kol-lay-gaa-la`), press **Test**, then **Save**. |
| "Speak your order" jumped a little | On purpose: it steps off "Place order" / the boxes while they are under it and comes back when the way is clear. |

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

## V4.0 additions
See README.md "V4.0": one tab only, Rs 1 UPI test, floating token card, bill PDF + SMS link, login bubbles, mobile notice, phone voice hint.

## V4.1 additions
Guaranteed dispatch (outbox + Camel, channels Twilio/MSG91/Fast2SMS/Android phone/WhatsApp/Gmail): see README.md "V4.1" and docs/V4.1_Dispatch_Design.md.


## V6.0 quick answers (Dec 18 2026)
- **"localhost:8093 wants to know your location" in the app's window?** It should not appear any more in the window Run_All opens. In your normal Edge / Chrome / on phones, the browser still asks once: say Allow.
- **Old 8093 tabs in Chrome or normal Edge?** They switch to an "open in another window" card by themselves within 3 s, and stop working in the background. "Use this tab instead" brings one back.
- **Stop says "N tab(s) told to close (any browser)"?** That is the count of open app tabs on this PC, in every browser.
- **The welcome does not start when I say "Kannada"?** Check: PC Edge (not a phone), internet on, inside the listening hours (default 06:00-22:00, never 6-10 PM), the green "listening" dot shows inside "Tap to start". Change hours in `application.properties` → `fishadda.voice-pick.*` (then Build_all.bat).
- **Someone else said another language at the same time?** The first clear word wins; others are ignored for `fishadda.voice-pick.lock-seconds` (8 s).
- **A game froze?** After 5 seconds it closes by itself and you are back on Surya Fish Adda. Esc, Backspace, Enter, Back or saying "Exit" also leave.
- **HD sound button is grey?** This device's sound output is below 44.1 kHz stereo; Normal is the best it can play. On the PC, run `Run_All.bat sound` → Y → Yes (admin) to look for a newer sound driver on Windows Update.
- **No AIR Chennai station plays?** The directory may have none working today: paste a stream address in Admin > AIR & songs > Tamil Nadu.


## V6.1 quick answers
- **Does 8093 hear me?** Look at the mic orb beside "Choose your language". **Green rings** mean listening, and the pill says "8093 is listening!". When you speak, the orb grows and the pill shows your words. **Amber** means the app is speaking (it ignores what it hears meanwhile). **Red** means the microphone is blocked: tap the orb. **Grey** means listening is off (phone, offline, outside hours or 6-10 PM).
- **What can I say?** A language name (all 16), "Games", "International", "Order", "Hey Surya", "How much is fish fry?", "What's on the menu?", "Are you open now?", "Who made you?". In Games: a game's name or "Exit".
- **Sobhana is silent at first?** Edge may want one tap before it speaks: the orb bounces, tap anywhere.
- **Change the English voice:** order screen → "English: Sobhana (host voice) / South Indian / Philippines".
- **Race sound too loud / not wanted:** Games window → Sound: HD / Normal / Off.


## V7.0 quick answers
- **No Games button?** Games open only on the hotel PC and its own Wi-Fi. On the internet (Render) they are hidden on purpose. To allow them there, set `fishadda.games.internet=true` in application.properties, then Build_all.bat.
- **Hell Fury controls:** ◀ ▶ (or arrow keys, A / D, or swipe) to change lanes. Near misses build the ⚡ counter; every 3 = NITRO. Esc, Backspace, Enter, Back, ✕ Exit or saying "Exit" leave the game.
- **"Hot / Blazing / Inferno" badge:** the game director's level for you, set from your last scores in that game.
- **The engine sound is quiet or plain:** these are the interim real recordings (CC0). The HD F1 / superbike recordings come once downloaded from freesound and Mixkit.
- **A slow PC:** the glow effect switches itself off after about 2 seconds of slow frames; the game keeps running.


## Render (Docker) deploy
Render needs `Dockerfile` at the ROOT of the GitHub repo (next to `pom.xml`). It is in this project: copy ALL files of the project root into the repo root (not the folder around them). Render then builds with Maven (front end is already built in `src/main/resources/static`), starts with the port Render gives ($PORT -> FISHADDA_PORT). Set the Aiven / Twilio values as Render environment variables, never in files.

## V8.2 (Dec 19 2026)
- **Welcome starts at once:** the spoken "Switching to X." (Sobhana) is no longer played before the welcome; it caused the 1-second Malayalam-sounding voice and the 3-5 s wait on every tap. Speech files unchanged.
- **Recording:** a browser TAB / WINDOW share (no microphone) is refused at once - narration voices are only in an "Entire screen" + "Share with system audio" share.
- **Phones:** one voice warning at a time instead of a stack of three. A phone with no voice data installed cannot speak: Settings > Text-to-speech > Speech Services by Google > install voice data (English India, Tamil, Malayalam ...).
- **Render:** start-up watchdog (STARTUP-WATCH in the log), cloud DB timeouts, lighter Java options in the Dockerfile.

## V8.1 (Dec 19 2026)
- **Games window = live online races only.** The built-in (JavaScript) games are no longer offered: 3 car + 3 bike real 3D races on CrazyGames (safe-listed https hosts only, own HD engine sound). Esc / Back / closing the race window returns to 8093. Edit `RACES` in `features/games/onlineRace.js` to change a race. There is no free public Xbox / official F1 web endpoint (Xbox Cloud Gaming needs a paid Microsoft subscription), so none is called.
- **Recording** (Record button -> the browser's own share window -> MP4 saved on this PC): a share with NO sound is refused at once with the exact switch to turn on. Voices are only recorded with "Entire screen" + "Share with system audio" ON (same as every screen recorder website: the browser owns that window).

## V8.0 (Dec 19 2026) - sound first
- Corner notes: red "No speaker found..." (speaker missing) and a calm "No default Microphone in current PC" (microphone missing - fine, voice commands are optional; tap works for everything).
- The app no longer shows "Voice for ...: <voice name>" panels. See the run log (bottom panel) for the voice used.
- `Check_Audio.bat` prints the Windows view of speakers, microphones and sound-driver status at Build_all / Run_All. Run it alone any time. Exit code 0 = speaker OK, 1 = no speaker / Windows Audio stopped, 2 = could not check.
- No sound but a speaker exists? Check Windows volume mixer, the default output device, then the Edge tab is not muted. Edge online voices can answer "synthesis-failed"; the app then uses the next voice by itself (see checklist 64).
- Tests: `cd frontend && npm run test:features` (audio-ready, access-parity, speech-guard must pass).

## V7.3 (Dec 19 2026)
- **Tap to start** stays on the first screen until you go to the order screen. Tap it again to hear the welcome again; the speaker button pauses / un-pauses all narration.
- **Welcome silent?** Look at the top-right panel: "Voice ... did not start (synthesis-failed)" means Edge's online voice did not answer. The text still shows. Check the internet, Edge's Natural voices, and the PC's sound output; the next voice of the language takes over by itself after 15 s.
- **Red flashing "No default Microphone in current PC":** this PC has no microphone, so voice listening is off. Everything else works with taps. Plug one in and it disappears.
- **The recording has no sound:** after a recording ends the app now says so. Usual reasons: the welcome was not playing during the recording (press Tap to start first), or "Share system audio" was not ticked in Edge's share window.
- **Rs 1 test payment:** open "Test with Rs 1 first", scan the QR for Rs 1.00. The hotel presses "Rs 1 received" in Hotel admin when it reaches the bank; the Rs 1 is then deducted from the final bill. Not paid = nothing is deducted.
- **Removed on purpose:** the Back button, the Razorpay TEST line, the "I paid Rs 1" button.
- **Speech system:** never changed in V7.3. Test: `cd frontend && npm run test:features` (the speech-guard tests must pass) - run it in every version before packaging.
