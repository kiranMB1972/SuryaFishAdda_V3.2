import React, { useEffect, useState } from 'react';
import { needsGate, platformOf, edgeLink, storeLink, inAppBrowser, normMode } from './mobileEdge.js';
import './mobile-edge.css';

// Feature: mobile-edge (V4). Wraps the whole app. PCs and Edge on a phone see the app at once (no server call).
// A phone in Chrome / WhatsApp / another browser asks the server's policy (GET /api/v4/edge-policy) and then shows
// one gold "Open in Microsoft Edge" button. strict = no other way in; prefer = also "Continue in this browser"; off = app as before.
const SKIP_KEY = 'fishadda.edgeGateSkip';

export default function MobileEdgeGate({ children }) {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints | 0;
  const maybe = needsGate(ua, touch, 'strict');
  const [mode, setMode] = useState(maybe ? null : 'off');
  const [skipped, setSkipped] = useState(() => { try { return sessionStorage.getItem(SKIP_KEY) === '1'; } catch (e) { return false; } });

  useEffect(() => {
    // V4.1: every visitor is checked once (PC or phone, Edge or not) so the server log shows who came in; PCs and phone Edge never wait for it.
    if (!maybe) { fetch('/api/v4/edge-policy', { cache: 'no-store' }).catch(() => {}); return; }
    fetch('/api/v4/edge-policy', { cache: 'no-store' }).then((r) => r.json())
      .then((p) => setMode(normMode(p && p.mobileGate)))
      .catch(() => setMode('strict'));
  }, []);

  if (!maybe || mode === 'off' || (mode === 'prefer' && skipped)) return children;
  if (mode === null) return <div className="medge"><p className="medge-wait">Surya Fish Adda ...</p></div>;

  const platform = platformOf(ua, touch);
  const link = edgeLink(platform, window.location.href);
  const store = storeLink(platform);
  const skip = () => { try { sessionStorage.setItem(SKIP_KEY, '1'); } catch (e) { /* private mode */ } setSkipped(true); };
  return (
    <div className="medge">
      <h1>Surya Fish Adda</h1>
      <p>Please open Surya Fish Adda in <b>Microsoft Edge</b> - the voices and ordering are made for Edge.</p>
      <p className="medge-kn" lang="kn">ದಯವಿಟ್ಟು Microsoft Edge ನಲ್ಲಿ ತೆರೆಯಿರಿ.</p>
      {link && <a className="medge-cta" href={link}>Open in Microsoft Edge</a>}
      <p className="medge-small">No Edge on this phone? {platform === 'android' ? 'The button opens the Play Store - install Edge, then tap the button again.' : 'Install it first:'}</p>
      <a className="medge-store" href={store} target="_blank" rel="noreferrer">Get Microsoft Edge (free)</a>
      {inAppBrowser(ua) && <p className="medge-small">Opened from WhatsApp? Tap the button above - or the menu (&#8942;) and "Open in browser".</p>}
      {mode === 'prefer' && <button className="medge-skip" onClick={skip}>Continue in this browser</button>}
      <div className="medge-powered"><img src="./brand/webnine-logo.png" alt="WebNine Technology" width="30" height="31" /><span>Powered by: WebNine Technology, Kollegal</span></div>
    </div>
  );
}
