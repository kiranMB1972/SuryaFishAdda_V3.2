import { gearAndRpm } from './soundRules.js';                   // V7.1: the gear read-out of the Grand Prix games
// V5.0 games - pure rules (no browser, no three.js): lanes, obstacles, stars, score, speed, and the evening-rush rule.
export const LANES = 3;
// V5.2: 13 games = 3 mechanics (racer / space = steer between three lanes, runner = lanes + jump) in 13 different worlds.
export const DEFS = [
  { id: 'racer', name: 'Night Racer', mech: 'racer' }, { id: 'space', name: 'Star Flyer', mech: 'space' }, { id: 'runner', name: 'Jungle Runner', mech: 'runner' },
  { id: 'snow', name: 'Snow Sled', mech: 'racer' }, { id: 'desert', name: 'Desert Dash', mech: 'racer' }, { id: 'city', name: 'Neon City Drive', mech: 'racer' }, { id: 'mud', name: 'Mud Rally', mech: 'racer' },
  { id: 'moon', name: 'Moon Rover', mech: 'space' }, { id: 'ocean', name: 'Ocean Dive', mech: 'space' }, { id: 'sky', name: 'Sky Glider', mech: 'space' },
  { id: 'lava', name: 'Lava Hop', mech: 'runner' }, { id: 'candy', name: 'Candy Run', mech: 'runner' }, { id: 'temple', name: 'Temple Dash', mech: 'runner' },
  // V6.0: two driver-seat games - you sit in the car / on the bike and see the road ahead (view), faster, with an engine sound
  { id: 'f1', name: 'F1 Grand Prix', mech: 'racer', view: 'cockpit', speed: 30, max: 72, say: ['formula one', 'formula', 'f one', 'grand prix'] },
  { id: 'bike', name: 'Superbike Ride', mech: 'racer', view: 'bike', speed: 26, max: 62, say: ['bike', 'superbike', 'motorbike', 'motor bike'] },
  // V7.0 "hell fury" driver-seat games (owner, Dec 18 2026): "hell" = the HOTTEST, wildest racing (nothing religious) - twitchy, turny, "God save me" - 3 cars, 3 bikes. hell = which tricks the road plays:
  //   lanes: road width · cut: cars that suddenly jump into your lane · oncoming: wrong-way traffic racing at you · gap: two lanes blocked at once
  //   rocks: rocks fall onto the road · curve: hairpin sway · grip: <1 = slippery steering
  { id: 'inferno', name: 'Inferno Highway', mech: 'racer', view: 'cockpit', speed: 38, max: 92, hell: { lanes: 3, cut: 0.25, oncoming: 0.35, gap: 0.2 }, say: ['redline', 'red line', 'highway'] },
  { id: 'ghat', name: 'Ghat Hairpins', mech: 'racer', view: 'cockpit', speed: 32, max: 78, hell: { lanes: 3, cut: 0.3, curve: 1, grip: 0.55, gap: 0.15 }, say: ['monsoon', 'ghat', 'hairpin'] },
  { id: 'canyon', name: 'Lava Canyon', mech: 'racer', view: 'cockpit', speed: 36, max: 88, hell: { lanes: 3, rocks: 0.4, cut: 0.15, gap: 0.25 }, say: ['blazing', 'canyon', 'lava canyon'] },
  { id: 'split', name: 'Lane Splitter', mech: 'racer', view: 'bike', speed: 34, max: 90, hell: { lanes: 5, cut: 0.4, gap: 0.45, trucks: true }, say: ['truck', 'gap terror', 'lane splitter'] },
  { id: 'tunnel', name: 'Tunnel Storm', mech: 'racer', view: 'bike', speed: 44, max: 105, hell: { lanes: 3, cut: 0.3, oncoming: 0.2, tunnel: true }, say: ['thunder', 'tunnel'] },
  // V7.1 the two flagship 3D Grand Prix games (owner, Dec 18 2026: "one live 3D HDD-sound F1 car race and one bike game, the bestest"): a daylight circuit, rivals
  // in your direction, long sweepers, a gear + km/h read-out and the layered real-recording engine. gp:true. (No brand names: shown names below.)
  { id: 'gp1', name: 'Formula Circuit 3D', mech: 'racer', view: 'cockpit', speed: 46, max: 118, gp: true, hell: { lanes: 4, cut: 0.18, curve: 0.7, gap: 0.12 }, say: ['pole position', 'pole', 'formula race', 'f1 race', 'f one race'] },
  { id: 'gpb', name: 'Superbike Circuit 3D', mech: 'racer', view: 'bike', speed: 44, max: 112, gp: true, hell: { lanes: 4, cut: 0.22, curve: 0.8, gap: 0.14 }, say: ['apex', 'apex hunter', 'superbike race', 'bike race'] },
  { id: 'storm', name: 'Firestorm Rally', mech: 'racer', view: 'bike', speed: 36, max: 95, hell: { lanes: 4, cut: 0.3, oncoming: 0.25, rocks: 0.2, curve: 0.6, gap: 0.2 }, say: ['firestorm', 'fire storm', 'rally'] },
];
export const GAMES = DEFS.map((d) => d.id);
// V6.0 (owner, Dec 18 2026): on screen the games show EDITED names; the original names above stay as they are in the source code.
export const SHOWN = {
  racer: 'Midnight Highway', space: 'Comet Chase', runner: 'Forest Sprint', snow: 'Frost Glide', desert: 'Dune Rush', city: 'Glow Street',
  mud: 'Muddy Track', moon: 'Lunar Drive', ocean: 'Deep Blue', sky: 'Cloud Wings', lava: 'Fire Jumps', candy: 'Sweet Sprint', temple: 'Ruins Run',
  f1: 'Kollegala Grand Prix', bike: 'Kaveri Superbike',
  // V7.0 hell fury games
  gp1: 'Pole Position 3D', gpb: 'Apex Hunter 3D', inferno: 'Redline Highway', ghat: 'Monsoon Ghat Fury', canyon: 'Blazing Canyon', split: 'Truck Gap Terror', tunnel: 'Thunder Tunnel', storm: 'Firestorm Rush',
};
export const isHell = (id) => !!defOf(id).hell;
export const isGp = (id) => !!defOf(id).gp;                       // V7.1: the two flagship Grand Prix 3D games
export const shownName = (id) => SHOWN[id] || 'Game';
/** For the voice: the shown name is what people read and say; the original name still works too. */
export const VOICE_DEFS = DEFS.map((d) => ({ id: d.id, name: shownName(d.id), say: [d.name.toLowerCase()].concat(d.say || []) }));
export const NAMES = Object.fromEntries(DEFS.map((d) => [d.id, d.name]));
export const defOf = (id) => DEFS.find((d) => d.id === id) || DEFS[0];
export const mechOf = (id) => defOf(id).mech;
/** V6.0: 'chase' (camera behind, the first 13 games), 'cockpit' (F1 driver seat) or 'bike' (rider's eyes, leans into turns). */
export const viewOf = (id) => defOf(id).view || 'chase';

