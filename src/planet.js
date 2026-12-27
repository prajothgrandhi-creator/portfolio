// The planet, its landmarks and the van. Every model is built from code, so
// there are no 3D files to download and nothing borrowed from anyone else.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const R = 14;
export const ROAD_Z = 2.6;
export const STEP = Math.PI / 4; // eight stops, 45 degrees apart

export const C = {
  turf: 0x3f9c7c, turfDark: 0x2f8069, turfLight: 0x5bb38a, road: 0xf6dfb4, line: 0xffffff,
  leaf: 0x1f6b5a, leaf2: 0x2c8a63, trunk: 0x7a4a35, tomato: 0xee5b35, marigold: 0xffb627,
  pink: 0xf59bb0, cream: 0xfff3dc, ink: 0x17322f, slate: 0x52707a, sky: 0x8fd3d6, plum: 0x6b3f69,
  rock: 0x7d9490, water: 0x7fd0db,
};

/* ---------- small building helpers ---------- */
const cache = new Map();
export const mat = (color) => {
  if (!cache.has(color)) cache.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return cache.get(color);
};
// Shared by every window, bulb and flame so night can switch them all on at once.
export const glow = {
  window: new THREE.MeshLambertMaterial({ color: 0xbfe6e2, emissive: 0xffc04d, emissiveIntensity: 0 }),
  bulb: new THREE.MeshLambertMaterial({ color: 0xfff0c2, emissive: 0xffb627, emissiveIntensity: 0.25 }),
};
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const box = (w, h, d, m, x, y, z, r = 0.06) =>
  mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
const cyl = (a, b, h, m, x, y, z, n = 16) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
const ball = (r, m, x, y, z, d = 1) => mesh(new THREE.IcosahedronGeometry(r, d), m, x, y, z);
const rot = (o, x = 0, y = 0, z = 0) => (o.rotation.set(x, y, z), o);
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
const moving = (g) => { g.userData.moving = true; return g; };

function prism(w, h, d, m, x, y, z) { // gable roof
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return mesh(g, m, x, y, z);
}

// Bake all still meshes in a landmark down to one mesh per material.
function bake(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert();
  const byMat = new Map(), used = [];
  (function walk(o) {
    if (o.userData.moving) return;
    if (o.isMesh && !o.material.map) {
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.deleteAttribute('uv');
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(geo);
      used.push(o);
    }
    o.children.forEach(walk);
  })(g);
  used.forEach((o) => o.removeFromParent());
  byMat.forEach((list, m) => g.add(mesh(mergeGeometries(list), m)));
  return g;
}

const up = new THREE.Quaternion(), tilt = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
/** Stand an object on the surface: `a` is the angle round the road, `z` the distance towards the viewer. */
export function place(o, a, z, lift = 0, spin = 0) {
  const s = z / R, c = Math.sqrt(1 - s * s), r = R + lift;
  o.position.set(Math.sin(a) * c * r, Math.cos(a) * c * r, s * r);
  o.quaternion.copy(up.setFromAxisAngle(Z, -a)).multiply(tilt.setFromAxisAngle(X, Math.asin(s)));
  if (spin) o.rotateY(spin);
  return o;
}

