// V7.0 race sound - REAL recordings only (owner: "original engine sounds, not designed"), played with howler.js (MIT, the standard
// web-game audio player: loops, pitch, fades, phone unlock). The recordings live in assets/sfa-play-kit (game lock) - see CREDITS.txt.
// The V6.0 / V6.1 synthesised engines (raceAudio.js, the "cat whine") are gone.
import { Howl, Howler } from 'howler';
import { gearAndRpm } from './soundRules.js';

const KIT = 'assets/sfa-play-kit/';
const cache = {};
const clip = (name, loop = false) => cache[name] || (cache[name] = new Howl({ src: [KIT + name + '.ogg'], loop, preload: true, html5: false }));

/**
 * Pure (tested). V7.1: ONE continuous climb from idle to the top - no more staircase. (V7.0 dropped the pitch at each of 6 gears, a
 * repeated "stammer and cough"). A shift is only a tiny dip. Three layers of the real recordings: the body (this view's loop), a deep
 * layer (half speed, the "depth") and a high layer (the other recording, higher: the scream that grows with the revs).
 */
export function enginePlan(view, speed, max, boost, over) {
  const car = view === 'cockpit';
  const x = Math.max(0, Math.min(1, (speed || 0) / (max || 1)));
  const k = Math.pow(x, 0.85);
  const lo = car ? 0.8 : 0.85, hi = car ? 2.1 : 1.9;
  const base = over ? lo * 0.75 : (lo + (hi - lo) * k) * (boost ? 1.08 : 1);
  const climb = Math.max(0, Math.min(1, (x - 0.35) / 0.65));                  // the scream arrives above a third of the top speed
  return {
    rate: Math.min(3, base),
    subRate: Math.max(0.4, base * 0.5), subVol: over ? 0.2 : 0.42 * (1 - 0.5 * climb),
    hiRate: Math.min(3.2, base * (car ? 1.45 : 1.55)), hiVol: over ? 0 : 0.62 * climb * climb + (boost ? 0.12 : 0),
  };
}
/** Pure (tested): a shift = a 6 % dip for a moment, never a drop of the pitch. */
export const shiftDip = (gearNow, gearBefore, over) => (gearNow > gearBefore && !over ? 0.94 : 1);

/** level: 'off' | 'normal' | 'hd'. Returns { set, turn, near, crash, stop } or null. */
export function startKitSound(view, level) {
  if (level === 'off') return null;
  try {
    const hd = level === 'hd', vol = hd ? 0.85 : 0.6;
    Howler.volume(1);
    const mk = (name, v0) => { const h = clip(name, true), i = h.play(); h.volume(0, i); h.fade(0, v0, 500, i); return { h, i, rate: 1 }; };
    const own = view === 'cockpit' ? 'car_engine_loop' : 'bike_engine_loop', other = view === 'cockpit' ? 'bike_engine_loop' : 'car_engine_loop';
    const body = mk(own, vol), sub = mk(own, 0), hiL = mk(other, 0);
    let lastGear = 1, dipUntil = 0, tgt = enginePlan(view, 0, 1, false, false), cur = { ...tgt };
    // the recordings follow the plan every ~40 ms, glided (no jumps = no clicks): this is the V7.1 smoothness
    const tick = () => {
      const k = 0.28, dip = Date.now() < dipUntil ? 0.94 : 1;
      for (const n of ['rate', 'subRate', 'subVol', 'hiRate', 'hiVol']) cur[n] += (tgt[n] - cur[n]) * k;
      body.h.rate(cur.rate * dip, body.i);
      sub.h.rate(cur.subRate * dip, sub.i); sub.h.volume(vol * cur.subVol, sub.i);
      hiL.h.rate(cur.hiRate * dip, hiL.i); hiL.h.volume(vol * cur.hiVol, hiL.i);
    };
    const timer = setInterval(tick, 40);
    const one = (name, v, rate) => { const h = clip(name); const i = h.play(); h.volume(v, i); if (rate) h.rate(rate, i); return [h, i]; };
    return {
      set(speed, max, over, boost) {
        const { gear } = gearAndRpm(speed, max);
        tgt = enginePlan(view, speed, max, boost, over);
        if (shiftDip(gear, lastGear, over) < 1) dipUntil = Date.now() + 90;
        lastGear = gear;
      },
      turn(s01) { one('tyre_chirp', 0.25 + 0.55 * s01, 0.9 + Math.random() * 0.25); },        // real tyre squeal
      near() { const [h, i] = one('tyre_skid', 0.4, 1.45); h.fade(0.4, 0, 450, i); },
      crash(big) {
        const [s, a] = one('tyre_skid', 0.75, 1);                                                // brakes lock...
        setTimeout(() => { s.stop(a); one('impact', 1, 1); if (big) setTimeout(() => one('impact', 0.9, 0.7), 120); }, 170);   // ...then the hit
      },
      star() { one('tyre_chirp', 0.12, 2.2); },
      stop() { clearInterval(timer); [body, sub, hiL].forEach((l) => l.h.fade(l.h.volume(l.i) || 0, 0, 250, l.i)); setTimeout(() => [body, sub, hiL].forEach((l) => l.h.stop(l.i)), 300); },
    };
  } catch (e) { return null; }
}
