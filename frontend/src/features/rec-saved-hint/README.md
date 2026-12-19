# rec-saved-hint (V3.0)
Owner, Dec 11 2026: *"Update the documents with the location the recordings are stored. Show the hint over the Record Screen+voice button, only after the recording was completed successfully. Store it as MP4."*

**Where a recording goes:** the browser never tells a page the full folder path, so the app does what is honest and useful:
* Edge opens its **"Save as"** window (starting in the **Videos** folder). The recording is saved in the folder the person picks, as `SuryaFishAdda_YYYY-MM-DD_HHMMSS.mp4`.
* Very old browsers without that window download it into the **Downloads** folder.
* Format: **MP4** (H.264 video + AAC sound, 30 fps). If a very old Edge cannot make MP4, it saves WebM and the hint says "WebM".

**The hint** (`components/Recorder.jsx`, words in `words.js`, 13 languages; Tulu/Konkani/Sanskrit borrow Kannada/Hindi): a small bubble under the button with the saved file name and folder. It appears **only after a successful save** (not when the Save window is cancelled, not on failure), disappears after 20 s or on a tap, and is cleared when a new recording starts. The page log gets `recorder saved <name> (...)`. Tests: `words.test.mjs`.
