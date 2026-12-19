import React, { useEffect, useState } from 'react';
import { sharedLocator } from './locator.js';
import { grade, mapLink } from './locatorRules.js';
import { words } from './words.js';
import { hw } from '../header-words/words.js';
import LocatorMap from './LocatorMap.jsx';
import './locator.css';

/**
 * V4.2: the small "where am I" chip in the header. Opens the location when the app starts, shows how exact it is, and while the customer
 * is moving shows a red "Stop tracking" button. Messages go to the top-right notice panel (say).
 */
export default function LocatorChip({ lang, say }) {
  const loc = sharedLocator();
  const [s, setS] = useState(loc.get());
  const [showMap, setShowMap] = useState(false);
  const w = words(lang);
  useEffect(() => {
    const off = loc.subscribe((snap, ev) => {
      setS(snap);
      if (!say) return;
      if (ev === 'settled' && snap.marker) say(w.found + ' ' + snap.marker.acc + ' m', 6000);
      else if (ev === 'denied') say(w.denied, 8000);
      else if (ev === 'moving') say(w.moving, 9000);
      else if (ev === 'still') say(w.still, 6000);
    });
    loc.start();
    return off;
  }, []);                                                   // eslint-disable-line react-hooks/exhaustive-deps
  if (s.status === 'unsupported') return null;
  const m = s.marker;
  const g = m ? grade(m.acc) : 'none';
  return (
    <span className={'loc-chip loc-' + g + (s.tracking ? ' loc-moving' : '')}>
      {m
        ? <button type="button" onClick={() => setShowMap(true)} title={hw(lang, 'open')} className="loc-pin">📍 {hw(lang, g)} · ±{m.acc} m</button>
        : <span className="loc-pin">📍 {s.status === 'finding' ? hw(lang, 'finding') : s.status === 'denied' ? hw(lang, 'locOff') : hw(lang, 'none')}</span>}
      {s.tracking
        ? <button type="button" className="loc-stop" onClick={() => loc.stop()}>{hw(lang, 'stop')}</button>
        : <button type="button" className="loc-again" onClick={() => loc.start()} title={hw(lang, 'again')}>⟳</button>}
      {showMap && m && <LocatorMap marker={m} lang={lang} onClose={() => setShowMap(false)} />}
    </span>
  );
}