/** The hotel is busiest 6-10 PM: games stay off then (the button explains why). */
export const rushNow = (d = new Date()) => { const h = d.getHours(); return h >= 18 && h < 22; };

export const lanesOf = (s) => (s && s.lanes) || LANES;
/** tune (V7.0, from the Java game director): { fury: 0.6..1.6 } - how hot the hell games run for this player. */
export const newState = (id, tune) => {
  const d = defOf(id), lanes = (d.hell && d.hell.lanes) || LANES, fury = d.hell ? Math.max(0.6, Math.min(1.6, (tune && tune.fury) || 1)) : 1;
  return { id, kind: mechOf(id), lanes, lane: Math.floor(lanes / 2), y: 0, vy: 0, z: 0, speed: d.speed || 18, max: Math.round((d.max || 42) * (d.hell ? 0.85 + 0.15 * fury : 1)), score: 0, stars: 0, lives: 3, t: 0, things: [], next: 1.2, over: false, hurt: 0,
    hell: d.hell || null, gp: !!d.gp, fury, near: 0, boost: 0, flash: '', flashT: 0 };
};

export const move = (s, dir) => (s.over ? s : { ...s, lane: Math.max(0, Math.min(lanesOf(s) - 1, s.lane + dir)) });
/** The runner jumps; the other two games ignore it. */
export const jump = (s) => (s.kind === 'runner' && !s.over && s.y === 0 ? { ...s, vy: 9 } : s);

/** One step of dt seconds. rng() gives 0..1. Things move toward the player at s.speed; z = how far they still are (0 = at the player). */
export function tick(s, dt, rng = Math.random) {
  if (s.over) return s;
  const n = { ...s, t: s.t + dt, hurt: Math.max(0, s.hurt - dt), score: s.score + dt * s.speed * 0.5, speed: Math.min(s.max || 42, s.speed + dt * (s.max > 42 ? 0.6 : 0.35)) };
  if (n.kind === 'runner') { n.vy -= 24 * dt; n.y = Math.max(0, n.y + n.vy * dt); if (n.y === 0) n.vy = 0; }
  if (s.hell) return hellTick(n, dt, rng);                                         // V7.0: the six hell games have their own step
  n.next -= dt;
  let things = s.things.map((o) => ({ ...o, z: o.z - n.speed * dt }));
  if (n.next <= 0) {
    const lane = Math.floor(rng() * LANES);
    things.push({ lane, z: 120, star: rng() < 0.3 });
    n.next = Math.max(0.35, 1.1 - n.t * 0.01) * (0.6 + rng() * 0.8);
  }
  const keep = [];
  for (const o of things) {
    if (o.z < 1 && o.z > -1.5 && o.lane === n.lane) {
      if (o.star) { n.stars += 1; n.score += 25; continue; }
      if (n.kind === 'runner' && n.y > 1.1) { keep.push(o); continue; }                 // jumped over it
      if (n.hurt === 0) { n.lives -= 1; n.hurt = 1.2; }
      continue;
    }
    if (o.z > -6) keep.push(o);
  }
  n.things = keep;
  if (n.lives <= 0) n.over = true;
  return n;
}

