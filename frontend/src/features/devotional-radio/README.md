# devotional-radio (V2.4)

The morning devotional radio (owner: "like the Suprabhatam South Indians play every morning"), beside the clock on the first screen.
* `RadioButton.jsx` - the round ON / OFF icon (quick stop). `DevotionalRadio.jsx` - the floating player card (in `App.jsx`, so songs carry on into the order screen).
* `youtube.js` - loads YouTube's OFFICIAL IFrame API only when the radio is first switched on. YouTube's rules are kept: the player is
  visible (200 x 200), nothing is downloaded, no audio-only trick. Picture / sound quality is YouTube's own choice.
* Sound rules (`features/sound-conductor`): narration -> the song dips to ~10 %, rests 1.5 s after, rises over 2 s; customer's microphone ->
  pause; Esc / mute -> back at once; watchdog if old Edge never reports "finished". Language change -> the current song finishes first.
  Morning 6-9 AM -> on by itself at the first tap, unless switched off today. Staff screens -> always off. No internet -> off with a spoken notice.
* Server: `v24/radio` - `GET /api/v24/radio?lang=` (what to play: live stations first), admin `GET/PUT /api/admin/v24/radio[/{lang}]`, `POST .../{lang}/search`.
  Search words: "Holy devotional songs in <language>", at most once a day per language (YouTube Data API key `YOUTUBE_API_KEY`).
* Admin tab "Radio" (`RadioAdminTab.jsx`): paste links per language, tick found songs. Links first, then ticked; nothing chosen = found songs play.

### V2.4 radio microservice upgrade - LIVE radio (owner, Dec 10 2026: "use any free tool for a live radio of morning holy songs")
* **Live first**: devotional stations from **Radio Browser** (https://www.radio-browser.info), a free, open, community directory of internet radio - no key, no account, no new server or port. Java (`v24/radio`: `RadioRules.livePaths / pickStations`, `MiniJson`, `RadioService.findLive`) looks them up at most once a day per language (DNS server list `all.api.radio-browser.info`, fallback de1 / nl1 / at1 / fi1, User-Agent `SuryaFishAdda/2.4`) and keeps up to 4 per language in `app_setting` (`radio.live.<lang>`). Only online, MP3 / AAC, non-HLS, SSL-clean stations (old Edge plays them); https first, then the most voted.
* The browser plays the station **sound only** with its own `<audio>` element (`features/devotional-radio/engines.js createLiveEngine`): a station that does not start in 10 s or breaks is skipped; when all fail the radio switches off with a spoken notice. Each start is reported once a day to the directory's click counter (`POST /api/v24/radio/played/{id}`), as the directory asks.
* **YouTube second** (`createYouTubeEngine`): admin's links + ticked search results, YouTube's visible player. When both exist the card has a LIVE / YT switch (remembered).
* Same sound rules for both engines (dip to 10 % under narration, pause for the microphone). Language change: LIVE switches at once (a live station has no "end of song"); YouTube still finishes the song first.
* Admin > Radio: "Find live stations now", the live stations found (with a listen link), and the links box also takes a station's own stream address (https://...mp3 / aac).
* Kong: nothing to change - the radio's calls are ordinary `/api/...` calls; the sound goes from the station straight to the browser (never through the app, so no load on the hotel PC). If the site is ever served over https, http-only stations would be blocked by the browser: the picker already prefers https stations.
* Spring AI was not needed for this; it stays optional (keeps the project lean).

**V3.0:** the player card became the slim radio bar - see `features/radio-bar` (dock / float / mute / station list / channel groups). `engines.js` live engine has `playAt(k)` and `index()`; `RadioButton` shows MUTE in red while the radio is muted.
