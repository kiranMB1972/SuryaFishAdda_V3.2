// V5.0 games - the 3D drawing. Loaded ONLY when the Games window opens (three.js is a separate lazy chunk). Simple low-poly shapes, one light, pixel ratio capped.
import * as THREE from 'three';
import { newState, move, jump, tick, LANES, mechOf, viewOf, isHell, lanesOf, roadSpeed, defOf } from './gameRules.js';
import { setupHell, loadKit, laneX, HELL_LOOK } from './hellScene.js';   // V7.0: the six hell fury worlds (ready-made parts)
import { startEngine } from './engineSound.js';   // V6.0: live engine sound for the F1 / bike driver-seat games

const THEME = {
  racer: { sky: 0x0b1030, ground: 0x23262f, thing: 0xff3b3b, me: 0x2fe0a5, fog: 0x0b1030 },
  space: { sky: 0x02030a, ground: 0x050816, thing: 0x9a9fb5, me: 0x6ec1ff, fog: 0x02030a },
  runner: { sky: 0x86d9ff, ground: 0x3f9b4a, thing: 0x7a4b24, me: 0xffc233, fog: 0x86d9ff },
};
// V5.2: the ten extra worlds are colours + a thing shape on one of the three mechanics (sky, ground, obstacle, player, optional shape)
Object.assign(THEME, {
  snow: { sky: 0xcfe8ff, ground: 0xf4f8ff, thing: 0x5b4a3a, me: 0xe8453c, fog: 0xcfe8ff },
  desert: { sky: 0xffd9a0, ground: 0xd9b26a, thing: 0x8a5a2b, me: 0x2a7de1, fog: 0xffd9a0 },
  city: { sky: 0x12002b, ground: 0x1a1030, thing: 0xff2fb3, me: 0x2ff3ff, fog: 0x12002b },
  mud: { sky: 0x9fb8a0, ground: 0x6b4a2b, thing: 0x3b3b3b, me: 0xf2c230, fog: 0x9fb8a0 },
  moon: { sky: 0x05060d, ground: 0x8b8b92, thing: 0x55555c, me: 0xffffff, fog: 0x05060d },
  ocean: { sky: 0x0a4d7a, ground: 0x0c6a9c, thing: 0xff6fa8, me: 0xffb03a, fog: 0x0a4d7a },
  sky: { sky: 0x7fc8ff, ground: 0xbfe6ff, thing: 0xffffff, me: 0xff5a5a, fog: 0x7fc8ff },
  lava: { sky: 0x2b0a08, ground: 0x4a1a10, thing: 0xff6a1a, me: 0x7be0ff, fog: 0x2b0a08 },
  candy: { sky: 0xffd0ec, ground: 0xff9fd6, thing: 0x7a3fff, me: 0xfff06a, fog: 0xffd0ec },
  temple: { sky: 0x6fb36f, ground: 0x8a7a4a, thing: 0x4b4b4b, me: 0xd9442b, fog: 0x6fb36f },
  // V6.0 driver-seat games: a sunny race track, and a sunset highway for the bike
  f1: { sky: 0x8fcbff, ground: 0x2b2d33, thing: 0xd8232a, me: 0xd8232a, fog: 0xbfe0ff, side: 0x3f9b4a },
  bike: { sky: 0xffb27a, ground: 0x34363c, thing: 0x2a6fd6, me: 0x111111, fog: 0xffc79a, side: 0x6b8f3a },
});
// V7.0: the six hell worlds take their base colours from hellScene.HELL_LOOK
Object.keys(HELL_LOOK).forEach((k) => { const L = HELL_LOOK[k]; THEME[k] = { sky: L.sky, ground: L.ground, thing: 0xd83a2a, me: 0xd8232a, fog: L.fog[0], side: L.side }; });
const LX = (lane) => (lane - 1) * 3;

