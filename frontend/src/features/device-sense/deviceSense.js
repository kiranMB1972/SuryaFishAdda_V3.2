// Feature: device-sense (V6.0) - which device opened port 8093: phone, tablet, laptop or desktop PC - and what it can do.
// Builds on V4.2.2 device-note (phone / tablet / pc). No library, no server engine: the browser itself says all of this.
import { describe } from '../device-note/deviceRules.js';

/** Pure: the full picture from plain facts (testable with node). */
export function classify({ ua = '', touchPoints = 0, width = 1280, height = 800, coarse = false, battery = null, uaMobile = false, listen = false, edge = false } = {}) {
  const d = describe(ua, touchPoints);
  let kind = uaMobile ? 'phone' : d.kind;
  // a touch screen with a short side under 600 px and a coarse pointer is a phone even when the browser hides it (desktop-site mode)
  if (kind === 'pc' && coarse && Math.min(width, height) < 600 && touchPoints > 1) kind = 'phone';
  if (kind === 'pc') kind = battery === true ? 'laptop' : battery === false ? 'desktop' : 'pc';
  const handheld = kind === 'phone' || kind === 'tablet';
  return {
    kind, os: d.os, browser: d.browser, handheld,
    // Edge on phones cannot listen (no SpeechRecognition); voice-pick then keeps "Tap to start"
    canListen: !!listen && !(handheld && edge),
    landscape: width >= height,
  };
}

let cached = null;
/** In the browser: read the facts once (battery is filled in later, see watchBattery). */
export function senseDevice() {
  if (cached) return cached;
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return null;
  const mm = (q) => { try { return window.matchMedia(q).matches; } catch (e) { return false; } };
  cached = classify({
    ua: navigator.userAgent, touchPoints: navigator.maxTouchPoints, width: window.innerWidth, height: window.innerHeight,
    coarse: mm('(pointer: coarse)'), uaMobile: !!(navigator.userAgentData && navigator.userAgentData.mobile),
    listen: !!(window.SpeechRecognition || window.webkitSpeechRecognition), edge: /Edg\/|EdgA\/|EdgiOS\//.test(navigator.userAgent),
  });
  return cached;
}

/** Marks <html> with dev-phone / dev-tablet / dev-laptop / dev-desktop / dev-pc, so CSS can size things for the device. */
export function applyDeviceClasses(doc = typeof document !== 'undefined' ? document : null) {
  const d = senseDevice();
  if (!d || !doc) return d;
  const el = doc.documentElement;
  el.classList.remove('dev-phone', 'dev-tablet', 'dev-laptop', 'dev-desktop', 'dev-pc');
  el.classList.add('dev-' + d.kind);
  el.dataset.device = d.kind;
  // a laptop has a battery: that is how a laptop and a desktop PC are told apart (Edge / Chrome only; elsewhere it stays "pc")
  try {
    if (d.kind === 'pc' && navigator.getBattery) navigator.getBattery().then((b) => {
      const laptop = b && (b.charging === false || b.level < 1 || Number.isFinite(b.dischargingTime));
      cached = { ...d, kind: laptop ? 'laptop' : 'desktop' };
      el.classList.remove('dev-pc'); el.classList.add('dev-' + cached.kind); el.dataset.device = cached.kind;
    }).catch(() => {});
  } catch (e) { /* no battery API */ }
  return d;
}
