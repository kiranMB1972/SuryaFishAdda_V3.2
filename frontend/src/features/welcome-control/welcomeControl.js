// Feature: welcome-control - stopping the welcome speech on the first screen. Pure rules (testable).

/** Double-clicking the language that is ALREADY selected stops its welcome. Double-clicking another language only selects it. */
export function isStopGesture(clickedLang, selectedLang) { return clickedLang === selectedLang; }

/** The speaker icon beside "Choose your language": stop while playing, replay when silent. */
export function speakerAction(playing) { return playing ? 'stop' : 'replay'; }
