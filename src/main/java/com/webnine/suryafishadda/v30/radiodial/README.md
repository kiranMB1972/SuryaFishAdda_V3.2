# v30/radiodial - radio channels (V3.0)

Owner, Dec 11 2026: *"Add more and all possible online/web radio channels for all languages, including international voices too."*

| Group | Where the list comes from | Size |
|---|---|---|
| `dev` Devotional (default) | unchanged V2.4 radio: `GET /api/v24/radio?lang=` (admin links, live devotional stations, YouTube) | up to 4 live + YouTube |
| `all` All stations | `GET /api/v30/radio/channels?lang=kn&group=all` - the most liked working stations of that language | up to 20 |
| `world` International | `GET /api/v30/radio/channels?lang=en&group=world` - 2 stations each of 16 world languages, titled "Language · Station" | up to 32 |

* Source: Radio Browser (free, no key). Java only asks the directory; the sound goes from the station straight to the browser.
* Asynchronous (`CompletableFuture`): the request thread is not held; two customers asking together share one lookup; 14 s limit.
* Kept in memory for the day (no new tables). Directory down -> yesterday's list, never an error to the customer.
* Logs: `PROCESS [JAVA] radio.dial ...` in `logs/suryafishadda.log` (+ SLF4J `RadioDialService`).
* Rules (pure, tested): `RadioDialRules` -> `src/test/java/.../v30/radiodial/RadioDialRulesTest.java`.
* Front end: `frontend/src/features/radio-bar/`.

## V3.1 additions (Dec 11 2026)
* **One station per brand and country** (`RadioRules.brand` / `pickStations`): several "SomaFM ..." (same first word, same country) collapse to the best liked one; "Radio" / "FM" alone are not a brand (the next word counts). Applies to Devotional (live), All stations and International. AIR keeps every station of its family.
* **International**: **Voice of Germany . Deutsche Welle** is pinned first (`featuredPath`); no brand twice across languages (max 36).
* **AIR** (`group=air&state=Karnataka`, `AirSongsRules`): All India Radio state by state. Karnataka (AIR Mysuru, Bengaluru, Dharwad ...) is looked up in the directory (cached for the day) and merged with the admin's own stations; every other state shows ONLY what the admin saved (Admin > **AIR & songs**: `Name | stream address`, 12 per state, key `radio.air.<state>`). `GET /api/v30/radio/air/states` = Karnataka + states with stations. The admin's list is never cached, so a change shows at once. Optional: the group is one more choice beside Devotional / All stations / International.
* **YouTube songs** (`group=songs`, `AirSongsStore`): free, through YouTube's own embedded player (its video shows, as YouTube requires). Admin's pasted links per language (`radio.songs.<lang>`) plus, only when a free `YOUTUBE_API_KEY` is set, the search "<Language> songs" once a day (`radio.sfound.<lang>`). No key = only the admin's links.
* Admin endpoints (`AirSongsAdminController`): `GET/PUT /api/admin/v30/radio/air[/{state}]`, `POST .../air/{state}/find`, `GET/PUT /api/admin/v30/radio/songs[/{lang}]`.
* Tests: `RadioDialRulesTest` (+3: brand rule, Deutsche Welle pinned, no repeated brand), `AirSongsRulesTest` (5).

* V3.1 fix: AIR also found by CITY in the name (not only the directory state), retry while the directory is slow, and specific "no AIR stations" / "no YouTube songs" messages (`radioNoAir`, `radioNoSongs`). Test: `AirSongsRulesTest.stateIsToldByTheCity`.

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
