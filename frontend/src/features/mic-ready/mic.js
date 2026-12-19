// Feature: mic-ready (V2.1) - the microphone should never "flash" a question in the middle of an order.
// A web page can NOT switch the browser's permission question off by itself. The real switch is done outside the page, by Run_All.bat:
//   (1) scripts/Edge_Mic_Allow.ps1 writes the Edge policy "AudioCaptureAllowedUrls" for this app's address (no admin rights needed), and
//   (2) V2.4: the Edge launcher gives the app's own Edge profile the microphone permission for this address (the old flag
//       --use-fake-ui-for-media-stream was removed: Edge showed an 'unsupported command-line flag' warning bar).
// This file is the last safety net: if Edge still wants to ask, it asks ONCE, on the very first tap (not while ordering), and the
// answer is remembered by Edge. It never records anything: the stream is closed at once.
let tried = false;
export function primeMic() {
  if (tried) return;
  tried = true;
  try {
    const md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) return;
    md.getUserMedia({ audio: true }).then((s) => { s.getTracks().forEach((t) => t.stop()); }).catch(() => { /* blocked or no microphone: voice ordering says so itself */ });
  } catch (e) { /* old browser */ }
}

/** Calls primeMic() on the first tap / key anywhere. */
export function primeMicOnFirstGesture() {
  const once = () => { window.removeEventListener('pointerdown', once, true); window.removeEventListener('keydown', once, true); primeMic(); };
  window.addEventListener('pointerdown', once, true);
  window.addEventListener('keydown', once, true);
  return () => { window.removeEventListener('pointerdown', once, true); window.removeEventListener('keydown', once, true); };
}
