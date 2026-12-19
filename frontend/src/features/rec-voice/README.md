# rec-voice (V3.0)

Owner, Dec 11 2026: *"The Screen recording button works but no voice of the translator is included. Only the typing clicks are heard, low. The translator voice should be heard along with the video recording."*

**Why it happened:** Edge speaks the narration with its own speech engine. That sound is never part of a shared **tab's** audio; a tab only gives the page's own sounds (the typing clicks). Windows **Entire screen + Share system audio** records everything the speakers play, the voices included.

**What V3.0 does** (`plan.js`, used by `components/Recorder.jsx`):
| The customer chose | Recording gets | Notice |
|---|---|---|
| Entire screen + system audio (Edge's window now opens on this) | the system sound as it is | none |
| Entire screen, tick forgotten | microphone (hears the speakers) | "tick Share system audio" |
| a tab / a window | tab sound lifted x1.6 + microphone mixed in (Web Audio) | "choose Entire screen for the clearest voice" |
Also: a warning before recording when the narration is muted. Unchanged: MP4 H.264 + AAC 48 kHz 192 kbit/s, 30 fps, "Save where?".
The page log gets one line per recording: `recorder surface ..., system sound ..., microphone ..., mixer ...`. Tests: `plan.test.mjs`.

**Where it is saved:** MP4 via the "Save as" window (starts in Videos) - see `../rec-saved-hint/README.md`.


V7.3: `silence.js` measures the recording's own sound track; a recording of 5 s or more with no sound at all raises a warning (nothing was playing / Share system audio off). `silence.test.mjs`.
