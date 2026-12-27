// The tech stack as a pile of glossy balls. Everything pulls them together, your pointer
// knocks them apart, and they bump, spin and settle. The small physics engine is below.
import * as THREE from 'three';
import { damp, reduced } from './util.js';
import { NAMES, skin } from './logos.js';

const { clamp, lerp } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export async function createBalls(gl, small) {
  const rest = () => new Promise((r) => setTimeout(r, 24)), skins = []; for (const n of NAMES) { skins.push(skin(n, small ? 320 : 512)); await rest(); } // painted one at a time so the page keeps moving
  const N = small ? 22 : 30, sizes = [0.8, 1.02, 0.88, 1.12, 0.96];
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32.5, 1, 1, 120);

  /* ---------- light: a white softbox above, and an orange one behind the right shoulder ---------- */
  const room = new THREE.Scene(), panel = (color, k, w, h, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); room.add(o); return o; };
  room.background = new THREE.Color(0x17100c); panel(0xfff4e8, 9, 7, 5, -4, 7, 5); panel(0xffe3c8, 2.2, 5, 7, -8, 0, 3); const side = panel(0xff7a1a, 12, 3, 8, 8, 2, -4), under = panel(0xff5a10, 4, 9, 3, 1, -7, -1);
  const pm = new THREE.PMREMGenerator(gl); let env = pm.fromScene(room); scene.environment = env.texture; scene.environmentIntensity = 0.74;
  const KEY = V(-0.42, 0.78, 0.62).normalize(), key = new THREE.DirectionalLight(0xfff6ee, 2.35), rim = new THREE.DirectionalLight(0xff7420, 2.6); key.position.copy(KEY); rim.position.set(0.9, 0.55, -0.62); scene.add(key, rim);
  const lamp = new THREE.PointLight(0xff8a30, 0, 9, 1.4); scene.add(lamp);

  /* ---------- the balls: each one is shaded by its neighbours, worked out exactly from the spheres ---------- */
  const all = { value: Array.from({ length: N }, () => new THREE.Vector4(0, 99, 0, 0.1)) }, geo = new THREE.SphereGeometry(1, small ? 40 : 56, small ? 28 : 40);
  const mats = NAMES.map((n, k) => {
    const map = new THREE.CanvasTexture(skins[k]); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const mt = small ? new THREE.MeshStandardMaterial({ map, roughness: 0.34 }) : new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.12 });
    mt.onBeforeCompile = (s) => { s.uniforms.all = all;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 at;').replace('#include <project_vertex>', '#include <project_vertex>\nat=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 at; uniform vec4 all[${N}];`).replace('#include <aomap_fragment>', `
        vec3 gn=inverseTransformDirection(normal,viewMatrix), L=vec3(${KEY.toArray().map((x) => x.toFixed(4)).join(',')}); float open=1., sun=1.;
        for(int i=0;i<${N};i++){ vec3 d=all[i].xyz-at; float q=dot(d,d), r=all[i].w, l=sqrt(q); if(l<r*.9||l>r*7.) continue;
          open*=1.-.92*max(dot(gn,d)/l,0.)*min(r*r/q,1.);
          float a=dot(d,L); if(a>0.&&dot(gn,d)>-.2*l){ float c=sqrt(max(q-a*a,0.))/r; sun*=mix(1.,smoothstep(.55,1.12,c),smoothstep(0.,.5*r,a)); } }
        vec3 shade=pow(vec3(open),vec3(.82,1.12,1.3));
        reflectedLight.indirectDiffuse*=shade; reflectedLight.indirectSpecular*=open; reflectedLight.directDiffuse*=mix(vec3(1.),shade,.6)*mix(.34,1.,sun); reflectedLight.directSpecular*=sun;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=open; clearcoatSpecularDirect*=sun;
        #endif`); };
    mt.customProgramCacheKey = () => 'ball'; return mt;
  });
  const list = Array.from({ length: N }, (_, i) => {
    const r = sizes[(i * 3 + (i >> 2)) % 5], o = new THREE.Mesh(geo, mats[i % NAMES.length]); o.frustumCulled = false; scene.add(o); const e = new THREE.Euler((rnd() - 0.5) * 0.8, (rnd() - 0.5) * 1.1, (rnd() - 0.5) * 0.9);
    return { o, r0: r, r, m: r ** 3, kind: i % NAMES.length, twin: i >= NAMES.length, p: V((rnd() - 0.5) * 26, -8 - rnd() * 6, (rnd() - 0.5) * 6), v: V(), w: V((rnd() - 0.5) * 4, (rnd() - 0.5) * 4, 0), rest: new THREE.Quaternion().setFromEuler(e) };
  });

  /* ---------- physics ---------- */
  const home = V(4, 0, 0), mouse = { p: V(0, 0, 0), v: V(), r: 0, x: 0, y: 0, on: false }, pull = { x: 11, y: 11, k: 1 }, s = { on: false, stack: 0, show: false, away: 0, side: -1, pick: -1, view: 20.7, tall: 11.66 };
  const mid = V(), d = V(), n = V(), rel = V(), ta = V(), tb = V(), q = new THREE.Quaternion(), dq = new THREE.Quaternion(), HALF = new THREE.Quaternion(0, 1, 0, 0), FACE = new THREE.Quaternion();
  // b is another ball, or the pointer, which nothing can push; a called ball shoulders its way through
  function hit(a, b, mov) {
    d.copy(b.p).sub(a.p); const R = a.r + b.r, L2 = d.lengthSq(); if (L2 >= R * R || L2 < 1e-8) return;
    const L = Math.sqrt(L2), ia = a.lead ? 0.04 / a.m : 1 / a.m, ib = mov ? (b.lead ? 0.04 / b.m : 1 / b.m) : 0, sum = ia + ib; n.copy(d).divideScalar(L);
    const fix = (R - L) * (mov ? 0.45 : 0.3) / sum; a.p.addScaledVector(n, -fix * ia); if (mov) b.p.addScaledVector(n, fix * ib);
    rel.copy(mov ? b.v : b.v).sub(a.v); const vn = rel.dot(n); if (vn >= 0) return;
    const j = (-(1 + (vn < -1.5 ? 0.35 : 0)) * vn) / sum; a.v.addScaledVector(n, -j * ia); if (mov) b.v.addScaledVector(n, j * ib);
    // rubbing turns sliding into spin
    ta.crossVectors(a.w, n).multiplyScalar(a.r); if (mov) ta.add(tb.crossVectors(b.w, n).multiplyScalar(b.r)); rel.addScaledVector(n, -vn).sub(ta); const slip = rel.length(); if (slip < 1e-4) return;
    const f = Math.min(slip / (sum * 3.5), 0.35 * j); rel.multiplyScalar(f / slip); a.v.addScaledVector(rel, ia); if (mov) b.v.addScaledVector(rel, -ib);
    tb.crossVectors(n, rel); a.w.addScaledVector(tb, 2.5 * ia / a.r); if (mov) b.w.addScaledVector(tb, 2.5 * ib / b.r);
  }
  function step(h) {
    mid.set(0, 0, 0); for (const b of list) mid.addScaledVector(b.p, 1 / N); mid.sub(home).multiplyScalar(-2.5 * h); // the pile as a whole drifts to its place
    for (const b of list) {
      const mine = b.lead = b.kind === s.pick && !b.twin && s.on; b.v.add(mid); d.copy(home).sub(b.p); if (mine) d.z += 5;
      const L = Math.max(d.length(), 1.1), k = pull.k * (mine ? 5.5 : 1) / L; b.v.x += d.x * pull.x * k * h; b.v.y += d.y * pull.y * k * h; b.v.z += d.z * 11 * k * h; b.v.multiplyScalar(Math.exp(-(mine ? 4.5 : lerp(1.9, 1.05, s.stack)) * h)); b.p.addScaledVector(b.v, h);
      b.r = lerp(b.r, b.r0 * (mine ? 1.45 : 1), 1 - Math.exp(-7 * h)); b.m = b.r ** 3;
      // a gentle wish to show its face, or its back, which carries the same mark
      q.copy(mine ? FACE : b.rest); if (Math.abs(q.dot(b.o.quaternion)) < Math.abs(dq.copy(q).multiply(HALF).dot(b.o.quaternion))) q.copy(dq);
      dq.copy(b.o.quaternion).invert().premultiply(q); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const S = Math.sqrt(Math.max(1 - dq.w * dq.w, 1e-9)), A = 2 * Math.acos(Math.min(1, dq.w)) * (mine ? 30 : 2.4) * h / S; b.w.x += dq.x * A; b.w.y += dq.y * A; b.w.z += dq.z * A;
      b.w.multiplyScalar(Math.exp(-(mine ? 8 : 1.5) * h)); const W = b.w.length(); if (W > 1e-4) b.o.quaternion.premultiply(dq.setFromAxisAngle(ta.copy(b.w).divideScalar(W), W * h)).normalize();
    }
    for (let i = 0; i < N; i++) { for (let j = i + 1; j < N; j++) hit(list[i], list[j], true); if (mouse.r > 0.05) hit(list[i], mouse, false); }
  }

  /* ---------- the big title stands behind the balls ---------- */
  const title = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); title.position.z = -3.4; title.renderOrder = -1; scene.add(title); let ratio = 5, tint = '#ff7a1a', ink = '#fbf3ea', paper = false, look = null;
  function letter(two) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), F = 300, set = () => { c.font = `780 ${F}px "Archivo Variable",sans-serif`; if ('fontStretch' in c) c.fontStretch = 'expanded'; if ('letterSpacing' in c) c.letterSpacing = -0.04 * F + 'px'; c.textBaseline = 'alphabetic'; };
    set(); const a = two ? 'My tech' : 'My tech ', wa = c.measureText(a).width, wb = c.measureText('stack').width, w = two ? Math.max(wa, wb) : wa + wb; cv.width = Math.ceil(w + 30); cv.height = F * (two ? 2.05 : 1.12); set();
    c.fillStyle = ink; c.fillText(a, two ? (w - wa) / 2 : 6, F * 0.86); c.fillStyle = tint; c.fillText('stack', two ? (w - wb) / 2 : 6 + wa, F * (two ? 1.8 : 0.86));
    title.material.map?.dispose(); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; title.material.map = tx; title.material.needsUpdate = true; ratio = cv.width / cv.height;
  }

  /* the small light you carry */
  const spark = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, c: { value: new THREE.Color(1, 0.26, 0.03) } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float k; uniform vec3 c; void main(){ float l=length(v); gl_FragColor=vec4((mix(c,vec3(1.),.55)*smoothstep(.34,.30,l)*1.1+c*(exp(-l*2.6)*.5)*smoothstep(2.5,1.4,l))*k,0.); }' })); scene.add(spark);

  /* drawn at full smoothness on its own sheet, then laid over the page */
  const sheet = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), size = new THREE.Vector2(), lay = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  lay.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { map: { value: sheet.texture } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D map; void main(){ vec4 c=texture2D(map,v); c.rgb=min(c.rgb,1.); gl_FragColor=vec4(mix(c.rgb*12.92,1.055*pow(max(c.rgb,1e-5),vec3(.41667))-.055,step(.0031308,c.rgb)),c.a); }' }))); lay.children[0].frustumCulled = false;

  const point = (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = 1 - (e.clientY / innerHeight) * 2; mouse.on = true; };
  addEventListener('pointermove', (e) => e.pointerType !== 'touch' && point(e), { passive: true }); document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; });
  for (const t of ['touchstart', 'touchmove']) addEventListener(t, (e) => { const fresh = !mouse.on; point(e.touches[0]); if (fresh) mouse.p.set((mouse.x * s.view) / 2, (mouse.y * s.tall) / 2, 0); }, { passive: true }); for (const t of ['touchend', 'touchcancel']) addEventListener(t, () => { mouse.on = false; }, { passive: true });

  let wide = true, first = true, hold = 0;
  const self = {
    state: s, names: NAMES, list,
    layout(asp) {
      wide = asp > 1.1; cam.aspect = asp; cam.position.z = 20 * Math.max(1, (wide ? 1.76 : 0.98) / asp); cam.updateProjectionMatrix(); s.tall = 2 * Math.tan((32.5 * Math.PI) / 360) * cam.position.z; s.view = s.tall * asp; letter(!wide);
      const w = s.view * (wide ? 0.74 : 0.86) * (1 + 3.4 / cam.position.z); title.scale.set(w, w / ratio, 1); title.position.y = s.tall * (wide ? 0.17 : 0.2);
    },
    /** where: 0 the list, 1 the big title, null somewhere else; side: which way the page went */
    update(dt, where, side) {
      const on = where !== null; if (on) s.away = 0; else { s.away += dt; s.side = side; } s.on = on; s.show = on || s.away < 1.25; if (!s.show) { if (!first && s.away < 9) { s.away = 9; list.forEach((b) => b.v.multiplyScalar(0.1)); } return false; }
      s.stack = damp(s.stack, where === 1 ? 1 : 0, 3.2, dt); const big = where === 1;
      if (on) home.set(big || !wide ? 0 : s.view * 0.255, wide ? (big ? -s.tall * 0.085 : -s.tall * 0.03) : big ? -s.tall * (0.1 + clamp((cam.aspect - 0.5) * 0.56, 0, 0.16)) : -s.tall * 1.15, 0); else home.y = s.side * s.tall * 1.5;
      pull.x = big ? 7 : 12; pull.y = big ? 30 : 12; pull.k = on ? 1 : 3.2;
      const go = mouse.on && on && !reduced && (big || (wide && mouse.x > 0.08)); hold = damp(hold, go ? 1 : 0, go ? 9 : 6, dt); mouse.r = 1.75 * hold * (wide ? 1 : 0.85);
      ta.copy(mouse.p); mouse.p.x = damp(mouse.p.x, (mouse.x * s.view) / 2, 13, dt); mouse.p.y = damp(mouse.p.y, (mouse.y * s.tall) / 2, 13, dt); mouse.v.copy(mouse.p).sub(ta).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 26);
      if (reduced) { if (first || self.last !== where) for (let i = 0; i < 700; i++) step(1 / 90); self.last = where; } else { const k = 3; for (let i = 0; i < k; i++) step(dt / k); } first = false;
      list.forEach((b, i) => { b.o.position.copy(b.p); b.o.scale.setScalar(b.r); all.value[i].set(b.p.x, b.p.y, b.p.z, b.r); });
      title.material.opacity = clamp(s.stack * 1.6 - 0.5, 0, 1) * (on ? 1 : clamp(1 - s.away * 2.4, 0, 1)); title.visible = title.material.opacity > 0.002; title.position.x = 0; title.position.z = -3.4 - (1 - s.stack) * 5;
      const glow = matchMedia('(pointer: fine)').matches ? hold : 0; spark.visible = glow > 0.01 && !paper; spark.material.uniforms.k.value = glow; spark.position.copy(mouse.p).setZ(0.4); lamp.position.copy(mouse.p).setZ(1.2); lamp.intensity = glow * 14;
      cam.position.x = damp(cam.position.x, mouse.on && !reduced ? mouse.x * 0.35 : 0, 3, dt); return true;
    },
    /** new lights for a new look; the reflections are rebuilt to match */
    setTheme(T) {
      if (look === T) return; const first = !look && !T.on; look = T; rim.color.set(T.rim); lamp.color.set(T.lamp); spark.material.uniforms.c.value.set(T.lamp).multiplyScalar(0.8); tint = T.title; ink = T.ink ?? '#fbf3ea'; paper = !!T.paper; room.background.set(T.room ?? 0x17100c); letter(!wide);
      side.material.color.set(T.panel[0]).multiplyScalar(12); under.material.color.set(T.panel[1]).multiplyScalar(4); if (first) return; /* already made in these colours */ const next = pm.fromScene(room); scene.environment = next.texture; env.dispose(); env = next;
    },
    draw() {
      gl.getDrawingBufferSize(size); if (sheet.width !== size.x || sheet.height !== size.y) sheet.setSize(size.x, size.y);
      const a = gl.getClearAlpha(); gl.setClearAlpha(0); gl.setRenderTarget(sheet); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); gl.setClearAlpha(a); gl.autoClear = false; gl.render(lay, flat); gl.autoClear = true;
    },
    async warm() { for (const mt of mats) { gl.initTexture(mt.map); await rest(); } await gl.compileAsync(scene, cam).catch(() => {}); title.visible = spark.visible = true; list.forEach((b) => b.o.position.copy(b.p)); this.draw(); },
  };
  if (import.meta.env.DEV) window.__balls = self;
  return self;
}
