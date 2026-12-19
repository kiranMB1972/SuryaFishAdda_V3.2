// V7.0 "hell fury" games - the extra look (hell = the hottest racing). Built from READY-MADE parts, not from scratch:
//   * 3D traffic + roadside trees: Kenney "Starter Kit Racing" models (CC0), loaded with three.js's own GLTFLoader
//   * glow / colour-split / vignette: three.js's own post-processing passes (UnrealBloomPass, RGBShiftShader, VignetteShader)
// Lightweight: models are shared (one copy each, cloned by reference), the glow runs at reduced size, and it switches itself off
// when the PC is too slow (frame time watchdog). Only loaded when one of the six games starts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RGBShiftShader } from 'three/examples/jsm/shaders/RGBShiftShader.js';
import { VignetteShader } from 'three/examples/jsm/shaders/VignetteShader.js';

const KIT = 'assets/sfa-play-kit/';                    // behind the game lock (v6/gamelock): only this app's page gets these files

/** The six worlds. lights = street lamps, rain, embers, tunnel, lava, rocks; bloom = glow strength; curve = hairpin sway. */
export const HELL_LOOK = {
  inferno: { sky: 0x08050f, ground: 0x18181e, side: 0x0d0d12, fog: [0x150612, 10, 95], lamps: 0xff9a2a, bloom: 0.9, traffic: ['r', 'y'] },
  ghat:    { sky: 0x58656d, ground: 0x23272b, side: 0x2f5a2a, fog: [0x6f7b82, 6, 70], rain: true, trees: true, bloom: 0.25, curve: 1, traffic: ['y', 'r'] },
  canyon:  { sky: 0x3a0c04, ground: 0x2e1f1a, side: 0x5a2410, fog: [0x4a1206, 12, 100], lava: true, walls: 0x7a2e14, embers: true, bloom: 0.9, traffic: ['r'] },
  split:   { sky: 0x2a1b3d, ground: 0x1f2026, side: 0x2a3b22, fog: [0x3b2a4a, 14, 110], lamps: 0xffd27a, trees: true, bloom: 0.45, traffic: ['y', 'r'], trucks: true },
  tunnel:  { sky: 0x030306, ground: 0x15151a, side: 0x0a0a0e, fog: [0x050508, 8, 85], tunnel: true, bloom: 1.0, traffic: ['r', 'y'] },
  // V7.1 Grand Prix 3D: a bright daylight circuit (rivals, trees, low glow so the road stays crisp)
  gp1:     { sky: 0x6fb4e8, ground: 0x2c2c32, side: 0x3f8a3a, fog: [0xa9cdee, 25, 150], trees: true, bloom: 0.2, curve: 0.7, traffic: ['r', 'y', 'm'] },
  gpb:     { sky: 0xf0a24a, ground: 0x2e2c30, side: 0x4a7a34, fog: [0xf2c58a, 22, 140], trees: true, bloom: 0.3, curve: 0.8, traffic: ['y', 'r', 'm'] },
  storm:   { sky: 0xb4501c, ground: 0x6a4428, side: 0x8a5a2a, fog: [0xc0662a, 10, 90], embers: true, bloom: 0.55, curve: 0.6, traffic: ['r', 'y', 'm'] },
};

let kitP = null;
/** Loads the four models once per page (shared by every game and every restart). Missing model = a simple box instead (never fails). */
export function loadKit() {
  if (!kitP) {
    const L = new GLTFLoader();
    const one = (n) => new Promise((res) => L.load(KIT + n, (g) => res(g.scene), undefined, () => res(null)));
    kitP = Promise.all(['vehicle-truck-red.glb', 'vehicle-truck-yellow.glb', 'vehicle-motorcycle.glb', 'decoration-forest.glb'].map(one))
      .then(([r, y, m, f]) => ({ r, y, m, f }));
  }
  return kitP;
}

/** Pure: how far a road point at depth d bends sideways on a hairpin (tested). */
export const bendAt = (t, d, curve) => (curve ? Math.sin(t * 0.38) * 7 * curve * Math.min(1, (d / 70) ** 2) : 0);
/** Pure: lane x for a road of n lanes (n = 3 keeps the old spacing of 3). */
export const laneX = (lane, n) => (lane - (n - 1) / 2) * (n >= 5 ? 2.3 : n === 4 ? 2.6 : 3);

/**
 * Adds a world to the scene. Returns { thing(o, slot), update(ctx), render(), dispose() }.
 * slot = one pooled Object3D per obstacle (the engine owns the pool).
 */