function rng(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

function screen(w, h, draw) { // little animated canvas used as a display
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  let last = -1;
  const update = (t, boost) => {
    const f = Math.floor(t * 10);
    if (f === last) return; last = f;
    draw(ctx, f, boost); tex.needsUpdate = true;
  };
  return { material: new THREE.MeshBasicMaterial({ map: tex }), update };
}

/* ---------- landmarks: each returns { group, update(t, dt, act) } ----------
   `act` runs from 1 down to 0 after the visitor clicks the landmark. */
const build = {
  home() {
    const g = group(
      box(3, 1.9, 2.4, C.cream, 0, 0.95, 0),
      prism(3.7, 1.5, 2.9, C.tomato, 0, 1.85, 0),
      box(0.42, 1.2, 0.42, C.plum, 0.95, 2.9, -0.4),
      box(0.72, 1.25, 0.1, C.leaf, 0, 0.66, 1.22),
      ball(0.05, C.marigold, 0.24, 0.65, 1.3),
      box(0.72, 0.66, 0.08, glow.window, -1, 1.05, 1.2), box(0.72, 0.66, 0.08, glow.window, 1, 1.05, 1.2),
      box(0.86, 0.12, 0.24, C.tomato, -1, 0.66, 1.26), box(0.86, 0.12, 0.24, C.tomato, 1, 0.66, 1.26),
      rot(cyl(0.3, 0.3, 0.06, glow.window, 0, 2.5, 1.46), Math.PI / 2),
      box(0.9, 0.1, 0.7, C.road, 0, 0.05, 1.6),
    );
    for (let i = 0; i < 7; i++) if (i !== 3) g.add(box(0.12, 0.6, 0.1, 0xffffff, -2.4 + i * 0.8, 0.3, 2.3));
    g.add(box(1.8, 0.09, 0.06, 0xffffff, -1.6, 0.38, 2.3), box(1.8, 0.09, 0.06, 0xffffff, 1.6, 0.38, 2.3));
    const puffs = [0, 1, 2, 3].map(() => mesh(new THREE.IcosahedronGeometry(0.26, 1), 0xffffff));
    puffs.forEach((p) => { p.castShadow = false; moving(p); g.add(p); });
    return { group: g, update(t, dt, act) {
      puffs.forEach((p, i) => {
        const k = (t * (0.22 + act * 0.5) + i / 4) % 1;
        p.position.set(0.95 + Math.sin(k * 4 + i) * 0.2, 3.5 + k * 2.2, -0.4);
        p.scale.setScalar((0.35 + k) * Math.min(1, (1 - k) * 3) * (1 + act * 0.8));
      });
    } };
  },
  school() {
    const g = group(
      box(4.6, 1.9, 2, C.marigold, 0, 0.95, 0), box(4.9, 0.22, 2.3, C.cream, 0, 1.96, 0),
      box(1.5, 3.4, 2.2, C.cream, 0, 1.7, 0.1),
      mesh(new THREE.ConeGeometry(1.25, 1.2, 4), C.plum, 0, 4, 0.1),
      box(0.7, 1.05, 0.1, C.tomato, 0, 0.55, 1.22),
      box(2, 0.12, 0.7, C.road, 0, 0.06, 1.5),
      rot(cyl(0.48, 0.48, 0.08, 0xffffff, 0, 2.65, 1.22, 24), Math.PI / 2),
      cyl(0.04, 0.04, 3.4, 0xffffff, 3, 1.7, 0.8, 8),
    );
    g.children[3].rotation.y = Math.PI / 4;
    for (const x of [-1.85, -1.15, 1.15, 1.85]) g.add(box(0.46, 0.8, 0.08, glow.window, x, 1.05, 1));
    const hand = moving(group(box(0.06, 0.4, 0.04, C.ink, 0, 0.17, 0))); hand.position.set(0, 2.65, 1.29);
    const hand2 = moving(group(box(0.06, 0.28, 0.04, C.tomato, 0, 0.11, 0))); hand2.position.set(0, 2.65, 1.3);
    const flag = moving(group(box(0.95, 0.55, 0.04, C.tomato, 0.5, 0, 0))); flag.position.set(3, 3.05, 0.8);
    g.add(hand, hand2, flag);
    return { group: g, update(t, dt, act) {
      hand.rotation.z -= dt * (0.6 + act * 24); hand2.rotation.z -= dt * (0.1 + act * 8);
      flag.rotation.y = Math.sin(t * 3) * 0.28;
    } };
  },
  workshop() {
    const colors = ['#ffb627', '#f59bb0', '#8fd3d6', '#fff3dc', '#ee5b35'];
    const s = screen(96, 60, (c, f, act) => {
      c.fillStyle = '#17322f'; c.fillRect(0, 0, 96, 60);
      const n = (f * (act > 0.05 ? 5 : 1)) % 150;
      let used = 0;
      for (let l = 0; l < 8; l++) for (let k = 0, x = 5 + (l % 3) * 6; k < 3; k++) {
        const w = 8 + ((l * 7 + k * 11) % 15), show = Math.max(0, Math.min(w, n - used)); used += 6;
        c.fillStyle = colors[(l + k) % 5]; c.fillRect(x, 5 + l * 6.6, show, 3); x += w + 4;
      }
    });
    const g = group(
      box(4.4, 0.24, 2.6, C.slate, 0, 0.3, 0.2), box(4.1, 0.05, 1.3, C.ink, 0, 0.43, -0.1), box(1.2, 0.05, 0.6, C.cream, 0, 0.43, 1),
      cyl(0.36, 0.3, 0.8, C.tomato, 3, 0.4, 0.8), rot(mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16), C.tomato), 0, 0, 0),
    );
    g.children[4].position.set(3.4, 0.42, 0.8);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) g.add(box(0.36, 0.08, 0.3, r + k === 5 ? C.marigold : C.cream, -1.72 + k * 0.43, 0.48, -0.5 + r * 0.38, 0.03));
    const lid = group(box(4.4, 2.9, 0.18, C.slate, 0, 1.45, 0), mesh(new THREE.PlaneGeometry(4.05, 2.53), s.material, 0, 1.47, 0.1));
    lid.position.set(0, 0.4, -1.05); lid.rotation.x = -0.2; g.add(lid);
    const gear = (r, col) => {
      const a = group(rot(cyl(r, r, 0.3, col, 0, 0, 0, 20), Math.PI / 2), rot(cyl(r * 0.4, r * 0.4, 0.34, C.ink, 0, 0, 0, 16), Math.PI / 2));
      for (let i = 0; i < 9; i++) { const q = (i / 9) * Math.PI * 2; const b = box(0.28, 0.34, 0.3, col, Math.cos(q) * r, Math.sin(q) * r, 0); b.rotation.z = q - Math.PI / 2; a.add(b); }
      return moving(bake(a));
    };
    const g1 = gear(0.9, C.marigold), g2 = gear(0.58, C.pink);
    g1.position.set(-2.7, 1.15, -1.4); g2.position.set(-2.75, 2.75, -1.4); g.add(g1, g2);
    return { group: g, update(t, dt, act) {
      s.update(t, act); const w = dt * (0.5 + act * 7); g1.rotation.z += w; g2.rotation.z -= w * 1.55;
    } };
  },
  arcade() {
    const s = screen(48, 40, (c, f, act) => {
      c.fillStyle = '#2b1533'; c.fillRect(0, 0, 48, 40);
      const dx = Math.abs((f % 16) - 8);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) {
        c.fillStyle = act > 0.05 ? `hsl(${(f * 40 + x * 50) % 360} 90% 65%)` : ['#ffb627', '#f59bb0', '#8fd3d6'][y];
        const px = 3 + x * 7 + dx, py = 4 + y * 7;
        c.fillRect(px, py, 5, 3); c.fillRect(px + (f % 2), py + 3, 1, 1); c.fillRect(px + 4 - (f % 2), py + 3, 1, 1);
      }
      const ship = 22 + Math.round(Math.sin(f / 5) * 15);
      c.fillStyle = '#fff3dc'; c.fillRect(ship, 35, 5, 2); c.fillRect(ship + 2, 33, 1, 2); c.fillRect(ship + 2, 32 - ((f * 4) % 26), 1, 4);
    });
    const body = new THREE.Shape([[-0.9, 0], [0.9, 0], [0.9, 1.5], [1.25, 1.75], [1.15, 1.95], [0.4, 2.15], [0.12, 3.5], [0.75, 3.75], [0.75, 4.35], [-0.9, 4.35]].map((p) => new THREE.Vector2(...p)));
    const side = (x) => { const e = new THREE.ExtrudeGeometry(body, { depth: 0.16, bevelEnabled: false }); return rot(mesh(e, C.tomato, x, 0, 0), 0, -Math.PI / 2); };
    const g = group(
      side(-1.2), side(1.36), box(2.4, 1.55, 1.6, C.plum, 0, 0.8, 0), box(2.4, 2.9, 0.8, C.plum, 0, 2.9, -0.45),
      rot(box(2.4, 0.16, 1, C.marigold, 0, 1.92, 0.75), 0.2),
      box(2.4, 0.58, 0.2, glow.bulb, 0, 4.04, 0.66),
      rot(mesh(new THREE.PlaneGeometry(2.1, 1.3), s.material, 0, 2.86, 0.36), -0.2),
      ball(0.1, C.tomato, 0.3, 2.04, 0.85), ball(0.1, C.pink, 0.6, 2.06, 0.75), ball(0.1, C.sky, 0.86, 2.04, 0.9),
      box(0.5, 0.6, 0.06, C.ink, 0, 0.8, 0.82),
      cyl(0.36, 0.36, 0.12, C.pink, 2.3, 1.05, 0.8), cyl(0.06, 0.06, 1, C.ink, 2.3, 0.5, 0.8), cyl(0.3, 0.3, 0.08, C.ink, 2.3, 0.04, 0.8),
    );
    const stick = moving(group(cyl(0.04, 0.04, 0.36, C.ink, 0, 0.18, 0, 8), ball(0.12, C.tomato, 0, 0.4, 0))); stick.position.set(-0.6, 1.95, 0.8); g.add(stick);
    return { group: g, update(t, dt, act) { s.update(t, act); stick.rotation.z = Math.sin(t * (2 + act * 10)) * 0.35; } };
  },
  rocket() {
    const g = group(cyl(1.7, 1.9, 0.24, C.slate, 0, 0.12, 0, 24), cyl(1.1, 1.1, 0.06, C.marigold, 0, 0.26, 0, 24));
    for (let i = 0; i < 6; i++) g.add(box(0.1, 0.8, 0.1, C.tomato, 2.1, 0.4 + i * 0.75, -0.6), box(0.1, 0.8, 0.1, C.tomato, 2.7, 0.4 + i * 0.75, -0.6), rot(box(0.9, 0.07, 0.07, C.tomato, 2.4, 0.4 + i * 0.75, -0.6), 0, 0, i % 2 ? 0.8 : -0.8));
    g.add(box(1.1, 0.12, 0.3, C.tomato, 1.65, 3.3, -0.6));
    const pts = [[0.5, 0], [0.72, 0.5], [0.82, 1.3], [0.74, 2.3], [0.5, 3.1]].map((p) => new THREE.Vector2(...p));
    const nose = [[0.5, 3.1], [0.28, 3.65], [0.001, 4]].map((p) => new THREE.Vector2(...p));
    const r = group(mesh(new THREE.LatheGeometry(pts, 20), C.cream), mesh(new THREE.LatheGeometry(nose, 20), C.tomato),
      rot(cyl(0.34, 0.34, 0.12, C.marigold, 0, 2.1, 0.74, 20), Math.PI / 2), rot(cyl(0.25, 0.25, 0.14, glow.window, 0, 2.1, 0.76, 20), Math.PI / 2),
      cyl(0.36, 0.5, 0.3, C.ink, 0, -0.1, 0));
    const fin = new THREE.Shape([[0, 0], [0.75, -0.45], [0.75, 0.2], [0, 1.2]].map((p) => new THREE.Vector2(...p)));
    for (let i = 0; i < 4; i++) { const h = group(mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.12, bevelEnabled: false }), C.tomato, 0.62, 0.35, -0.06)); h.rotation.y = i * Math.PI / 2 + 0.5; r.add(h); }
    const ship = moving(bake(r));
    const flame = mesh(new THREE.ConeGeometry(0.42, 1.8, 10), glow.bulb, 0, -1.1, 0); flame.rotation.x = Math.PI; flame.castShadow = false;
    ship.add(flame); g.add(ship);
    return { group: g, duration: 6, update(t, dt, act) {
      const k = 1 - act; // up, a pause off screen, then a soft landing
      let y = 0;
      if (act > 0) y = k < 0.45 ? 22 * Math.pow(k / 0.45, 2.4) : 22 * Math.pow(Math.max(0, 1 - (k - 0.45) / 0.55), 2.4);
      ship.position.y = 0.75 + y; ship.position.x = act > 0 ? Math.sin(t * 40) * 0.03 : 0;
      flame.visible = act > 0; flame.scale.y = 0.8 + Math.sin(t * 50) * 0.25;
    } };
  },
  observatory() {
    const g = group(cyl(1.75, 1.95, 2, C.cream, 0, 1, 0, 24), cyl(1.95, 1.95, 0.2, C.pink, 0, 2.05, 0, 24), box(0.8, 1.25, 0.2, C.plum, 0, 0.62, 1.84));
    for (const a of [-0.9, 0.9]) { const w = box(0.5, 0.6, 0.14, glow.window, Math.sin(a) * 1.82, 1.15, Math.cos(a) * 1.82); w.rotation.y = a; g.add(w); }
    const dome = group(
      mesh(new THREE.SphereGeometry(1.75, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), C.plum, 0, 0, 0),
      rot(mesh(new THREE.TorusGeometry(1.77, 0.09, 6, 24, Math.PI), C.pink), 0, Math.PI / 2 + 0.3), rot(mesh(new THREE.TorusGeometry(1.77, 0.09, 6, 24, Math.PI), C.pink), 0, Math.PI / 2 - 0.3));
    const scope = group(rot(cyl(0.34, 0.26, 2.2, C.marigold, 0, 0, 1.5, 16), Math.PI / 2), rot(cyl(0.42, 0.42, 0.3, C.cream, 0, 0, 2.6, 16), Math.PI / 2), rot(cyl(0.3, 0.3, 0.32, glow.window, 0, 0, 2.62, 16), Math.PI / 2));
    scope.rotation.x = -0.75; scope.position.y = 0.4; dome.add(scope);
    bake(dome); moving(dome); dome.position.y = 2.1; g.add(dome);
    const stars = Array.from({ length: 9 }, (_, i) => { const m = mesh(new THREE.OctahedronGeometry(0.16), glow.bulb); m.castShadow = false; m.userData.a = i; moving(m); g.add(m); return m; });
    return { group: g, update(t, dt, act) {
      dome.rotation.y = 0.7 + Math.sin(t * 0.35) * 0.6 + act * act * Math.PI * 4;
      stars.forEach((m, i) => { const q = (i / 9) * 6.283 + t * 0.5, e = Math.sin(act * Math.PI);
        m.position.set(Math.cos(q) * (1.6 + e * 1.5), 5 + Math.sin(t * 1.3 + i * 2) * 0.3 + e, Math.sin(q) * (1 + e));
        m.scale.setScalar(0.7 + e * 1.4 + Math.sin(t * 4 + i) * 0.15); m.rotation.y = t + i; });
    } };
  },
  camp() {
    const tent = new THREE.Shape([[-1.5, 0], [-0.35, 0], [0, 1.5], [0.35, 0], [1.5, 0], [0, 2.2]].map((p) => new THREE.Vector2(...p)));
    const tg = new THREE.ExtrudeGeometry(tent, { depth: 2.4, bevelEnabled: false }); tg.translate(0, 0, -1.2);
    const g = group(rot(mesh(tg, C.marigold, -1.7, 0, -0.5), 0, 0.35), rot(prism(2.6, 1.95, 2.1, C.plum, -1.72, 0, -0.65), 0, 0.35));
    for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283; g.add(ball(0.2, C.rock, 1.3 + Math.cos(q) * 0.7, 0.1, 0.7 + Math.sin(q) * 0.7, 0)); }
    for (let i = 0; i < 4; i++) g.add(rot(cyl(0.09, 0.09, 1.1, C.trunk, 1.3, 0.24, 0.7, 7), Math.PI / 2 - 0.25, 0, i * 0.8));
    g.add(rot(cyl(0.3, 0.3, 1.8, C.trunk, 2.9, 0.3, 0.3, 10), Math.PI / 2, 0, 0.3), rot(cyl(0.24, 0.24, 1.82, C.road, 2.9, 0.3, 0.3, 10), Math.PI / 2, 0, 0.3));
    const guitar = group(rot(cyl(0.42, 0.42, 0.2, C.tomato, 0, 0.4, 0, 18), Math.PI / 2), rot(cyl(0.32, 0.32, 0.2, C.tomato, 0, 0.92, 0, 18), Math.PI / 2), rot(cyl(0.13, 0.13, 0.22, C.ink, 0, 0.7, 0, 14), Math.PI / 2), box(0.12, 1.2, 0.1, C.trunk, 0, 1.6, 0.06), box(0.22, 0.32, 0.1, C.ink, 0, 2.25, 0.05));
    guitar.position.set(2.5, 0.1, 0.95); guitar.rotation.set(-0.25, -0.2, -0.2); g.add(guitar);
    const flames = [C.tomato, C.marigold].map((c, i) => { const f = mesh(new THREE.ConeGeometry(0.42 - i * 0.16, 1.25 - i * 0.4, 7), new THREE.MeshBasicMaterial({ color: c }), 1.3, 0.75, 0.7 + i * 0.14); f.castShadow = false; moving(f); g.add(f); return f; });
    return { group: g, light: [1.3, 1.4, 1.2], update(t, dt, act) {
      flames.forEach((f, i) => { const s = 1 + act * 1.4; f.scale.set(s * (0.92 + Math.sin(t * 9 + i * 2) * 0.1), s * (1 + Math.sin(t * 13 + i) * 0.16), s); f.position.y = 0.2 + 0.5 * f.scale.y; f.rotation.y = t * 2; });
    } };
  },
  mailbox() {
    const arch = new THREE.Shape(); arch.moveTo(-0.8, 0); arch.lineTo(-0.8, 0.7); arch.absarc(0, 0.7, 0.8, Math.PI, 0, true); arch.lineTo(0.8, 0); arch.closePath();
    const eg = new THREE.ExtrudeGeometry(arch, { depth: 2.6, bevelEnabled: false, curveSegments: 14 }); eg.translate(0, 0, -1.3);
    const dg = new THREE.ExtrudeGeometry(arch, { depth: 0.1, bevelEnabled: false, curveSegments: 14 });
    const g = group(box(0.4, 2, 0.4, C.trunk, 0, 1, 0), box(1.6, 0.16, 0.6, C.trunk, 0, 1.95, 0));
    const b = group(mesh(eg, C.tomato), box(1.2, 0.9, 0.05, C.ink, 0, 0.65, 1.3)); b.position.y = 2; b.rotation.y = 0.85;
    const door = moving(group(mesh(dg, C.marigold), box(0.4, 0.1, 0.12, C.ink, 0, 1.15, 0.12))); door.position.z = 1.32; b.add(door);
    const flag = moving(group(box(0.08, 0.95, 0.14, C.marigold, 0, 0.45, 0), box(0.08, 0.35, 0.55, C.marigold, 0, 0.8, 0.24))); flag.position.set(0.86, 0.6, -0.3); b.add(flag);
    const flap = new THREE.Shape([new THREE.Vector2(-0.5, 0.33), new THREE.Vector2(0.5, 0.33), new THREE.Vector2(0, -0.08)]);
    const letter = moving(group(box(1, 0.66, 0.06, 0xffffff, 0, 0, 0, 0.02), mesh(new THREE.ExtrudeGeometry(flap, { depth: 0.03, bevelEnabled: false }), C.pink, 0, 0, 0.02), ball(0.08, C.tomato, 0, 0, 0.06))); b.add(letter);
    g.add(b);
    for (let i = 0; i < 9; i++) { const q = i / 9 * 6.28; g.add(ball(0.26, i % 2 ? C.pink : C.leaf2, Math.cos(q) * 0.8, 0.15, Math.sin(q) * 0.8)); }
    return { group: g, update(t, dt, act) {
      const e = Math.sin(Math.min(1, act) * Math.PI);
      door.rotation.x = e * 1.7; flag.rotation.x = -e * 1.5 + Math.sin(t * 2) * 0.05;
      letter.position.set(0, 0.6 + e * 2.1, 0.7 + e * 1.5); letter.rotation.y = e * 6.28; letter.visible = act > 0;
    } };
  },
};