export const label = (s) => (s.gp ? `${Math.round((s.speed / (s.max || 1)) * 330)} km/h  G${gearAndRpm(s.speed, s.max).gear}  ` : '') + `${Math.floor(s.score)} pts  ★${s.stars}  ${'♥'.repeat(Math.max(0, s.lives))}` + (s.hell ? `  ⚡${s.near}${s.boost > 0 ? '  NITRO' : ''}` : '');

// ---- V7.0 hell fury -------------------------------------------------------------------------------------------------------------
export const BOOST_EVERY = 3;          // 3 near misses = nitro
export const BOOST_SECS = 3;
/** Speed the road really moves at (nitro adds 35 %). */
export const roadSpeed = (s) => s.speed * (s.boost > 0 ? 1.35 : 1);

function hellTick(n, dt, rng) {
  const h = n.hell, lanes = lanesOf(n), fury = n.fury || 1;
  n.boost = Math.max(0, n.boost - dt); n.flashT = Math.max(0, n.flashT - dt); if (n.flashT === 0) n.flash = '';
  const v = roadSpeed(n);
  n.score += dt * v * (n.boost > 0 ? 0.5 : 0);                                     // nitro scores double
  n.next -= dt;
  let things = n.things.map((o) => {
    const m = { ...o, z: o.z - (v + (o.on ? o.v : 0)) * dt };                      // wrong-way cars close in faster
    if (m.cut && !m.cutDone && m.z < m.cutAt) { m.lane = Math.max(0, Math.min(lanes - 1, m.lane + m.cut)); m.cutDone = true; }   // the twitch: jumps lanes in front of you
    return m;
  });
  if (n.next <= 0) {
    const lane = Math.floor(rng() * lanes), star = rng() < 0.22;
    const o = { lane, z: 130, star };
    if (!star) {
      if (rng() < (h.cut || 0) * fury) { o.cut = lane === 0 ? 1 : lane === lanes - 1 ? -1 : (rng() < 0.5 ? -1 : 1); o.cutAt = 22 + rng() * 22; }
      if (rng() < (h.oncoming || 0)) { o.on = true; o.v = 18 + rng() * 14; }
      if (rng() < (h.rocks || 0)) o.rock = true;
      if (h.trucks) o.truck = true;
    }
    things.push(o);
    if (!star && rng() < (h.gap || 0) * fury) {                                     // a wall of two: only a thin gap to squeeze through
      const other = (lane + 1 + Math.floor(rng() * (lanes - 1))) % lanes;
      things.push({ lane: other, z: 130 + rng() * 4, truck: !!h.trucks, rock: !!o.rock });
    }
    n.next = Math.max(0.22, (1.0 - n.t * 0.012) / fury) * (0.55 + rng() * 0.7);
  }
  const keep = [];
  for (const o of things) {
    const at = o.z < 1 && o.z > -1.5;
    if (at && o.lane === n.lane) {
      if (o.star) { n.stars += 1; n.score += 25; continue; }
      if (n.hurt === 0) { n.lives -= 1; n.hurt = 1.4; n.boost = 0; n.flash = 'CRASH!'; n.flashT = 0.9; }
      continue;
    }
    if (!o.star && !o.passed && o.z < 0.5 && Math.abs(o.lane - n.lane) === 1) {     // a car flashed past right beside you
      o.passed = true; n.near += 1; n.score += 15 * (o.on ? 2 : 1);
      n.flash = o.on ? 'GOD SAVE ME!' : n.near % BOOST_EVERY === 0 ? 'NITRO!' : 'CLOSE ONE!'; n.flashT = 1.1;
      if (n.near % BOOST_EVERY === 0) n.boost = BOOST_SECS;
    }
    if (o.z > -6) keep.push(o);
  }
  n.things = keep;
  if (n.lives <= 0) { n.over = true; n.flash = 'GOD SAVE ME!'; n.flashT = 2; }
  return n;
}
