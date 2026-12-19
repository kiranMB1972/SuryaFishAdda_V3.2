// Feature: mic-ready (V7.3) - is there a microphone on this PC at all?
// The owner's PC has no microphone: the mic button stayed dead with no word of why. This looks at the PC's own device list (no permission is
// needed to COUNT the devices; nothing is recorded) and tells the page: 'yes' | 'none' | 'unknown'. Pure rules + one small watcher.
export const NO_MIC_TEXT = 'No default Microphone in current PC';

/** devices = navigator.mediaDevices.enumerateDevices() result (or null when it could not be asked). */
export function micState(devices) {
  if (!Array.isArray(devices)) return 'unknown';
  return devices.some((d) => d && d.kind === 'audioinput') ? 'yes' : 'none';
}

/** Calls onChange('yes'|'none'|'unknown') now and whenever a microphone is plugged in or removed. Returns stop(). `md` is injectable for tests. */
export function watchMic(onChange, md) {
  const m = md || (typeof navigator !== 'undefined' ? navigator.mediaDevices : null);
  if (!m || !m.enumerateDevices) { onChange('unknown'); return () => {}; }
  let last = null, dead = false;
  const look = () => m.enumerateDevices().then((d) => micState(d)).catch(() => 'unknown').then((s) => { if (!dead && s !== last) { last = s; onChange(s); } });
  look();
  if (m.addEventListener) m.addEventListener('devicechange', look);
  return () => { dead = true; if (m.removeEventListener) m.removeEventListener('devicechange', look); };
}
