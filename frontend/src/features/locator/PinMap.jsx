import React, { useEffect, useRef, useState } from 'react';
import { loadLeaflet, TILES, ATTRIBUTION, pinIcon } from './leafletLoader.js';

/**
 * V4.2: the confirm-address map. A pin the customer can drag (or tap the map) to the exact door; onMove(lat, lng) is called when they let go.
 * Offline / tiles blocked: the box says so and the typed address still works.
 */
export default function PinMap({ lat, lng, onMove, hint, failText, draggable }) {
  const drag = draggable !== false;                      // V5.0: false = just show the place (the header map)
  const box = useRef(null), state = useRef({});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let dead = false;
    loadLeaflet().then((L) => {
      if (dead || !box.current) return;
      const map = L.map(box.current, { zoomControl: true, attributionControl: true }).setView([lat, lng], 18);
      L.tileLayer(TILES, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
      const mk = L.marker([lat, lng], { draggable: drag, icon: pinIcon(L, '📍', 'loc-you') }).addTo(map);
      const moved = (p) => { mk.setLatLng(p); map.panTo(p); if (onMove) onMove(p.lat, p.lng); };
      if (drag) { mk.on('dragend', () => moved(mk.getLatLng())); map.on('click', (e) => moved(e.latlng)); }
      state.current = { map, mk };
      setTimeout(() => map.invalidateSize(), 200);
    }).catch(() => { if (!dead) setFailed(true); });
    return () => { dead = true; try { state.current.map && state.current.map.remove(); } catch (e) { /* gone */ } state.current = {}; };
  }, []);                                                    // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="pinmap-wrap">
      <div ref={box} className="map pinmap" />
      {failed && <p className="muted">{failText}</p>}
      {!failed && hint && <p className="muted pinmap-hint">{hint}</p>}
    </div>
  );
}