/* ---------- the planet ---------- */
export function createPlanet(order, { detail = 1 } = {}) {
  const planet = new THREE.Group();
  const rand = rng(41);

  // ground: smooth where you drive, gently lumpy elsewhere
  const geo = new THREE.IcosahedronGeometry(R, detail < 1 ? 18 : 26);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color();
  const wave = (q) => Math.sin(q.x * 0.55 + 1) * Math.sin(q.y * 0.5 + 2) * Math.sin(q.z * 0.6 + q.x * 0.2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = wave(v), away = THREE.MathUtils.smoothstep(Math.abs(v.z + 0.5), 5.2, 8);
    v.setLength(R + n * away * 0.9); p.setXYZ(i, v.x, v.y, v.z);
  }
  for (let i = 0; i < p.count; i += 3) { // one colour per face
    v.fromBufferAttribute(p, i); const n = wave(v);
    c.set(n > 0.22 ? C.turfLight : n < -0.25 ? C.turfDark : C.turf);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = true; planet.add(ground);

  // ribbons that hug the surface (road and its edges)
  const ribbon = (z0, z1, lift, color) => {
    const pos = [], idx = [], N = 220;
    for (let i = 0; i <= N; i++) for (const z of [z0, z1]) {
      const a = (i / N) * Math.PI * 2, s = z / R, k = Math.sqrt(1 - s * s), r = R + lift; pos.push(Math.sin(a) * k * r, Math.cos(a) * k * r, s * r);
    }
    for (let i = 0; i < N; i++) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); m.receiveShadow = true; planet.add(m);
  };
  ribbon(1.35, 3.85, 0.035, 0xd9b984); ribbon(1.5, 3.7, 0.06, C.road);

  const dummy = new THREE.Object3D();
  const scatter = (g, m, spots, shadow = true) => {
    const im = new THREE.InstancedMesh(g, m, spots.length);
    spots.forEach((s, i) => { place(dummy, s.a, s.z, s.lift || 0, s.spin ?? rand() * 6.28); dummy.scale.setScalar(s.s || 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (s.color) im.setColorAt(i, c.set(s.color)); });
    im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); planet.add(im); return im;
  };
  const paint = (g, color) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); c.set(color); const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const painted = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const free = (a, z) => { // keep landmarks and the road clear
    const near = Math.abs(((a / STEP + 0.5) % 1) - 0.5) * STEP * R;
    return !(z > 0.7 && z < 4.7) && !(near < 3.9 && z > -5.6 && z < 1);
  };
  const spots = (n, z0, z1, s0, s1, extra) => {
    const out = [];
    for (let tries = 0; out.length < n && tries < n * 20; tries++) { const a = rand() * 6.283, z = z0 + rand() * (z1 - z0); if (free(a, z)) out.push({ a, z, s: s0 + rand() * (s1 - s0), ...(extra ? extra() : {}) }); }
    return out;
  };

  scatter(new THREE.BoxGeometry(0.75, 0.03, 0.09), mat(C.line), Array.from({ length: 56 }, (_, i) => ({ a: (i / 56) * 6.283, z: ROAD_Z, lift: 0.075, spin: 1e-6 })), false);

  const T = (g, x, y, z) => g.translate(x, y, z);
  const pine = mergeGeometries([paint(T(new THREE.CylinderGeometry(0.13, 0.17, 0.6, 6), 0, 0.3, 0), C.trunk), paint(T(new THREE.ConeGeometry(0.95, 1.3, 7), 0, 1.1, 0), C.leaf), paint(T(new THREE.ConeGeometry(0.74, 1.15, 7), 0, 1.8, 0), 0x267a60), paint(T(new THREE.ConeGeometry(0.48, 1, 7), 0, 2.5, 0), C.leaf2)]);
  const round = mergeGeometries([paint(T(new THREE.CylinderGeometry(0.11, 0.16, 1.1, 6), 0, 0.55, 0), C.trunk), paint(T(new THREE.IcosahedronGeometry(0.85, 1), 0, 1.7, 0), 0xffffff), paint(T(new THREE.IcosahedronGeometry(0.5, 1), 0.55, 1.35, 0.1), 0xeeeeee)]);
  const bloom = () => ({ color: [C.tomato, C.marigold, C.pink, C.leaf2, C.leaf2][Math.floor(rand() * 5)] });
  scatter(pine, painted, [...spots(46, -9, -0.2, 0.7, 1.25), ...spots(26, 7, 12.5, 0.45, 0.8)]);
  scatter(round, painted, [...spots(26, -8, -0.2, 0.7, 1.15, bloom), ...spots(20, 6.6, 12.5, 0.4, 0.75, bloom)]);
  scatter(new THREE.IcosahedronGeometry(0.4, 0), mat(C.rock), spots(34, -8, 12.8, 0.4, 1.2));
  const flower = mergeGeometries([paint(T(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 4), 0, 0.13, 0), C.leaf), paint(T(new THREE.IcosahedronGeometry(0.1, 0), 0, 0.3, 0), 0xffffff)]);
  scatter(flower, painted, spots(320, -6, 13, 0.8, 1.6, () => ({ color: [0xffffff, C.pink, C.marigold, C.cream][Math.floor(rand() * 4)] })), false);
  const peak = mergeGeometries([paint(T(new THREE.ConeGeometry(2.5, 4.4, 6), 0, 1.8, 0), 0x3b7d78), paint(T(new THREE.ConeGeometry(0.86, 1.5, 6), 0, 3.28, 0), C.cream)]);
  scatter(peak, painted, Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * 6.283 + rand() * 0.3, z: -7.6 - rand() * 1.4, s: 0.75 + rand() * 0.55 })));
  // ponds on the face of the planet, seen from space on the home page
  for (const [a, z, s] of [[0.5, 11.2, 2.1], [2.9, 10.4, 1.7], [4.6, 11, 1.5]]) {
    const d = mesh(new THREE.CylinderGeometry(s, s, 0.7, 18), C.water); d.castShadow = false; place(d, a, z, 0.15); planet.add(d);
  }

  const clouds = new THREE.Group();
  const cg = mergeGeometries([[0, 0, 0, 1], [1, -0.15, 0.1, 0.75], [-1, -0.2, 0, 0.7], [0.4, 0.45, -0.1, 0.7]].map(([x, y, z, s]) => T(new THREE.IcosahedronGeometry(s, 1), x, y, z)));
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(cg, cloudMat); place(m, (i / 9) * 6.283 + rand() * 0.3, -5 - rand() * 3, 4 + rand() * 1.8); m.scale.set(1, 0.62, 0.8).multiplyScalar(0.7 + rand() * 0.6); clouds.add(m); }
  planet.add(clouds);

  const landmarks = order.map((id, i) => {
    const l = build[id](); bake(l.group);
    place(l.group, i * STEP, -1.6);
    l.group.traverse((o) => { o.userData.landmark = i; });
    if (l.light) { l.lamp = new THREE.PointLight(0xff9a3d, 0, 9, 1.6); l.lamp.position.set(...l.light); l.group.add(l.lamp); }
    planet.add(l.group);
    return { ...l, id, act: 0, trigger() { if (this.act <= 0) this.act = 1; } };
  });

  let night = 0;
  return {
    group: planet, landmarks, cloudMat,
    setNight(n) {
      night = n; glow.window.emissiveIntensity = n * 1.1; glow.bulb.emissiveIntensity = 0.25 + n * 0.85;
    },
    update(t, dt) {
      clouds.rotation.z = -t * 0.012;
      for (const l of landmarks) {
        if (l.act > 0) l.act = Math.max(0, l.act - dt / (l.duration || 2.4));
        l.update(t, dt, l.act);
        if (l.lamp) l.lamp.intensity = (0.15 + night) * (16 + Math.sin(t * 11) * 3) * (1 + l.act);
      }
    },
  };
}

