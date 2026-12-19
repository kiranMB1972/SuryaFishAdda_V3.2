// Feature: clock-compass (V2.4) - the date / time text. Owner's format: DD-Mon-YYYY HH:MI:SS, Day name. Pure (testable).
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const p2 = (n) => (n < 10 ? '0' : '') + n;

export function dateText(d) { return p2(d.getDate()) + '-' + MON[d.getMonth()] + '-' + d.getFullYear(); }
export function timeText(d) { return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }

/** The day name in the chosen language (Edge knows them); English when this browser cannot (very old Edge). */
export function dayText(d, locale) {
  try { if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) { const s = new Intl.DateTimeFormat(locale || 'en-IN', { weekday: 'long' }).format(d); if (s) return s; } } catch (e) { /* old browser */ }
  return DAYS[d.getDay()];
}

/** Closed-hours message key: before 6 AM -> come back at 6 this morning; after 10 PM -> tomorrow morning. */
export function comeBackKey(hour) { return hour < 6 ? 'comeBackSoon' : 'comeBack'; }

/** Compass: the needle angle (degrees, clockwise from screen-up) from a device heading; null heading = no sensor (a PC) -> north up. */
export function needleAngle(heading) { const h = Number(heading); return heading == null || !isFinite(h) ? 0 : ((360 - (h % 360)) % 360); }

/** V5.0: DD-Mon-YYYY with the month written in the chosen language (English Mon when the browser cannot). */
export function dateTextLocal(d, monthWord) { return p2(d.getDate()) + '-' + (monthWord || MON[d.getMonth()]) + '-' + d.getFullYear(); }
