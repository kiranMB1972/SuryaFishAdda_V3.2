import React, { useEffect, useRef, useState } from 'react';
import { info as note, warn, error as fail, dismiss, setRecording } from '../lib/notify.js';
import { displayOptions, mixPlan, needsMixer, MIC_CONSTRAINTS, wouldBeSilent, SILENT_SHARE_TEXT, voicesMissing, NO_VOICES_TEXT } from '../features/rec-voice/plan.js';   // V3.0: the translator's voice in the recording
import '../features/rec-saved-hint/rec-saved-hint.css';                                              // V3.0: "where was it saved" hint
import { watchSilence, wasSilent } from '../features/rec-voice/silence.js';                          // V7.3: tell when the recording has no sound
import { isMuted } from '../features/narration-mute/state.js';                                         // V3.0: warn when the voice is muted

/**
 * V1.2 screen + voice recorder ("snip" to MP4) for the customer's safe keeping, in every language.
 * Quality matched to the owner's sample: H.264 video 30 fps ~8 Mbit/s + AAC 48 kHz stereo 192 kbit/s.
 * The voices come from the PC speakers, so Edge must share "Entire screen" with "Share system audio" ticked.
 * When the recording stops, a "Save as" window asks WHERE to keep it (Edge); older browsers download it instead.
 * V3.0 (owner, Dec 11 2026: "no voice of the translator in the video"): Edge's speech voices are never part of a shared TAB's sound.
 * The share window now opens on "Entire screen" + system audio; if a tab / window is still chosen, the microphone is mixed in
 * (it hears the voice from the speakers) and the tab sound is lifted. See features/rec-voice.
 */
const log = (k, a, d) => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k, a, d } })); } catch (e) { /* never */ } };
const TYPES = [
  'video/mp4;codecs=avc1.640028,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm',
];

const supported = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.MediaRecorder);

