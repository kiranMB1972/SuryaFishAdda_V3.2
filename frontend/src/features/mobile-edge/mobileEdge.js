// Feature: mobile-edge (V4, Dec 15 2026) - phones open Surya Fish Adda in Microsoft Edge.
// Plain logic only (no React, no window), so the node tests run without a browser.
//
// What a web page CAN do: show one button that hands the same address to the Edge app (Android: an intent:// link with the Edge
// package; iPhone: the microsoft-edge-https:// link). When Edge is not installed, Android goes on to the Play Store page of Edge.
// What a web page can NOT do: install an app by itself, or force WhatsApp / Chrome to open a link in another browser without a tap.

export const EDGE_ANDROID_PACKAGE = 'com.microsoft.emmx';
export const PLAY_STORE_EDGE = 'https://play.google.com/store/apps/details?id=' + EDGE_ANDROID_PACKAGE;
export const APP_STORE_EDGE = 'https://apps.apple.com/app/microsoft-edge/id1288723196';
export const MODES = ['strict', 'prefer', 'off'];

/** 'android' | 'ios' | 'desktop' from the user agent (+ touch points for iPads that say "Macintosh"). */
export function platformOf(ua, maxTouchPoints) {
  const u = String(ua || '');
  if (/Android/i.test(u)) return 'android';
  if (/iPhone|iPad|iPod/i.test(u) || (/Macintosh/.test(u) && (maxTouchPoints | 0) > 1)) return 'ios';
  return 'desktop';
}

/** Edge on any device: "Edg/" (PC), "EdgA/" (Android), "EdgiOS/" (iPhone), old "Edge/". */
export function isEdgeUa(ua) { return /Edg\/|Edge\/|EdgA\/|EdgiOS\//.test(String(ua || '')); }

/** In-app browsers (WhatsApp, Instagram, Facebook, Telegram ...) - the tap on our button still hands over to Edge. */
export function inAppBrowser(ua) { return /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Telegram|Line\//i.test(String(ua || '')); }

/** The server's mode, never anything else ('strict' when unknown - the owner's choice, V4). */
export function normMode(m) { const x = String(m || '').toLowerCase(); return MODES.indexOf(x) >= 0 ? x : 'strict'; }

/** Must this visitor see the Open-in-Edge screen? Only phones that are not Edge, and only when the mode is not 'off'. */
export function needsGate(ua, maxTouchPoints, mode) {
  return normMode(mode) !== 'off' && platformOf(ua, maxTouchPoints) !== 'desktop' && !isEdgeUa(ua);
}

/** The link that opens THIS address in the Edge app. href = full https address of the page. */
export function edgeLink(platform, href) {
  const h = String(href || '');
  const m = /^https?:\/\/(.*)$/i.exec(h);
  if (!m) return null;
  const rest = m[1], scheme = /^https/i.test(h) ? 'https' : 'http';
  if (platform === 'android') {
    // the #fragment of the page goes into the intent's own address; "#Intent;" starts the intent part
    const hashAt = rest.indexOf('#');
    const body = hashAt >= 0 ? rest.slice(0, hashAt) : rest;
    return 'intent://' + body + '#Intent;scheme=' + scheme + ';package=' + EDGE_ANDROID_PACKAGE
      + ';S.browser_fallback_url=' + encodeURIComponent(PLAY_STORE_EDGE) + ';end';
  }
  if (platform === 'ios') return 'microsoft-edge-' + scheme + '://' + rest;
  return 'microsoft-edge:' + h;
}

/** Where to install Edge when it is missing. */
export function storeLink(platform) { return platform === 'ios' ? APP_STORE_EDGE : PLAY_STORE_EDGE; }

/** How a phone user adds a missing voice (shown once per language when the phone could not speak it). */
export function phoneTtsHint(langName, ua) {
  const name = langName || 'this language';
  if (platformOf(ua, 0) === 'ios') {
    return 'This iPhone has no ' + name + ' voice yet. Settings > Accessibility > Spoken Content > Voices > ' + name + ': download one, then tap the language again.';
  }
  return 'This phone has no ' + name + ' voice yet. Settings > Text-to-speech > Speech Services by Google > Install voice data > ' + name + ' (India), then tap the language again.';
}