/* ---------- the van ---------- */
export function createVan() {
  const body = group(
    box(2.5, 0.62, 1.16, C.tomato, 0, 0.66, 0, 0.2), box(2.36, 0.72, 1.08, C.cream, -0.04, 1.2, 0, 0.24),
    box(2.52, 0.09, 1.18, C.marigold, 0, 0.92, 0, 0.04),
    box(0.1, 0.42, 0.84, glow.window, 1.13, 1.24, 0),
    box(0.1, 0.16, 1.2, 0xffffff, 1.24, 0.5, 0), box(0.1, 0.16, 1.2, 0xffffff, -1.24, 0.5, 0),
    box(1.7, 0.06, 0.96, C.trunk, -0.1, 1.64, 0), box(0.62, 0.32, 0.66, C.plum, -0.6, 1.83, 0), box(0.5, 0.24, 0.6, C.pink, 0.05, 1.79, 0),
    rot(cyl(0.12, 0.12, 0.8, C.sky, 0.5, 1.79, 0, 10), Math.PI / 2),
  );
  for (const z of [0.55, -0.55]) for (const x of [-0.72, -0.08, 0.58]) body.add(box(0.5, 0.38, 0.06, glow.window, x, 1.25, z));
  for (const z of [0.36, -0.36]) { body.add(rot(cyl(0.14, 0.14, 0.08, glow.bulb, 1.27, 0.74, z), 0, 0, Math.PI / 2)); body.add(box(0.05, 0.12, 0.18, C.tomato, -1.26, 0.8, z)); }
  bake(body);
  const wheels = [];
  for (const x of [-0.76, 0.78]) for (const z of [0.52, -0.52]) {
    const w = group(rot(cyl(0.3, 0.3, 0.22, C.ink, 0, 0, 0, 18), Math.PI / 2), rot(cyl(0.16, 0.16, 0.24, C.cream, 0, 0, 0, 12), Math.PI / 2), box(0.24, 0.06, 0.26, C.slate, 0, 0, 0, 0.02));
    w.position.set(x, 0.3, z); wheels.push(bake(w));
  }
  const van = group(body, ...wheels);
  const beam = new THREE.SpotLight(0xffdf9e, 0, 12, 0.5, 0.7, 1.1); beam.position.set(1.3, 0.8, 0); beam.target.position.set(6, -0.8, 0); van.add(beam, beam.target);
  return { group: van, body, wheels, beam };
}
