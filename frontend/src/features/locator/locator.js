import { SETTLE_MS, GOOD_ACC, POLL_MS, STILL_MS, fixFrom, better, moved, addTrail, isFresh } from './locatorRules.js';

/**
 * V4.2: finds the customer when the app opens, keeps the marker, and watches for movement.
 * Lean by design: a short high-accuracy look (max 15 s), then one cheap check every 30 s while the page is visible.
 * Movement -> live tracking starts and the customer is asked to stop it. Nothing leaves the browser until an order is placed.
 * deps are injectable so the whole thing is tested without a browser.
 */
export function createLocator(deps) {
  const d = Object.assign({
    geo: typeof navigator !== 'undefined' ? navigator.geolocation : null,
    now: () => Date.now(), setT: (f, ms) => setTimeout(f, ms), clearT: (h) => clearTimeout(h), setI: (f, ms) => setInterval(f, ms), clearI: (h) => clearInterval(h),
    hidden: () => (typeof document !== 'undefined' && document.hidden), store: null, log: () => {},
  }, deps || {});
  const s = { status: 'idle', marker: null, tracking: false, trail: [], userStopped: false, lastMoveAt: 0 };
  const subs = new Set();
  let watch = null, settleT = null, pollI = null, stillI = null;
  const emit = (ev) => subs.forEach((f) => { try { f(snapshot(), ev); } catch (e) { /* a bad listener never stops the locator */ } });
  const snapshot = () => ({ status: s.status, marker: s.marker, tracking: s.tracking, trail: s.trail.slice() });
  const save = () => { try { if (d.store && s.marker) d.store.setItem('fishadda.marker', JSON.stringify(s.marker)); } catch (e) { /* private mode */ } };
  const stopWatch = () => { if (watch != null && d.geo) { try { d.geo.clearWatch(watch); } catch (e) { /* gone */ } } watch = null; };

  const settle = () => {
    stopWatch(); if (settleT) { d.clearT(settleT); settleT = null; }
    s.status = s.marker ? 'found' : 'none';
    d.log(s.marker ? 'i' : 'w', 'locator', s.marker ? 'location found, accurate to ' + s.marker.acc + ' m' : 'no location fix');
    save(); emit('settled');
    if (s.marker && !pollI && !s.userStopped) pollI = d.setI(poll, POLL_MS);
  };
  const onDenied = (err) => {
    stopWatch(); if (settleT) { d.clearT(settleT); settleT = null; }
    s.status = err && err.code === 1 ? 'denied' : 'none';
    d.log('w', 'locator', 'location not available (' + (err && err.code === 1 ? 'permission refused' : (err && err.message) || 'no signal') + ')');
    emit('denied');
  };
  const beginTracking = (f) => {
    if (s.tracking || !d.geo) return;
    s.tracking = true; s.trail = [s.marker, f].filter(Boolean); s.marker = f; s.lastMoveAt = d.now();
    d.log('i', 'locator', 'movement noticed - tracking started');
    watch = d.geo.watchPosition((p) => {
      const n = fixFrom(p, d.now());
      if (moved(s.marker, n)) s.lastMoveAt = d.now();
      s.marker = n; s.trail = addTrail(s.trail, n); save(); emit('tick');
    }, () => {}, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    stillI = d.setI(() => { if (d.now() - s.lastMoveAt >= STILL_MS) stop(true); }, 15000);
    emit('moving');
  };
  const poll = () => {
    if (!d.geo || s.tracking || s.userStopped || d.hidden()) return;
    d.geo.getCurrentPosition((p) => {
      const f = fixFrom(p, d.now());
      if (moved(s.marker, f)) beginTracking(f); else if (s.marker) { s.marker = Object.assign({}, s.marker, { ts: d.now() }); save(); }
    }, () => {}, { enableHighAccuracy: false, maximumAge: 15000, timeout: 10000 });
  };
  function stop(auto) {
    if (watch != null) stopWatch();
    if (stillI) { d.clearI(stillI); stillI = null; }
    const was = s.tracking; s.tracking = false; s.userStopped = !auto; if (auto) s.userStopped = false;
    if (was) d.log('i', 'locator', auto ? 'tracking ended - standing still' : 'tracking stopped by the customer');
    if (s.marker) s.status = 'found';
    emit(auto ? 'still' : 'stopped');
  }
  function start() {
    if (!d.geo) { s.status = 'unsupported'; d.log('w', 'locator', 'this browser cannot locate'); emit('unsupported'); return; }
    if (s.status === 'finding') return;
    s.status = 'finding'; s.userStopped = false; emit('finding');
    watch = d.geo.watchPosition((p) => {
      const f = fixFrom(p, d.now()); s.marker = better(s.marker && isFresh(s.marker, d.now(), SETTLE_MS) ? s.marker : null, f);
      emit('fix'); if (s.marker.acc <= GOOD_ACC) settle();
    }, onDenied, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    settleT = d.setT(() => { if (s.status === 'finding') settle(); }, SETTLE_MS);
  }
  const destroy = () => { stopWatch(); [settleT].forEach((h) => h && d.clearT(h)); [pollI, stillI].forEach((h) => h && d.clearI(h)); pollI = stillI = settleT = null; subs.clear(); };
  return {
    start, stop: () => stop(false), destroy, get: snapshot,
    subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
    /** The marker for an order: null when there is none or it is old. */
    marker: (maxAge) => (isFresh(s.marker, d.now(), maxAge) ? s.marker : null),
  };
}

let shared = null;
export const sharedLocator = () => {
  if (!shared) {
    let store = null; try { store = typeof sessionStorage !== 'undefined' ? sessionStorage : null; } catch (e) { store = null; }
    shared = createLocator({ store, log: (k, a, m) => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k, a, d: m } })); } catch (e) { /* never */ } } });
  }
  return shared;
};
