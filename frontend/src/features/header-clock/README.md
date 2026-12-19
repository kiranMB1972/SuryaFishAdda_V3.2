# header-clock (V3.0)

Owner, Dec 11 2026: *"Move the Compass, TimeStamp, Radio panel over to the top. Beside the Home button. Its shivering behaviour is necessary."*

* `App.jsx` now draws `features/clock-compass/ClockCompass.jsx` in the header, right after the Home button, on every CUSTOMER screen (not on staff screens).
  The first screen no longer draws it under the opening-hours pill.
* Beside it: `features/radio-bar/RadioSlot.jsx` - the space where the slim radio bar docks while it plays.
* `header-clock.css`: compact sizes for the one-line header, a short shiver every ~5 s (pauses under the mouse), and the compass needle quivers.
  Transform-only CSS animations; switched off for "reduce motion".
