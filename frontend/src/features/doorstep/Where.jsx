import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { sharedLocator } from '../locator/locator.js';
import PinMap from '../locator/PinMap.jsx';
import { startPoint, words } from './doorstep.js';

/**
 * V4.2.2: "Confirm your door-step" - opened from the SMS link or the token card after the payment.
 * The customer's own phone finds the spot, the customer drags the pin to the exact door and confirms; the hotel is told at once.
 */
export default function Where({ keyId, lang }) {
  const w = words(lang);
  const [view, setView] = useState(null), [err, setErr] = useState(''), [start, setStart] = useState(null), [done, setDone] = useState('');
  const [address, setAddress] = useState(''), [landmark, setLandmark] = useState(''), [busy, setBusy] = useState(false);
  const pin = useRef(null), edited = useRef(false);

  useEffect(() => {
    let dead = false;
    api('/api/v42/doorstep/' + keyId).then((v) => {
      if (dead) return;
      setView(v); setAddress(v.addressText || ''); setLandmark(v.landmark || '');
      const loc = sharedLocator();
      const pick = () => { if (dead) return true; const s = startPoint(loc.marker(), v); if (s) { pin.current = { lat: s.lat, lng: s.lng, acc: s.acc }; setStart(s); return true; } return false; };
      if (pick()) return;
      const off = loc.subscribe((snap) => { if (snap.marker && pick()) off(); if (snap.status === 'denied' || snap.status === 'none') { setErr(w.off); const s = { lat: v.hotelLat, lng: v.hotelLng, acc: null, source: 'hotel' }; pin.current = { lat: s.lat, lng: s.lng, acc: null }; setStart(s); off(); } });
      loc.start();
    }).catch(() => { if (!dead) setErr(w.gone); });
    return () => { dead = true; };
  }, [keyId]);                                                                   // eslint-disable-line react-hooks/exhaustive-deps

  const confirm = async () => {
    if (!pin.current || busy) return;
    setBusy(true);
    try {
      const r = await api('/api/v42/doorstep/' + keyId + '/confirm', { method: 'POST', body: { lat: pin.current.lat, lng: pin.current.lng, accuracyMetres: pin.current.acc, addressText: edited.current ? address : null, landmark: landmark || null } });
      setDone(r.state === 'CORRECTED' ? w.corrected : w.done);
    } catch (e) { setErr(e && e.message ? e.message : w.gone); } finally { setBusy(false); }
  };

  return (
    <section className="order narrow">
      <div className="card">
        <h2>{w.title}{view ? ' - ' + w.token + ' ' + view.tokenNo : ''}</h2>
        {done ? <p className="big-text">{done}</p> : (
          <>
            {!start && !err && <p>{w.find}</p>}
            {err && <p className="muted">{err}</p>}
            {start && <PinMap lat={start.lat} lng={start.lng} hint={w.hint} failText="The map needs the internet." onMove={(la, ln) => { pin.current = { lat: la, lng: ln, acc: null }; }} />}
            {start && (
              <>
                <label className="field"><span>{w.address}</span><textarea rows={3} value={address} onChange={(e) => { edited.current = true; setAddress(e.target.value); }} /></label>
                <label className="field"><span>{w.landmark}</span><input value={landmark} onChange={(e) => setLandmark(e.target.value)} /></label>
                <button className="cta go" disabled={busy} onClick={confirm}>{w.yes}</button>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
