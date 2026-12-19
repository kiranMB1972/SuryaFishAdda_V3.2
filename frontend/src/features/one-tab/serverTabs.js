// Feature: one-tab, V6.0 part - ONE live Surya Fish Adda tab on this PC in ANY browser (Chrome, normal Edge, the app's Edge profile).
// The page sends a tiny heartbeat to the server every 3 s; the server (v6/tabs) answers stay / yield / stopped / off. Pure rules here.
export const BEAT_MS = 3000;
/** The server's answer -> what this tab does. 'off' = this device is not tracked (phones, Render): stop beating, carry on normally. */
export function decideServer(resp) {
  const a = resp && resp.action;
  return a === 'yield' || a === 'stopped' || a === 'off' ? a : 'stay';
}
/** What the device is, in a few words for the server log (no personal data). */
export function deviceWords(d) { return d ? [d.kind, d.os, d.browser].filter(Boolean).join(' / ') : ''; }
