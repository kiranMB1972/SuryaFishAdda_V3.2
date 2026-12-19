# Developer Instructions V2.0
(Tables, schema and the insert / update / delete / view database scripts stay in `DeveloperInstructions.pdf` and `docs/sql/` - V2.0 added **no tables**.)

## Build and run
| Step | How |
|---|---|
| Build + all Java tests | `Build_all.bat` (needs Java 21; Maven wrapper is included) |
| Run | `Run_All.bat` -> http://localhost:8093/ in ONE fresh Edge window |
| Stop | any key in the Run window, or `StopApplication.bat` |
| Client package | `Build_all.bat release` |
| Change the React code | `cd frontend`, `npm install`, `npm run build` (writes into `src/main/resources/static`; **commit the built files**, the client PC has no Node) |
| Front-end unit tests | `cd frontend`, `npm run test:features` (Node 20+, no extra libraries) |

## Tests (what covers what)
| Area | Java (`src/test/java/.../v2/`) | Front end (`frontend/src/features/`) |
|---|---|---|
| narration | `NarrationComposerTest` | `narration/narrator.test.mjs` |
| keyboard / name input | `KeyboardLayoutsTest` | `name-input/translit.test.mjs` (uses the Java JSON fixtures) |
| aquarium | `CreatureFactoryTest` | `aquarium/aquarium.test.mjs` (world model + performance governor) |
| launcher | `EdgeOpenRulesTest` | `edge-handoff/handoff.test.mjs` |
| process log | `ProcessLogTest`, `ErrorFileTest`, `KongLogParserTest`, `LogTailTest`, `CallRulesTest` | `process-log/view.test.mjs` |
| speak button / confetti / esc-twice / welcome | - | `dragMath`, `confetti`, `doubleEsc`, `welcomeControl` tests |

**Refreshing the keyboard fixtures** after changing `KeyboardLayouts.java`: write the layout of `kn ta te ml hi ur es` as JSON into `features/name-input/fixtures/` (same shape as the endpoint) and rerun `npm run test:features`.

## Debugging recipes
* *Something failed*: open `Run Anomolies\Errors.log` (V2.2; failures only), `Exceptions.log` for the stack trace. The line says which process (`R`, `KONG`, `CAMEL`, `AI`, `JAVA`), the action, how long it took and the cause.
* *What led up to it*: `findstr "PROCESS \[" logs\suryafishadda.log` - everything is logged, routine lines included.
* *A V2.0 endpoint*: `curl http://localhost:8093/api/v2/aquarium?lang=en` (public; only `/api/admin/*` needs the login).
* *A Camel route is slow*: look for `route.slow` (WARN, 500 ms or more) with the route name.
* *Kong*: lines `gateway.request` (every request), `gateway.rate-limited` (429), `gateway.upstream-error` (5xx), `gateway.cannot-reach-app`.
* *Voice*: the Admin / customer notice "Voice for <language>: <name>" tells which Edge voice speaks.

## Rules from the owner (keep them)
* Edge only. Old PCs, old Edge: no new browser API without a fallback (the aquarium uses plain canvas 2D, the confetti plain CSS).
* Never change a working screen or logic except where the request says so; extra features go in their own folder.
* Performance first: decoration must never slow ordering. Everything is offline-first (no CDN, no web fonts).
* Notices only through the top-right panels. Every notice is also spoken.
* Do not zip a release before the owner confirms.


## V2.1 additions
Java: `v21/bulkpay` (BulkRules, UpiCheckRules, PaymentSmsRules, UpiCheckService, PaymentStatusService, BulkPayController: /api/v21/upi, /api/v21/upi/test-claim, /api/v21/pay/{key}/failed, /api/admin/v21/upi/vpa|verified, /api/admin/v21/pay/{date}/{token}/not-received) and `v21/noticepolicy` (GET /api/v21/notice-policy). Hook-ups in old files are marked `V2.1`. Front end: see each `frontend/src/features/*/README.md` (bulk-order, bulk-pay, glass-menu, glide-scroll, home-layout, lang-launch, mic-ready, notice-policy, title-3d, typewriter). Twilio: TWILIO_SID / TWILIO_TOKEN / TWILIO_FROM in %USERPROFILE%\SuryaFishAdda\secrets.properties. The app cannot see the bank: the hotel confirms the Rs 1 and payments in Admin > UPI check / Counter (Mark paid, Not received), or use Razorpay for automatic confirmation.

## V2.4 (Dec 10 2026)
New Java packages: `v24/intlmore` (Italian, Portuguese), `v24/radio` (devotional radio: `GET /api/v24/radio`, admin `/api/admin/v24/radio`), `v24/complaint` (`GET /api/admin/v24/complaint`).
New React features: `intl-pick`, `lang-sticker`, `closed-lock`, `clock-compass`, `devotional-radio`, `sound-conductor`, `complaint-log`; aquarium gained `species.js` and `reef.js`. `intl-links` was removed (replaced by `intl-pick`).
New secret (optional): `YOUTUBE_API_KEY` (HELPME has the steps). No new tables or columns; radio settings live in `app_setting` (`radio.*`, see `docs/sql/05_view.sql`).
Scalability review: `docs/ARCHITECTURE_V2.md` (end).


## V3.0 settings (existing `app_setting` table - no new table)
| setting_key | value | written by |
|---|---|---|
| `pronounce.en` / `pronounce.es` / `pronounce.fr` / `pronounce.it` / `pronounce.pt` | one `word = sounds like` per line (max 990 characters) | Admin > Pronunciation |

View / reset (MySQL or H2):
```sql
SELECT setting_key, setting_value, updated_by, updated_at FROM app_setting WHERE setting_key LIKE 'pronounce.%';
DELETE FROM app_setting WHERE setting_key = 'pronounce.en';   -- back to the built-in rules
```
The radio channel lists of V3.0 (`All stations`, `International`) are kept in memory only (looked up again after a restart, once a day).

## V3.0 addendum (Dec 11, later)
* Recordings: MP4, saved through Edge's "Save as" window (starts in Videos) into the folder the person picks; Downloads folder in browsers without that window; a hint bubble under "Record screen + voice" appears only after a successful save (`features/rec-saved-hint`).
* First Hotel admin login: user ID `admin`, password `admin123` (made once on the first run; `fishadda.seed.admin-password` / `FISHADDA_ADMIN_PASSWORD`); change it on Hotel admin > Admin logins.
* Logging reference (where each log is, what to search for, V3.0 log words): last pages of `DeveloperInstructions.pdf`, section "Logging".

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
