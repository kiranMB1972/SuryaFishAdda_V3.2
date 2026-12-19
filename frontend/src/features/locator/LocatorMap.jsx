import React from 'react';
import PinMap from './PinMap.jsx';
import { hw } from '../header-words/words.js';

/** V5.0: the header 📍 chip opens THIS (our own map) - no more jump to openstreetmap.org, which answered "429 Too Many Requests". */
export default function LocatorMap({ marker, lang, onClose }) {
  return (
    <div className="locmap-back" role="dialog" aria-label={hw(lang, 'map')} onClick={onClose}>
      <div className="locmap" onClick={(e) => e.stopPropagation()}>
        <div className="locmap-head"><b>{hw(lang, 'map')} · ±{marker.acc} m</b><button type="button" className="loc-again" onClick={onClose} aria-label={hw(lang, 'close')}>✕</button></div>
        <PinMap lat={marker.lat} lng={marker.lng} draggable={false} failText="The map needs the internet." />
        <a className="locmap-g" href={'https://www.google.com/maps?q=' + marker.lat.toFixed(6) + ',' + marker.lng.toFixed(6)} target="_blank" rel="noreferrer">{hw(lang, 'gmaps')}</a>
      </div>
    </div>
  );
}