export async function start(canvas, id, onScore, opts = {}) {   // V7.0: async - a hell game first loads its 3D models (once per page)
  // V6.0 game lock: runs only inside the Surya Fish Adda page that loaded it (main.jsx marks it), never on its own or in another site
  if (typeof window === 'undefined' || window.__fishaddaApp !== 'v6' || window.top !== window.self) throw new Error('Games open only inside Surya Fish Adda (port 8093)');
  const th = THEME[id]; const kind = mechOf(id); const view = viewOf(id); const seat = view !== 'chase';
  const hell = isHell(id), kit = hell ? await loadKit() : null;
  const lanesN = hell ? lanesOf(newState(id)) : LANES;
  const LXg = (lane) => (hell ? laneX(lane, lanesN) : LX(lane));                  // V7.0: 3, 4 or 5 lanes
  // V6.0: the two driver-seat games draw smoother (antialias, sharper pixels) - they are the HD ones; the 13 others stay as light as before
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: seat, powerPreference: seat ? 'default' : 'low-power' });
  renderer.setPixelRatio(Math.min(seat ? 2 : 1.5, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(th.sky); scene.fog = new THREE.Fog(th.fog, 25, 110);
  const cam = new THREE.PerspectiveCamera(seat ? 72 : 60, 1, 0.05, 200); cam.position.set(0, 4.2, 9); cam.lookAt(0, 1, -12);
  scene.add(cam);   // V6.0: the cockpit / handlebars hang on the camera
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(4, 10, 6); scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 260), new THREE.MeshLambertMaterial({ color: th.ground }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -100; scene.add(ground);
  const stripes = []; const stripeMat = new THREE.MeshBasicMaterial({ color: kind === 'runner' ? 0xe8d9a0 : 0xdddddd });
  for (let i = 0; i < 16; i++) for (const x of [-1.5, 1.5]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 3), stripeMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, -i * 9); scene.add(m); stripes.push(m);
  }
  if (kind === 'space' && id !== 'ocean' && id !== 'sky') { const p = new Float32Array(600); for (let i = 0; i < 600; i++) p[i] = (Math.random() - 0.5) * 160; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 }))); }

  // V6.0 driver seat: kerbs, roadside things that rush past, and what you see of your own machine
  const side = [], kerbs = [];
  let snd = null;
  if (seat) {
    const kerbA = new THREE.MeshBasicMaterial({ color: 0xd8232a }), kerbB = new THREE.MeshBasicMaterial({ color: 0xf4f4f4 });
    for (let i = 0; i < 40; i++) for (const x of [-5.1, 5.1]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 1.5), i % 2 ? kerbA : kerbB); k.position.set(x, 0.03, -i * 1.5 * 2); scene.add(k); kerbs.push(k); }
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(120, 260), new THREE.MeshLambertMaterial({ color: th.side })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.02, -100); scene.add(grass);
    const sideGeo = view === 'cockpit' ? new THREE.BoxGeometry(1.2, 2.6, 6) : new THREE.ConeGeometry(1.1, 4.2, 7);
    const sideMat = new THREE.MeshLambertMaterial({ color: view === 'cockpit' ? 0xe8e8ee : 0x2f6b2a });
    for (let i = 0; i < 18; i++) for (const x of [-9, 9]) { const m = new THREE.Mesh(sideGeo, sideMat); m.position.set(x + (Math.random() - 0.5) * 3, view === 'cockpit' ? 1.3 : 2.1, -i * 8); scene.add(m); side.push(m); }
    const dark = new THREE.MeshLambertMaterial({ color: 0x15151a }), paint = new THREE.MeshLambertMaterial({ color: th.me });
    if (view === 'cockpit') {
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 2.2), paint); nose.position.set(0, -0.62, -1.9); cam.add(nose);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 20, Math.PI), dark); halo.position.set(0, -0.12, -0.75); cam.add(halo);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), dark); post.position.set(0, -0.35, -1.25); cam.add(post);
      for (const x of [-0.95, 0.95]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.32, 14), dark); w.rotation.z = Math.PI / 2; w.position.set(x, -0.62, -1.75); cam.add(w); }
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 18), dark); wheel.position.set(0, -0.48, -0.6); cam.add(wheel);
    } else {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 0.9), paint); tank.position.set(0, -0.78, -0.75); cam.add(tank);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), dark); bar.rotation.z = Math.PI / 2; bar.position.set(0, -0.48, -0.95); cam.add(bar);
      const dial = new THREE.Mesh(new THREE.CircleGeometry(0.11, 18), new THREE.MeshBasicMaterial({ color: 0xffe14d })); dial.position.set(0, -0.42, -0.9); cam.add(dial);
    }
    snd = startEngine(view, opts.sound || 'normal');
    if (hell) { side.forEach((m) => { m.visible = false; }); kerbs.forEach((m) => { m.userData.x0 = m.position.x; }); }   // V7.0: hell worlds bring their own roadside
  }
  const fx = hell ? setupHell({ scene, cam, renderer, id, view, kit, lanes: lanesN }) : null;   // V7.0
  if (hell) stripes.forEach((m) => { m.visible = false; });                         // hell worlds draw lane lines for 3-5 lanes
  const grip = hell ? (defOf(id).hell.grip || 1) : 1;

  const meGeo = kind === 'space' ? new THREE.ConeGeometry(0.9, 2.4, 4) : kind === 'runner' ? new THREE.CapsuleGeometry(0.5, 1, 4, 8) : new THREE.BoxGeometry(1.6, 0.8, 3);
  const me = new THREE.Mesh(meGeo, new THREE.MeshLambertMaterial({ color: th.me })); if (kind === 'space') me.rotation.x = -Math.PI / 2; scene.add(me);
  const thingGeo = kind === 'space' ? new THREE.IcosahedronGeometry(1.2, 0) : kind === 'runner' ? new THREE.CylinderGeometry(0.7, 0.7, 1.2, 8) : new THREE.BoxGeometry(1.7, 1, 3);
  const thingMat = new THREE.MeshLambertMaterial({ color: th.thing });
  const starGeo = new THREE.OctahedronGeometry(0.6, 0); const starMat = new THREE.MeshBasicMaterial({ color: 0xffe14d });
  const pool = []; const used = (n) => { while (pool.length < n) {
    let m;
    if (hell) { m = new THREE.Group(); m.add(new THREE.Mesh(starGeo, starMat)); }    // V7.0: slot = star + (Kenney model / rock), set by fx.thing
    else m = new THREE.Mesh(thingGeo, thingMat);
    m.visible = false; scene.add(m); pool.push(m); } return pool; };

  let s = newState(id, opts.tune), raf = 0, last = 0, alive = true, lastScore = '', lastFrame = performance.now(), camX = 0, sndAt = 0;
  const resize = () => { const w = canvas.clientWidth || 320, h = canvas.clientHeight || 240; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (fx) fx.resize(w, h); };
  resize(); window.addEventListener('resize', resize);

  const frame = (now) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const before = s; s = tick(s, dt);
    if (snd) { if (s.lives < before.lives) snd.crash(s.lives <= 0); if (s.stars > before.stars) snd.star(); if (s.near > (before.near || 0) && snd.near) snd.near(); }   // V6.1 / V7.0: crash, star, near-miss
    const v = hell ? roadSpeed(s) : s.speed;                                         // V7.0: nitro moves the world faster
    lastFrame = now;                                                                  // V6.0: the Games window's 5-second watchdog reads this
    me.position.set(LXg(s.lane), (kind === 'space' ? 1.2 : 0.5) + s.y, 0);
    me.visible = !seat && (s.hurt === 0 || Math.floor(now / 90) % 2 === 0);
    if (seat) {                                                                        // V6.0: you ARE the car / the rider
      const tx = LXg(s.lane); camX += (tx - camX) * Math.min(1, dt * 9 * grip);   // V7.0: grip < 1 = slippery (monsoon ghat)
      const eye = view === 'cockpit' ? 1.0 : 1.45;
      cam.position.set(camX, eye + (s.hurt > 0 ? Math.sin(now / 30) * 0.05 : 0), 0.6);
      cam.lookAt(camX, eye - 0.35, -30);
      if (view === 'bike') cam.rotateZ((camX - tx) * 0.09);                            // the bike leans into the lane change
      kerbs.forEach((m) => { m.position.z += v * dt; if (m.position.z > 3) m.position.z -= 120; });
      side.forEach((m) => { m.position.z += v * dt; if (m.position.z > 6) m.position.z -= 144; });
      if (snd && now - sndAt > 90) { sndAt = now; snd.set(s.speed, s.max, s.over, s.boost > 0); }
    }
    const list = used(s.things.length);
    list.forEach((m, i) => {
      const o = s.things[i];
      if (!o) { m.visible = false; return; }
      m.visible = true;
      if (hell) { m.position.set(LXg(o.lane), o.star ? 1.2 : 0, -o.z); fx.thing(o, m); m.children[0].rotation.y = now / 300; return; }   // V7.0
      m.position.set(LX(o.lane), o.star ? 1.2 : seat ? 0.5 : 0.7, -o.z);
      m.geometry = o.star ? starGeo : thingGeo; m.material = o.star ? starMat : thingMat; m.rotation.y = o.star ? now / 300 : 0;
    });
    stripes.forEach((m) => { m.position.z += v * dt; if (m.position.z > 9) m.position.z -= 144; });
    if (fx) { fx.update({ dt, now, t: s.t, s, before, statics: kerbs, things: list, baseFov: 72, speed: v }); fx.render(); }   // V7.0
    else renderer.render(scene, cam);
    const txt = s.over ? 'over' : String(Math.floor(s.score)) + '|' + s.stars + '|' + s.lives + '|' + (s.flash || '') + '|' + (s.boost > 0 ? 1 : 0);
    if (txt !== lastScore) { lastScore = txt; onScore(s); }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    left: () => { const l = s.lane; s = move(s, -1); if (snd && s.lane !== l) snd.turn(Math.min(1, s.speed / (s.max || 1))); }, right: () => { const l = s.lane; s = move(s, 1); if (snd && s.lane !== l) snd.turn(Math.min(1, s.speed / (s.max || 1))); }, jump: () => { s = jump(s); },   // V6.1: tyre screech on a lane change
    lastFrame: () => lastFrame,
    stop: () => { alive = false; cancelAnimationFrame(raf); if (snd) snd.stop(); snd = null; if (fx) fx.dispose(); window.removeEventListener('resize', resize); renderer.dispose(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}
