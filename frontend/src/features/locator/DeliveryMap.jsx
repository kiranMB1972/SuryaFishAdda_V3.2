import React, { useEffect, useRef, useState } from 'react';
import { loadLeaflet, TILES, ATTRIBUTION, pinIcon } from './leafletLoader.js';

/** V4.2: the hotel's map of the orders to deliver - the hotel plus one numbered pin per order that has a location. */
export default function DeliveryMap({ orders, hotel }) {
  const box = useRef(null), ref = useRef({});
  const [failed, setFailed] = useState(false);
  const pts = (orders || []).filter((b) => b.lat != null && b.lng != null);
  useEffect(() => {
    let dead = false;
    loadLeaflet().then((L) => {
      if (dead || !box.current) return;
      const map = L.map(box.current).setView(hotel ? [hotel.lat, hotel.lng] : [12.15, 77.11], 13);
      L.tileLayer(TILES, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
      ref.current = { L, map, layer: L.layerGroup().addTo(map) };
      setTimeout(() => map.invalidateSize(), 200);
      draw();
    }).catch(() => { if (!dead) setFailed(true); });
    return () => { dead = true; try { ref.current.map && ref.current.map.remove(); } catch (e) { /* gone */ } ref.current = {}; };
  }, []);                                                    // eslint-disable-line react-hooks/exhaustive-deps
  const draw = () => {
    const { L, map, layer } = ref.current; if (!L) return;
    layer.clearLayers();
    const all = [];
    if (hotel) { L.marker([hotel.lat, hotel.lng], { icon: pinIcon(L, '🐟', 'loc-hotel') }).addTo(layer).bindPopup('Hotel'); all.push([hotel.lat, hotel.lng]); }
    pts.forEach((b) => {
      const label = '<b>' + b.tokenNo + '</b> ' + (b.status || '') + (b.distanceKm != null ? ' · ' + b.distanceKm + ' km' : '') + (b.mapsLink ? '<br><a target="_blank" rel="noreferrer" href="' + b.mapsLink + '">Open in Maps</a>' : '');
      L.marker([b.lat, b.lng], { icon: pinIcon(L, String(b.tokenNo), 'loc-order') }).addTo(layer).bindPopup(label); all.push([b.lat, b.lng]);
    });
    if (all.length > 1) map.fitBounds(all, { padding: [30, 30], maxZoom: 16 });
  };
  useEffect(draw, [orders && orders.map((b) => b.tokenNo + ':' + b.status + ':' + b.lat + ':' + b.lng).join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (failed) return <p className="muted">The map needs the internet.</p>;
  return <div ref={box} className="map deliverymap" />;
}
