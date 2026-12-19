// Feature: rec-voice (V3.0) - makes sure the TRANSLATOR'S VOICE is inside the screen recording.
// Owner, Dec 11 2026: "the Record screen + voice button works but no voice of the translator is included; only the typing clicks, low."
// WHY it happened: Edge reads the narration with its own speech engine. That sound is NOT part of a shared TAB's audio (a tab only gives
// the page's own <audio> / Web Audio sounds = the typing clicks). Windows "Entire screen" + "Share system audio" hears EVERYTHING the
// speakers play, the voices included. So V3.0: (1) Edge's share window opens on "Entire screen" with system audio asked for;
// (2) if the person still picks a tab / window (or forgets the tick), the microphone is mixed in, so the voice from the speakers is kept,
// and the tab sound is lifted; (3) a clear notice says what to choose next time. Pure decisions here (tested); Recorder.jsx does the work.

/** What Edge's share window should offer first: the whole screen, with the computer's sound. */
export function displayOptions() {
  return {
    video: { displaySurface: 'monitor', frameRate: { ideal: 30, max: 30 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false, sampleRate: 48000, channelCount: 2 },
    systemAudio: 'include', selfBrowserSurface: 'include', surfaceSwitching: 'include', monitorTypeSurfaces: 'include',
  };
}

/**
 * The mixing plan after the person chose in Edge's share window.
 *   surface      = 'monitor' | 'browser' | 'window' | undefined (old Edge does not say)
 *   displayAudio = the share gave a sound track
 * Returns { useMic, displayGain, micGain, warn } - warn is a word key (null = all good).
 */
export function mixPlan(surface, displayAudio) {
  if (surface === 'monitor' && displayAudio) return { useMic: false, displayGain: 1, micGain: 0, warn: null };   // best case: system sound has the voices
  if (surface === 'monitor') return { useMic: true, displayGain: 0, micGain: 1.4, warn: 'recTickSystem' };       // screen, but "Share system audio" not ticked
  if (surface === undefined && displayAudio) return { useMic: false, displayGain: 1, micGain: 0, warn: null };    // old Edge: trust its sound
  return { useMic: true, displayGain: displayAudio ? 1.6 : 0, micGain: 1.4, warn: 'recTabVoice' };                // a tab / window: its sound has no voices
}

/** True when the plan needs the Web Audio mixer (more than one sound, or a sound that must be made louder). */
export const needsMixer = (plan, hasDisplayAudio, hasMic) => (hasMic && plan.useMic) ? true : (hasDisplayAudio && plan.displayGain !== 1);

/** Microphone settings for picking up the speakers: no echo cancelling (it would remove the very voice we want). */
export const MIC_CONSTRAINTS = { audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } };

/**
 * V8.1: a recording with NO sound track at all (system sound not shared and no microphone to hear the speakers) is a silent movie -
 * the owner's whole purpose of recording is the sound. Returns true when the share must be given up and the person told what to switch on.
 */
export const wouldBeSilent = (hasDisplayAudio, hasMic) => !hasDisplayAudio && !hasMic;
export const SILENT_SHARE_TEXT = 'Not recorded: "Share with system audio" was OFF, so the video would have no sound. Press Record again and switch ON "Share with system audio" (Entire screen) before pressing Share.';

/**
 * V8.2: the narration voices are NOT part of a shared tab's or window's sound (only an "Entire screen" + "Share with system audio" share carries them, or a microphone
 * that hears the speakers). With no microphone, a tab / window share gives a video with clicks only - so it is refused at once, with the exact steps.
 * surface = 'monitor' | 'browser' | 'window' | undefined (older browsers do not say: trusted).
 */
export const voicesMissing = (surface, hasMic) => !hasMic && (surface === 'browser' || surface === 'window');
export const NO_VOICES_TEXT = 'Not recorded: a browser tab or window cannot carry the narration voices. Press Record again, choose "Entire screen" and switch ON "Share with system audio", then Share.';
