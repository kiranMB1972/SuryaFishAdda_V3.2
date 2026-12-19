import React, { useEffect, useState } from 'react';
import { parseHandoff, cleanAddress, outcome } from './handoff.js';
import './edge-handoff.css';

/** Shown instead of the app when the address carries ?open=edge. Calls the Java launcher service, then tells the person. */
export default function HandoffScreen({ onContinue }) {
  const [state, setState] = useState('WORKING');
  const h = parseHandoff(window.location.search, window.location.hash);

  useEffect(() => {
    fetch('/api/v2/edge/open?route=' + encodeURIComponent(h.route), { cache: 'no-store' })
      .then((r) => r.json())
      .then((reply) => {
        const o = outcome(reply);
        if (o === 'CONTINUE') { window.history.replaceState(null, '', cleanAddress(window.location.pathname, window.location.search, window.location.hash)); onContinue(); return; }
        setState(o);
        if (o === 'OPENED') setTimeout(() => { try { window.close(); } catch (e) { /* the browser may refuse */ } }, 1500);
      })
      .catch(() => setState('FALLBACK'));
  }, []);

  const edgeLink = 'microsoft-edge:' + window.location.origin + '/' + h.route;
  return (
    <div className="handoff">
      <h1>Surya Fish Adda</h1>
      {state === 'WORKING' && <p>Opening Microsoft Edge ...</p>}
      {state === 'OPENED' && <p>Opened in Microsoft Edge. You can close this tab.</p>}
      {state === 'FALLBACK' && (
        <>
          <p>Please open this in Microsoft Edge.</p>
          <a className="cta" href={edgeLink}>Open in Microsoft Edge</a>
          <button className="link" onClick={() => { window.history.replaceState(null, '', cleanAddress(window.location.pathname, window.location.search, window.location.hash)); onContinue(); }}>Continue in this browser</button>
        </>
      )}
    </div>
  );
}
