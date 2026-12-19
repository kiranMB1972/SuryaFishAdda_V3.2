// Feature: rec-voice (V7.3) - tells the person when a finished recording has NO SOUND at all.
// The owner's recording had an audio track that was completely silent (-91 dB): the app itself had not spoken, but nothing said so.
// loudness(samples) is pure; watchSilence(stream) listens to the recording's own audio track while it is made.
/** Largest swing in one block of time-domain bytes (128 = silence). 0 = flat, 1 = full scale. */
export function loudness(bytes) {
  let peak = 0;
  for (let i = 0; i < bytes.length; i++) { const d = Math.abs(bytes[i] - 128) / 128; if (d > peak) peak = d; }
  return peak;
}
export const SILENT_BELOW = 0.004;                // about -48 dB
/** true when a recording of this length with this loudest peak had no sound worth keeping */
export const wasSilent = (peak, seconds) => seconds >= 5 && peak < SILENT_BELOW;

/** Starts measuring the audio tracks of `stream`; stop() returns the loudest peak seen (null when it could not measure). */
export function watchSilence(stream, env) {
  try {
    const AC = (env && env.AudioContext) || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
    if (!AC || !stream || !stream.getAudioTracks().length) return { stop: () => null };
    const ctx = new AC(); if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    const an = ctx.createAnalyser(); an.fftSize = 1024;
    ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(an);
    const buf = new Uint8Array(an.fftSize); let peak = 0;
    const id = setInterval(() => { an.getByteTimeDomainData(buf); const l = loudness(buf); if (l > peak) peak = l; }, 250);
    return { stop: () => { clearInterval(id); try { ctx.close(); } catch (e) { /* closed */ } return peak; } };
  } catch (e) { return { stop: () => null }; }
}
