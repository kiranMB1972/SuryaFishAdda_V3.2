// Feature: voice-pick V6.1 - the REAL loudness of the microphone, so the orb's bars move with your voice the moment you speak
// (before any word is understood). One tiny analyser, ~20 updates a second, only while listening and the tab is visible.
export function startMicLevel(onLevel) {
  let stream = null, ctx = null, raf = 0, stopped = false, last = 0;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return () => {};
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((s) => {
    if (stopped) { s.getTracks().forEach((t) => t.stop()); return; }
    stream = s;
    const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
    const an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(s).connect(an);
    const buf = new Uint8Array(an.fftSize);
    const loop = (now) => {
      if (stopped) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 50) return; last = now;
      an.getByteTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
      onLevel(Math.min(1, Math.sqrt(sum / buf.length) * 6));            // 0 = silence, 1 = loud voice
    };
    raf = requestAnimationFrame(loop);
  }).catch(() => {});
  return () => { stopped = true; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach((t) => t.stop()); if (ctx) { try { ctx.close(); } catch (e) { /* closed */ } } onLevel(0); };
}
/** Pure: is somebody talking? (a little above the room's hum) */
export const talkingLevel = (lvl) => lvl > 0.12;