export function setupHell({ scene, cam, renderer, id, view, kit, lanes }) {
  const L = HELL_LOOK[id] || HELL_LOOK.inferno;
  scene.background = new THREE.Color(L.sky); scene.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]);
  const extra = [];
  const add = (m, x0) => { m.userData.x0 = x0 == null ? m.position.x : x0; scene.add(m); extra.push(m); return m; };

  // lane lines for 3, 4 or 5 lanes
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
  for (let k = 1; k < lanes; k++) for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3), lineMat); m.rotation.x = -Math.PI / 2;
    m.position.set((laneX(k, lanes) + laneX(k - 1, lanes)) / 2, 0.025, -i * 9); m.userData.move = 9 * 16; add(m);
  }
  // roadside: street lamps (glow), trees (Kenney model), red canyon walls, lava strips, tunnel rings
  if (L.lamps) {
    const pole = new THREE.MeshLambertMaterial({ color: 0x30303a }), bulb = new THREE.MeshBasicMaterial({ color: L.lamps });
    for (let i = 0; i < 12; i++) for (const x of [-7.5, 7.5]) {
      const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), pole); p.position.y = 2.5; g.add(p);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), bulb); b.position.set(x < 0 ? 0.6 : -0.6, 5, 0); g.add(b);
      g.position.set(x, 0, -i * 12); g.userData.move = 144; add(g);
    }
  }
  if (L.trees && kit.f) for (let i = 0; i < 10; i++) for (const x of [-17, 17]) {   // Kenney's forest is a wide cluster: keep it well off the road
    const t = kit.f.clone(); t.scale.setScalar(1.8); t.position.set(x + (Math.random() - 0.5) * 2, 0, -i * 14); t.rotation.y = Math.random() * 6; t.userData.move = 140; add(t);
  }
  if (L.walls) { const wm = new THREE.MeshLambertMaterial({ color: L.walls }); for (let i = 0; i < 14; i++) for (const x of [-10, 10]) { const w = new THREE.Mesh(new THREE.BoxGeometry(3, 6 + Math.random() * 7, 10), wm); w.position.set(x, 3, -i * 10); w.userData.move = 140; add(w); } }
  if (L.lava) { const lm = new THREE.MeshBasicMaterial({ color: 0xff5a14 }); for (const x of [-6.4, 6.4]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 260), lm); s.rotation.x = -Math.PI / 2; s.position.set(x, 0.03, -100); add(s); } }
  if (L.tunnel) {
    const wall = new THREE.MeshLambertMaterial({ color: 0x1c1c22, side: THREE.BackSide }), strip = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 260, 16, 1, true), wall); tube.rotation.x = Math.PI / 2; tube.position.set(0, 2, -100); add(tube);
    for (let i = 0; i < 18; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.12, 4, 24, Math.PI), strip); r.position.set(0, 2, -i * 8); r.userData.move = 144; add(r); }
  }
  // particles: rain streaks or flying embers (one draw call each)
  let parts = null, partKind = '';
  if (L.rain || L.embers) {
    partKind = L.rain ? 'rain' : 'embers';
    const n = L.rain ? 900 : 380, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 30; p[i * 3 + 1] = Math.random() * 14; p[i * 3 + 2] = -Math.random() * 90; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    parts = new THREE.Points(g, new THREE.PointsMaterial({ color: L.rain ? 0xbfd8ff : 0xff8a2a, size: L.rain ? 0.09 : 0.18, transparent: true, opacity: L.rain ? 0.7 : 0.95 }));
    scene.add(parts); extra.push(parts);
  }

  // traffic: one shared model per colour, a light clone per pool slot (geometry/material shared = cheap)
  const pick = (o) => (o.truck || L.trucks ? (o.lane % 2 ? kit.y : kit.r) : view === 'bike' && kit.m && o.lane % 3 === 0 ? kit.m : L.traffic.length > 1 && o.lane % 2 ? kit.y : kit.r);
  const rockGeo = new THREE.DodecahedronGeometry(0.9, 0), rockMat = new THREE.MeshLambertMaterial({ color: 0x5a3a2a });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const thing = (o, slot) => {
    const want = o.rock ? 'rock' : (pick(o) === kit.y ? 'y' : pick(o) === kit.m ? 'm' : 'r') + (o.on ? '-on' : '');
    if (slot.userData.look !== want) {
      while (slot.children.length > 1) slot.remove(slot.children[1]);           // child 0 = the engine's own star / box mesh
      let body;
      if (o.rock) body = new THREE.Mesh(rockGeo, rockMat);
      else {
        const src = pick(o);
        body = src ? src.clone() : new THREE.Mesh(new THREE.BoxGeometry(1.7, 1, 3), new THREE.MeshLambertMaterial({ color: 0xd83a2a }));
        body.scale.setScalar(src === kit.m ? 1.9 : 1.6);
        body.rotation.y = o.on ? 0 : Math.PI;                                    // wrong-way cars face you, headlights on
        if (o.on) for (const x of [-0.45, 0.45]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), headMat); h.position.set(x, 0.5, 1.5); body.add(h); }
      }
      slot.add(body); slot.userData.look = want;
    }
    slot.children[0].visible = !!o.star;
    for (let i = 1; i < slot.children.length; i++) slot.children[i].visible = !o.star;
    if (o.rock && o.z > 25 && o.z < 70) slot.position.y = 0.5 + (o.z - 25) * 0.22;   // rocks fall onto the road
  };

  // the bike's yellow dial and other bright cockpit bits must not glow into a ball
  cam.traverse((o) => { if (o.material && o.material.color && o.material.color.getHex() === 0xffe14d) o.material = new THREE.MeshBasicMaterial({ color: 0x8a7a2a }); });

  // post-processing: glow + colour split + vignette (three.js's own passes); runs at a reduced size; off on a slow PC
  let composer = null, rgb = null, fxOn = true, slowFrames = 0;
  try {
    const size = renderer.getSize(new THREE.Vector2());
    composer = new EffectComposer(renderer); composer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1));
    composer.addPass(new RenderPass(scene, cam));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), L.bloom, 0.4, 0.86));   // threshold 0.86: only lights / lava / sparks glow
    rgb = new ShaderPass(RGBShiftShader); rgb.uniforms.amount.value = 0; composer.addPass(rgb);
    const vig = new ShaderPass(VignetteShader); vig.uniforms.darkness.value = 1.15; vig.uniforms.offset.value = 1.0; composer.addPass(vig);
    composer.addPass(new OutputPass());
  } catch (e) { composer = null; }

  let shake = 0, split = 0;
  return {
    thing,
    curve: L.curve || 0,
    /** ctx = { dt, now, t, s, before, statics: [Object3D...], things: [slot...], baseFov } */
    update({ dt, now, t, s, before, statics, things, baseFov, speed }) {
      if (s.lives < before.lives) { shake = 0.45; split = 0.006; }
      else if (s.near > before.near) { shake = Math.max(shake, 0.18); split = Math.max(split, 0.0025); }
      if (s.boost > 0) split = Math.max(split, 0.0018);
      shake = Math.max(0, shake - dt); split = Math.max(0, split - dt * 0.01);
      if (rgb) rgb.uniforms.amount.value = split;
      cam.position.x += (Math.random() - 0.5) * shake * 0.25; cam.position.y += (Math.random() - 0.5) * shake * 0.18;
      const fov = baseFov + (s.boost > 0 ? 16 : 0) + Math.min(8, speed * 0.06);   // nitro = the world stretches
      if (Math.abs(cam.fov - fov) > 0.1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
      for (const m of extra) if (m.userData.move) { m.position.z += speed * dt; if (m.position.z > 8) m.position.z -= m.userData.move; }
      const c = L.curve || 0;
      if (c) {                                                                      // hairpins: the road ahead swings left and right
        for (const m of extra.concat(statics)) if (m.userData.x0 != null) m.position.x = m.userData.x0 + bendAt(t, -m.position.z, c);
        for (const m of things) if (m.visible) m.position.x += bendAt(t, -m.position.z, c);
        cam.rotateY(-bendAt(t, 40, c) * 0.006);
      }
      if (parts) {
        const a = parts.geometry.attributes.position, arr = a.array;
        for (let i = 0; i < arr.length; i += 3) {
          if (partKind === 'rain') { arr[i + 1] -= dt * 28; arr[i + 2] += speed * dt * 0.6; if (arr[i + 1] < 0) arr[i + 1] += 14; }
          else { arr[i + 1] += dt * 2.5; arr[i + 2] += speed * dt * 0.8; if (arr[i + 1] > 14) arr[i + 1] = 0; }
          if (arr[i + 2] > 4) arr[i + 2] -= 94;
        }
        a.needsUpdate = true;
      }
      if (composer && fxOn) { if (dt > 0.034) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1); if (slowFrames > 60) fxOn = false; }   // ~2 s of slow frames = glow off
    },
    render() { if (composer && fxOn) composer.render(); else renderer.render(scene, cam); },
    resize(w, h) { if (composer) composer.setSize(w, h); },
    dispose() { if (composer) composer.dispose(); },
  };
}
