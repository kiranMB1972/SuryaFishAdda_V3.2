import React, { useEffect, useState } from 'react';
import { CHANNEL, decide, newId } from './oneTab.js';
import { BEAT_MS, decideServer, deviceWords } from './serverTabs.js';
import { senseDevice } from '../device-sense/deviceSense.js';

/** V4.0: keeps one tab per browser. Old tab -> small overlay; it also tries window.close() (works for tabs the app opened itself).
 *  V6.0: ... and one tab per PC across ALL browsers (server heartbeat, features/one-tab/serverTabs.js + v6/tabs). When Run_All.bat or
 *  StopApplication.bat stops the app, every tab on this PC hears "stopped" and closes or shows a quiet card (no more work in old tabs). */
export default function OneTab({ children }) {
  const [moved, setMoved] = useState(null);           // null | 'tab' | 'stopped'
  useEffect(() => {
    let id = newId(), start = Date.now(), ch = null, timer = 0, off = false;
    const yieldNow = (why) => { setMoved(why); try { window.close(); } catch (x) { /* only script-opened tabs can close */ } };
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(CHANNEL);
      ch.onmessage = (e) => {
        if (decide(id, start, e.data) === 'yield') yieldNow('tab');
        else if (e.data && e.data.type === 'hello' && e.data.id !== id) ch.postMessage({ type: 'here', id, at: start });
      };
      ch.postMessage({ type: 'hello', id, at: start });
    }
    const device = deviceWords(senseDevice());
    const beat = () => {
      if (off) return;
      fetch('/api/v6/tabs/beat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, at: start, device }) })
        .then((r) => (r.ok ? r.json() : null)).catch(() => null)
        .then((resp) => {
          const a = decideServer(resp);
          if (a === 'off') { off = true; clearInterval(timer); }
          else if (a === 'yield') yieldNow('tab');
          else if (a === 'stopped') { off = true; clearInterval(timer); yieldNow('stopped'); }
        });
    };
    beat(); timer = setInterval(beat, BEAT_MS);
    const bye = () => { try { navigator.sendBeacon && navigator.sendBeacon('/api/v6/tabs/bye', new Blob([JSON.stringify({ id })], { type: 'application/json' })); } catch (x) { /* ignore */ } };
    window.addEventListener('pagehide', bye);
    window.__fishaddaTakeover = () => {
      if (off) { window.location.reload(); return; }          // after a stop: a fresh page talks to the new server
      start = Date.now(); id = newId(); setMoved(null);
      if (ch) ch.postMessage({ type: 'hello', id, at: start });
      beat();
    };
    return () => { clearInterval(timer); window.removeEventListener('pagehide', bye); try { ch && ch.close(); } catch (x) { /* ignore */ } };
  }, []);
  if (!moved) return children;
  return (
    <div className="one-tab-card" style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: '#14082a', color: '#fff', zIndex: 99999, textAlign: 'center', padding: 20 }}>
      <div>
        {moved === 'stopped'
          ? <><h2>Surya Fish Adda was stopped or restarted</h2><p>It is open in a fresh window. You can close this tab.</p></>
          : <><h2>Surya Fish Adda is open in another window</h2><p>Please use that window. You can close this one.</p></>}
        <button className="cta" onClick={() => window.__fishaddaTakeover && window.__fishaddaTakeover()}>Use this tab instead</button>
      </div>
    </div>
  );
}
