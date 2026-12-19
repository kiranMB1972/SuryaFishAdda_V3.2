// Feature: notice-policy (V2.1) - WHEN a top-right notice may appear, how long it may live, and when it must be dropped.
// The numbers come from the Java service (GET /api/v21/notice-policy, built with Java Streams); these functions only APPLY them.
// Pure (no DOM, no timers) so node can test them. The array pipelines below are the browser's equivalent of Java Streams.

export const DEFAULT_POLICY = {
  maxLifeMs: { info: 6000, warn: 9000, error: 12000 },   // normal life of each kind
  ceilingMs: 30000,                                      // nothing (except a sticky one) may stay longer than this - the zombie killer
  sameTextMs: 1500,                                      // the same text again within this time is NOT shown / spoken again
  maxShown: 4,                                           // at most this many panels at once (oldest goes first)
};

/** Server numbers win when they are sane; anything missing or silly falls back to the default. */
export function mergePolicy(server) {
  const d = DEFAULT_POLICY, s = server || {};
  const num = (v, lo, hi, dflt) => (typeof v === 'number' && v >= lo && v <= hi ? v : dflt);
  const life = s.maxLifeMs || {};
  return {
    maxLifeMs: Object.keys(d.maxLifeMs).reduce((o, k) => { o[k] = num(life[k], 1000, 60000, d.maxLifeMs[k]); return o; }, {}),
    ceilingMs: num(s.ceilingMs, 5000, 120000, d.ceilingMs),
    sameTextMs: num(s.sameTextMs, 0, 10000, d.sameTextMs),
    maxShown: num(s.maxShown, 1, 8, d.maxShown),
  };
}

/** Life in ms for a new notice. ms <= 0 asks for a sticky notice (kept until cleared on purpose). Otherwise never above the ceiling. */
export function lifeFor(kind, ms, policy) {
  const p = policy || DEFAULT_POLICY;
  if (ms != null && ms <= 0) return { life: 0, sticky: true };
  const own = ms != null ? ms : (p.maxLifeMs[kind] != null ? p.maxLifeMs[kind] : p.maxLifeMs.info);
  return { life: Math.min(own, p.ceilingMs), sticky: false };
}

/** Is this exactly the notice that was just shown (same kind + text, within sameTextMs)? Then it is not shown or spoken again. */
export function isRepeat(items, kind, text, now, policy) {
  const p = policy || DEFAULT_POLICY;
  return items.some((x) => x.kind === kind && x.text === text && now - x.flash < p.sameTextMs);
}

/** "Say it once" notices (for example "Voice for Sanskrit: ..."): shown again only when the value changed. seen is a plain object. */
export function onceSkip(seen, key, value) {
  return key != null && Object.prototype.hasOwnProperty.call(seen, key) && seen[key] === value;
}

/** Notices that outlived the ceiling without being sticky: they are dropped by the watchdog. */
export function expired(items, now, policy) {
  const p = policy || DEFAULT_POLICY;
  return items.filter((x) => !x.sticky && now - x.born > p.ceilingMs);
}

/** Keeps the newest maxShown notices. */
export function limit(items, policy) {
  const p = policy || DEFAULT_POLICY;
  return items.slice(-p.maxShown);
}
