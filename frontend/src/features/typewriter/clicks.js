// Feature: typewriter - a very soft typewriter "clicketty clack", made with the Web Audio API (no sound files, nothing to download).
// Quiet on purpose: it sits UNDER the narrator's voice. If audio is not available the text simply types in silence.
let ctx = null, noise = null, broken = false;

function ensure() {
  if (broken) return false;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { broken = true; return false; }
      ctx = new AC();
      const n = Math.floor(ctx.sampleRate * 0.03), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);      // a 30 ms decaying burst = one key strike
      noise = buf;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  } catch (e) { broken = true; return false; }
}

/** kind: 'key' (soft tick), 'space' (a duller bar), 'return' (the carriage "clack" at the start of a new line). */
export function tick(kind) {
  if (kind === 'none' || !ensure()) return;
  try {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise;
    band.type = 'bandpass';
    band.frequency.value = kind === 'return' ? 900 : kind === 'space' ? 1100 : 2000 + Math.random() * 700;
    band.Q.value = 0.8;
    g.gain.value = kind === 'return' ? 0.09 : kind === 'space' ? 0.035 : 0.022;                 // very soft
    src.connect(band); band.connect(g); g.connect(ctx.destination);
    src.start();
  } catch (e) { /* never break the screen for a click */ }
}
