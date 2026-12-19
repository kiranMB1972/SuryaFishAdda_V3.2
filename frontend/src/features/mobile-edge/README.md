# Feature: mobile-edge (V4, Dec 15 2026)

**What:** a phone that opens the link in Chrome, Samsung Internet, Safari or the WhatsApp / Instagram in-app browser sees one gold
**"Open in Microsoft Edge"** button instead of the app. Edge on the phone (and every PC) opens the app straight away - no server call.

**How it works**
* Android: `intent://<same address>#Intent;scheme=https;package=com.microsoft.emmx;S.browser_fallback_url=<Play Store>;end`
  opens the same page in the Edge app. If Edge is not installed, Android opens the Play Store page of Edge (free).
* iPhone/iPad: `microsoft-edge-https://<same address>`, with an App Store link below it.
* Mode from the server: `GET /api/v4/edge-policy` -> `fishadda.edge.mobile-gate` (Render env `FISHADDA_MOBILE_GATE`):
  `strict` (default - Edge only), `prefer` (adds "Continue in this browser"), `off` (V3.2 behaviour).

**Limits (honest):** a web page cannot install an app by itself and cannot make WhatsApp/Chrome switch browser without one tap.
On a phone, Edge does NOT have the PC's Natural voices (Sobhana, Neerja...): every phone browser speaks with the phone's own
text-to-speech (Android: Speech Services by Google). The voice fix for phones is in `lib/voice.js` (V4 lines).

**Files:** `mobileEdge.js` (pure logic), `MobileEdgeGate.jsx` (screen), `mobile-edge.css`, `mobileEdge.test.mjs` (node tests).
Java side: `v4/mobileedge/` (MobileEdgeRules, MobileEdgeController) + `MobileEdgeRulesTest`.
