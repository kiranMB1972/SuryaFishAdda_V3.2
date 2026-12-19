# radio-air (V3.1)
Owner, Dec 11 2026: AIR (All India Radio) as an optional choice with a state sub-option (Karnataka: Mysuru, Bengaluru ...; other states admin-configurable); a free YouTube songs player per language; no repeated "SomaFM ..." stations; Deutsche Welle in International.
* `words.js` - the radio bar words (AIR, YouTube songs, AIR state) in 13 languages.
* `AirAdminTab.jsx` - Admin tab "AIR & songs": per state `Name | stream address`, "Find from the directory", and YouTube links per language.
* The radio bar itself (`features/devotional-radio/DevotionalRadio.jsx`) shows the two new choices and the state box; the choice is remembered (`radio-bar/store.js airState`).
* Server: `v30/radiodial` (see its README, "V3.1 additions").

## V6.0 - AIR Chennai
Tamil Nadu (button: **Chennai**) is always in the AIR state box beside Karnataka (`AirSongsRules.ALWAYS_SHOWN`). Its stations come from the free directory by city ("chennai"), and the admin can still add more.