export default function Recorder({ L }) {
  const [rec, setRec] = useState(null);         // { recorder, stream, started }
  const [secs, setSecs] = useState(0);
  const chunks = useRef([]);
  const [hint, setHint] = useState('');          // V3.0: shown over the button only after a successful save
  const hintTimer = useRef(0);
  const showHint = (text) => { setHint(text); clearTimeout(hintTimer.current); hintTimer.current = setTimeout(() => setHint(''), 20000); };
  useEffect(() => () => clearTimeout(hintTimer.current), []);

  useEffect(() => {
    if (!rec) return undefined;
    const id = setInterval(() => setSecs(Math.round((Date.now() - rec.started) / 1000)), 1000);
    return () => clearInterval(id);
  }, [rec]);

  const start = async () => {
    if (!supported()) { warn(L('recUnsupported')); return; }
    setHint('');
    // V7.1: the hint is shown (silently - it used to be SPOKEN, and the microphone and the recording heard it) only while the share window is open;
    // it is removed the moment the person has chosen, so it is never in the video.
    const hintId = note(L('recHint'), 60000, { silent: true });
    const mutedId = isMuted() ? warn(L('recMuted'), 60000, { silent: true }) : null;   // V3.0: a muted voice cannot be recorded
    const hide = () => { if (hintId != null) dismiss(hintId); if (mutedId != null) dismiss(mutedId); };
    let screen;
    try { screen = await navigator.mediaDevices.getDisplayMedia(displayOptions()); hide(); }
    catch (e) {
      hide();                                                                         // Cancel pressed - or a very old Edge that refuses the new hints
      if (e && e.name === 'TypeError') { try { screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }); } catch (x) { return; } }
      else return;
    }
    const vTrack = screen.getVideoTracks()[0];
    const surface = vTrack && vTrack.getSettings ? vTrack.getSettings().displaySurface : undefined;
    const dAudio = screen.getAudioTracks();
    const plan = mixPlan(surface, dAudio.length > 0);
    let mic = null;
    if (plan.useMic && navigator.mediaDevices.getUserMedia) { try { mic = await navigator.mediaDevices.getUserMedia(MIC_CONSTRAINTS); } catch (e) { mic = null; } }
    if (voicesMissing(surface, !!mic)) {                                           // V8.2: tab / window share = no narration voices -> say so, do not save a voiceless video
      screen.getTracks().forEach((t) => t.stop());
      warn(NO_VOICES_TEXT, 20000, { lang: 'en', silent: true });
      return;
    }
    if (wouldBeSilent(dAudio.length > 0, !!mic)) {                                  // V8.1: never save a silent movie - say what to switch on, at once
      screen.getTracks().forEach((t) => t.stop());
      warn(SILENT_SHARE_TEXT, 20000, { lang: 'en', silent: true });
      return;
    }
    let ctx = null, tracks = [vTrack];
    if (needsMixer(plan, dAudio.length > 0, !!mic)) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC({ sampleRate: 48000 });
        if (ctx.state === 'suspended') ctx.resume();
        const dest = ctx.createMediaStreamDestination();
        const feed = (stream, gain) => { if (!stream || gain <= 0) return; const g = ctx.createGain(); g.gain.value = gain; ctx.createMediaStreamSource(stream).connect(g); g.connect(dest); };
        if (dAudio.length) feed(new MediaStream(dAudio), plan.displayGain);
        if (mic) feed(mic, plan.micGain);
        tracks = tracks.concat(dest.stream.getAudioTracks());
      } catch (e) { ctx = null; tracks = [vTrack].concat(dAudio.length ? dAudio : mic ? mic.getAudioTracks() : []); }
    } else tracks = tracks.concat(dAudio.length ? dAudio : mic ? mic.getAudioTracks() : []);
    const stream = new MediaStream(tracks);
    const hasAudio = stream.getAudioTracks().length > 0;
    log('i', 'recorder', 'surface ' + (surface || 'unknown') + ', system sound ' + (dAudio.length ? 'yes' : 'no') + ', microphone ' + (mic ? 'yes' : 'no') + ', mixer ' + (ctx ? 'yes' : 'no'));
    if (plan.warn && hasAudio) warn(L(plan.warn), 15000);
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '';
    const cleanup = () => { setRecording(false); try { window.dispatchEvent(new CustomEvent('fishadda:recording', { detail: false })); } catch (x) { /* never */ } screen.getTracks().forEach((t) => t.stop()); if (mic) mic.getTracks().forEach((t) => t.stop()); if (ctx) { try { ctx.close(); } catch (e) { /* gone */ } } };
    let recorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8000000, audioBitsPerSecond: 192000 });
    } catch (e) { cleanup(); fail(L('recFailed')); return; }
    chunks.current = [];
    const meter = hasAudio ? watchSilence(stream) : null;                          // V7.3
    const t0 = Date.now();
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.current.push(ev.data); };
    recorder.onstop = () => {
      cleanup();
      // V7.3: a recording whose sound track is empty is reported at once, with the real reason (the app was silent, or "Share system audio" was off)
      const peak = meter ? meter.stop() : null;
      if (hasAudio && peak != null && wasSilent(peak, (Date.now() - t0) / 1000))
        warn('The video has NO SOUND: nothing was playing on this PC while recording. Press "Tap to start" on the first screen (or un-mute the speaker button) so the welcome speaks, and keep "Share system audio" ticked.', 20000, { lang: 'en' });
      save(recorder.mimeType || mimeType, hasAudio);
    };
    vTrack.addEventListener('ended', () => { if (recorder.state !== 'inactive') recorder.stop(); });   // Edge "Stop sharing"
    recorder.start(1000);
    setRecording(true); try { window.dispatchEvent(new CustomEvent('fishadda:recording', { detail: true })); } catch (x) { /* never */ }   // V7.1: quiet notices, the voice host rests
    setSecs(0);
    setRec({ recorder, stream, started: Date.now(), cleanup });
  };

  const stop = () => {
    if (!rec) return;
    if (rec.recorder.state !== 'inactive') rec.recorder.stop(); else if (rec.cleanup) rec.cleanup();
  };

  const save = async (mime, hasAudio) => {
    setRec(null);
    const isMp4 = /mp4/.test(mime);
    const blob = new Blob(chunks.current, { type: isMp4 ? 'video/mp4' : 'video/webm' });
    chunks.current = [];
    const stamp = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const name = 'SuryaFishAdda_' + stamp.getFullYear() + '-' + p(stamp.getMonth() + 1) + '-' + p(stamp.getDate()) + '_' + p(stamp.getHours()) + p(stamp.getMinutes()) + p(stamp.getSeconds()) + (isMp4 ? '.mp4' : '.webm');
    let where = 'recWhereDl', shown = name;
    // V7.1: "Recording could not start" appeared AFTER a recording had stopped. Edge's own "Stop sharing" bar ends the recording without a click on this
    // page, and the "Save where?" window (showSaveFilePicker) then refuses to open (no user action) - the error was shown with the wrong words and the
    // video was lost. Now: only a cancelled Save window stops quietly; any other refusal falls back to the normal download (Downloads folder).
    const download = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    };
    try {
      let picked = false;
      if (window.showSaveFilePicker) {                      // "Save where?" (Edge / Chrome on a computer)
        try {
          const handle = await window.showSaveFilePicker({ suggestedName: name, startIn: 'videos', types: [{ description: isMp4 ? 'MP4 video' : 'WebM video', accept: isMp4 ? { 'video/mp4': ['.mp4'] } : { 'video/webm': ['.webm'] } }] });
          const w = await handle.createWritable();
          await w.write(blob);
          await w.close();
          where = 'recWhere'; shown = handle.name || name; picked = true;
        } catch (pe) {
          if (pe && pe.name === 'AbortError') return;       // the person closed the Save window
          log('w', 'recorder', 'Save window refused (' + (pe && pe.name) + ') - saving to Downloads instead');
        }
      }
      if (!picked) download();
      note(L('recSaved'));
      showHint(L(where, { name: shown }).replace('MP4', isMp4 ? 'MP4' : 'WebM'));                  // only here: the recording was saved
      log('i', 'recorder', 'saved ' + shown + (where === 'recWhere' ? ' (folder chosen in Save as)' : ' (Downloads)') + ', ' + Math.round(blob.size / 1024) + ' KB');
      if (!hasAudio) warn(L('recNoAudio'), 15000);
    } catch (e) {
      if (e && e.name === 'AbortError') return;             // the person closed the Save window
      fail(L('recFailed'));
    }
  };

  const mm = Math.floor(secs / 60), ss = secs % 60;
  const button = rec ? (
    <button className="rec-btn on" onClick={stop} title={L('recStop')}>
      <span className="rec-dot" aria-hidden="true" />{L('recRecording')} {mm}:{String(ss).padStart(2, '0')} · {L('recStop')}
    </button>
  ) : (
    <button className="rec-btn" onClick={start} title={L('rec')}>
      <span className="rec-dot" aria-hidden="true" />{L('rec')}
    </button>
  );
  return (
    <span className="rec-wrap">
      {button}
      {hint && !rec && <span className="rec-hint" role="status" onClick={() => setHint('')}>{hint}</span>}
    </span>
  );
}
