// V7.1 Grand Prix LIVE: the two flagship races are real online 3D games (driver seat, their own HD engine sound) on a games site.
// They open in a full-screen window of their own; Esc / Backspace / the Back button here (or closing that window) bring you straight back
// to the Surya Fish Adda screen on port 8093. A window is used (not a frame) because most game sites refuse to be shown inside another page.
// The two addresses are the only thing to change if a site moves: edit RACES below (or set window.FISHADDA_RACES before the app loads).
export const RACES = {
  car:   { title: 'Formula 1 - Driver Seat',        url: 'https://www.crazygames.com/game/super-star-car',               icon: '🏎', group: 'car' },
  car2:  { title: 'Night City Car Racing (3D)',     url: 'https://www.crazygames.com/game/car-games-car-racing-game',    icon: '🏎', group: 'car' },
  car3:  { title: 'Real Cars Extreme Racing',       url: 'https://www.crazygames.com/game/real-cars-extreme-racing',     icon: '🏎', group: 'car' },
  bike:  { title: 'Superbike - Driver Seat',        url: 'https://www.crazygames.com/game/super-bike-the-champion',      icon: '🏍', group: 'bike' },
  bike2: { title: 'Traffic Rider (first person)',   url: 'https://www.crazygames.com/game/traffic-rider-vvq',            icon: '🏍', group: 'bike' },
  bike3: { title: 'Moto Sport Bike Racing 3D',      url: 'https://www.crazygames.com/game/moto-sport-bike-racing-3d',    icon: '🏍', group: 'bike' },
};
/** V8.1: the Games window lists ONLY these live online races (the old built-in games are no longer offered). Order = order on screen. */
export const RACE_KEYS = Object.keys(RACES);

// Safety: only these curated, mainstream game portals (https) can ever be opened from the app. Anything else is refused, even if the address is edited.
export const SAFE_HOSTS = ['www.crazygames.com', 'crazygames.com', 'poki.com', 'www.poki.com'];
export const hostAllowed = (host, extra) => SAFE_HOSTS.concat(extra || []).includes(String(host || '').toLowerCase());

/** Only https addresses on a safe host are ever opened; a missing or odd address returns null. */
export function raceFor(kind, override) {
  const all = Object.assign({}, RACES, override || {});
  const r = all[kind];
  if (!r || typeof r.url !== 'string') return null;
  let u; try { u = new URL(r.url); } catch (e) { return null; }
  return u.protocol === 'https:' && !u.username && !u.password && hostAllowed(u.hostname, (typeof window !== 'undefined' && window.FISHADDA_RACE_HOSTS) || null) ? { title: r.title || 'Live race', icon: r.icon || '🏁', url: u.href } : null;
}

/** Keys that bring the player back from the race (pressed while this window has the focus). */
export const isBackKey = (key) => key === 'Escape' || key === 'Backspace';

/** What to do before opening: 'offline' (browser has no network), 'ok'. */
export const preCheck = (onLine) => (onLine === false ? 'offline' : 'ok');

/** Window features: fill the whole screen, no toolbars. */
export function popupFeatures(sw, sh) {
  const w = Math.max(800, Math.floor(sw || 1280)); const h = Math.max(600, Math.floor(sh || 720));
  return `popup=yes,left=0,top=0,width=${w},height=${h}`;
}

/** Open the race window; returns { win } or { problem: 'offline' | 'blocked' | 'noaddress' }. `env` is injectable for tests. */
export function openRace(kind, env) {
  const e = env || { w: window, nav: navigator, scr: window.screen, over: window.FISHADDA_RACES };
  const r = raceFor(kind, e.over);
  if (!r) return { problem: 'noaddress' };
  if (preCheck(e.nav.onLine) === 'offline') return { problem: 'offline', race: r };
  const win = e.w.open(r.url, 'fishadda-live-race', popupFeatures(e.scr && e.scr.availWidth, e.scr && e.scr.availHeight));
  if (!win) return { problem: 'blocked', race: r };
  try { win.opener = null; } catch (x) { /* some browsers refuse - harmless */ }
  return { win, race: r };
}

/** Watches the race window: calls onClosed once when it is closed. Returns a stop() function. */
export function watchClosed(win, onClosed, everyMs, timer) {
  const t = timer || { set: (f, ms) => setInterval(f, ms), clear: (i) => clearInterval(i) };   // arrow wrappers: browsers refuse setInterval called as a method
  let done = false;
  const id = t.set(() => {
    let closed = true; try { closed = !win || win.closed; } catch (x) { closed = true; }
    if (closed && !done) { done = true; t.clear(id); onClosed(); }
  }, everyMs || 500);
  return () => { done = true; t.clear(id); };
}

/** Closes the race window (allowed: this page opened it). */
export function closeRace(win) { try { if (win && !win.closed) win.close(); } catch (e) { /* already gone */ } }
