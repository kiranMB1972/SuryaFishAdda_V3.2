// V4.2: pure rules of the locator (no browser calls) - easy to test.
export const FRESH_MS = 5 * 60 * 1000;        // a marker older than this is looked up again
export const SETTLE_MS = 15000;               // how long the first look listens for a better fix
export const GOOD_ACC = 20;                   // metres: good enough to stop listening early
export const POLL_MS = 30000;                 // quiet check for movement
export const STILL_MS = 2 * 60 * 1000;        // tracking ends by itself after this long without movement

export const distance = (a, b) => {           // metres, haversine
  const R = 6371000, r = (x) => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
export const fixFrom = (p, now) => ({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 9999), ts: now });
export const better = (cur, nxt) => (!cur ? nxt : !nxt ? cur : (nxt.acc < cur.acc ? nxt : cur));
export const isFresh = (m, now, maxAge = FRESH_MS) => !!m && now - m.ts <= maxAge;
/** Moved = further than both fixes' own error (and at least 40 m), so a wobbling GPS is not "moving". */
export const moved = (a, b) => !!a && !!b && distance(a, b) > Math.max(40, (a.acc || 0) + (b.acc || 0));
export const addTrail = (trail, f, max = 60) => { const t = trail.concat([f]); return t.length > max ? t.slice(t.length - max) : t; };
export const grade = (acc) => (acc <= GOOD_ACC ? 'exact' : acc <= 100 ? 'good' : 'rough');
export const mapLink = (m) => 'https://www.openstreetmap.org/?mlat=' + m.lat.toFixed(6) + '&mlon=' + m.lng.toFixed(6) + '#map=18/' + m.lat.toFixed(6) + '/' + m.lng.toFixed(6);
