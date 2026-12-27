// A door standing in the dark. Behind it is the real 3D world, drawn live from the
// same planet and van that world.html uses (those files are only read, never changed).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createPlanet, createVan, place, R, ROAD_Z } from './planet.js';
import { stops } from './content.js';
import { damp, reduced } from './util.js';

export const W = 0.74, SIDE = 0.8; // the opening: width, and height of the straight part below the arch
const TALL = SIDE + W / 2, { lerp, clamp, smootherstep } = THREE.MathUtils;

export function createDoor(gl, small) {
  /* ---------- the view through the door ---------- */
  const inside = new THREE.Scene(), eye = new THREE.PerspectiveCamera(38, W / TALL, 0.5, 160);
  const planet = createPlanet(stops.map((s) => s.id), { detail: 0.5 }), van = createVan(); inside.add(planet.group, van.group);
  van.group.scale.setScalar(0.92); place(van.group, -0.13, ROAD_Z, 0.06); planet.setNight(0);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6); sun.position.set(-11, R + 17, 15); sun.target.position.set(0, R - 1, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 55 });
  inside.add(new THREE.HemisphereLight(0xffffff, 0x6fae8e, 1.9), sun, sun.target);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new THREE.Color('#83cfd2') }, b: { value: new THREE.Color('#c6e8d6') }, c: { value: new THREE.Color('#ffe9bf') } }, vertexShader: 'varying float h; void main(){ h=.5-position.y*.5; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'varying float h; uniform vec3 a,b,c; void main(){ gl_FragColor=vec4(mix(mix(a,b,smoothstep(0.,.42,h)),c,smoothstep(.36,.72,h)),1.); }' }));
  sky.frustumCulled = false; sky.renderOrder = -1; inside.add(sky);
  const view = new THREE.WebGLRenderTarget(small ? 420 : 760, Math.round((small ? 420 : 760) * TALL / W), { type: THREE.HalfFloatType, samples: 4 });

  /* ---------- the door itself ---------- */
  const scene = new THREE.Scene(), all = new THREE.Group(); scene.add(all);
  const arch = (w, side, S = THREE.Shape) => { const s = new S(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, side); s.absarc(0, side, r, 0, Math.PI, false); s.lineTo(-r, 0); return s; };
  const clay = (color, rough = 0.72, extra) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  const frameShape = arch(W + 0.17, SIDE); frameShape.holes.push(arch(W, SIDE, THREE.Path));
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.15, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 40 }), clay(0xe9c9a8)); frame.position.z = -0.13; all.add(frame);
  const step = new THREE.Mesh(new RoundedBoxGeometry(W + 0.34, 0.055, 0.34, 4, 0.02), clay(0xe9c9a8)); step.position.set(0, -0.028, 0.03); all.add(step);

  const P = { map: { value: view.texture }, show: { value: 0 }, shift: { value: new THREE.Vector2() } };
  const hole = new THREE.Mesh(new THREE.ShapeGeometry(arch(W, SIDE), 40), new THREE.ShaderMaterial({ uniforms: P, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D map; uniform float show; void main(){ vec2 u=vec2(v.x/${W}+.5,v.y/${TALL}); gl_FragColor=vec4(texture2D(map,u).rgb*show,1.);
    #include <colorspace_fragment>
  }` })); hole.position.z = -0.12; all.add(hole);

  // the leaf hangs on the right, so it always swings away from the words
  const hinge = new THREE.Group(), leaf = new THREE.Group(); hinge.position.set(W / 2, 0, 0.02); leaf.position.x = -W / 2; hinge.add(leaf); all.add(hinge);
  const paint = clay(0xff7a1a, 0.5, { emissive: 0xff5a10, emissiveIntensity: 0.2 }), deep = clay(0xf0650f, 0.55, { emissive: 0xff5a10, emissiveIntensity: 0.13 }), brass = clay(0xffd9a0, 0.28, { metalness: 0.35 });
  const slab = (shape, depth, m, z, b = 0.007) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 32 }), m); o.position.z = z; leaf.add(o); return o; };
  slab(arch(W - 0.022, SIDE), 0.034, paint, -0.017);
  for (const z of [0.022, -0.036]) { // raised panels on both faces, and a round window's worth of trim above them
    slab(arch(W - 0.2, 0.3), 0.01, deep, z).position.y = 0.52;
    for (const x of [-0.145, 0.145]) { const p = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.36, 0.024, 4, 0.01), deep); p.position.set(x, 0.27, z + 0.004); leaf.add(p); }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), brass); knob.position.set(-W / 2 + 0.075, 0.495, z > 0 ? 0.062 : -0.062); leaf.add(knob);
  }

  /* light spilling over the floor, wider as the door opens */
  const F = { show: P.show, gap: { value: 0 }, ang: { value: 0 }, paper: { value: 0 }, pool: { value: new THREE.Color(1, 0.5, 0.2) } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.ShaderMaterial({ uniforms: F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=vec2(position.x,2.5-position.y-1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float show,gap,ang,paper; uniform vec3 pool;
    void main(){ float z=max(v.y,0.), soft=.02+z*.17, l=-${W / 2}-z*.42, r=mix(-${W / 2},${W / 2},gap)+z*mix(-.42,.42,gap);
      float beam=smoothstep(l-soft,l+soft,v.x)*(1.-smoothstep(r-soft,r+soft,v.x))*smoothstep(0.,.05,v.y)*exp(-z*.95)*smoothstep(0.,.12,gap);
      float pl=exp(-dot(v*vec2(.95,1.3),v*vec2(.95,1.3)))*.10*(.3+gap)*smoothstep(-.95,.1,v.y);
      if(paper>.5){ float sh=exp(-dot(v*vec2(1.5,3.2),v*vec2(1.5,3.2)))*.13+exp(-dot(v*vec2(1.9,9.),v*vec2(1.9,9.)))*.16; gl_FragColor=vec4(vec3(.62,.85,1.)*sh*show,1.); return; } // a soft shadow on the cream floor
      vec3 c=mix(vec3(1.,.72,.42),vec3(.62,.86,.76),smoothstep(.1,1.3,z)); gl_FragColor=vec4((c*beam*.62+pool*pl)*show,1.);
      #include <colorspace_fragment>
    }` })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.056, 1.5); all.add(floor);

  /* the world leaks out: grass and flowers grow round the step once the door is open */
  let sd = 9; const rnd = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
  const stem = new THREE.ConeGeometry(0.0065, 0.09, 5).translate(0, 0.045, 0), head = new THREE.IcosahedronGeometry(0.0165, 1).translate(0, 0.095, 0);
  const plants = Array.from({ length: 74 }, () => { const side = rnd() < 0.5 ? -1 : 1, near = rnd(); return { x: side * (0.42 + near * near * 0.42) * (rnd() < 0.2 ? 0.7 : 1), z: 0.06 + rnd() * 0.34, s: 0.6 + rnd() * 1.1, r: rnd() * 0.5 - 0.25, d: rnd() * 0.5 }; });
  const grass = new THREE.InstancedMesh(stem, clay(0x3f9c7c), plants.length), blooms = new THREE.InstancedMesh(head, clay(0xffffff), plants.length), dummy = new THREE.Object3D(), tint = new THREE.Color();
  plants.forEach((p, i) => { p.bloom = i % 5 < 2; blooms.setColorAt(i, tint.set([0xffffff, 0xf59bb0, 0xffb627, 0xfff3dc, 0xee5b35][i % 11 % 5])); }); grass.frustumCulled = blooms.frustumCulled = false; all.add(grass, blooms);
  /* petals drifting out on the breeze */
  const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.012, 6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), small ? 10 : 20), fly = Array.from({ length: petals.count }, (_, i) => { petals.setColorAt(i, tint.set([0xf59bb0, 0xffb627, 0xfff3dc, 0x8fd3d6][i % 4])); return { a: rnd(), y: 0.15 + rnd() * 0.75, w: rnd() * 2 - 1, v: 0.05 + rnd() * 0.05 }; }); petals.frustumCulled = false; all.add(petals);

  const spill = new THREE.PointLight(0xffe2b4, 0, 0, 1.6), air = new THREE.DirectionalLight(0xffc79a, 0), fill = new THREE.HemisphereLight(0xffb27a, 0x2a1008, 0), back = new THREE.DirectionalLight(0xa8f0e4, 0);
  spill.position.set(-0.12, 0.55, 0.3); air.position.set(-2.2, 2.4, 3); back.position.set(0.2, 0.8, -1.5); all.add(spill, back, back.target); scene.add(air, fill);

  const cam = new THREE.PerspectiveCamera(30, 1, 0.02, 30), s = { show: 0, open: 0, hover: 0, go: 0, wait: 0, drive: 0.12 };
  const box = { x: 0, y: 0, k: 1 }; let paper = false;
  return {
    box, state: s, scene, inside, cam, eye,
    layout(asp) { // same numbers place the ring of sparks and the clickable area
      const wide = asp > 1.1, hh = 1.112; cam.aspect = asp; cam.updateProjectionMatrix();
      box.k = wide ? 1.13 : Math.min(0.86, asp * 1.45); box.x = wide ? asp * hh * 0.4 : -0.07 * box.k; box.y = wide ? -0.7 : -0.97; all.position.set(box.x, box.y, 0); all.scale.setScalar(box.k); return box;
    },
    setTheme(T) { paint.color.set(T.leaf); deep.color.set(T.leafDeep); paint.emissive.set(T.glow); deep.emissive.set(T.glow); air.color.set(T.air); fill.color.set(T.fill); F.pool.value.set(T.glow); paper = !!T.paper; F.paper.value = +paper; frame.material.color.set(T.frame ?? 0xe9c9a8); step.material.color.set(T.frame ?? 0xe9c9a8); Object.assign(floor.material, { blending: paper ? THREE.CustomBlending : THREE.AdditiveBlending, blendEquation: paper ? THREE.ReverseSubtractEquation : THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); },
    /** on: is this the scene; more: 0..1 how far it has been scrolled; m: mouse */
    update(dt, t, on, more, m) {
      s.wait = on ? s.wait + dt : 0; const here = on && s.wait > (reduced ? 0 : 0.75);
      s.show = reduced ? +on : clamp(s.show + (here ? dt / 0.9 : -dt / 0.5), 0, 1); if (!s.show) { s.open = 0; return false; }
      if (s.go) s.go = Math.min(1, s.go + dt / 1.55);
      const want = s.go ? 1.95 : here && s.wait > 1.5 || (reduced && on) ? (box.x > 0.2 ? 1.12 : 1.42) + more * 0.4 + s.hover * 0.3 : 0; s.open = reduced ? want : damp(s.open, want, s.go ? 4 : want ? 1.9 : 5, dt);
      hinge.rotation.y = s.open; const gap = smootherstep(s.open, 0, 1.45); F.gap.value = gap; P.show.value = s.show;
      spill.intensity = s.show * (0.05 + gap * 1.15); back.intensity = s.show * gap * 0.9; air.intensity = s.show * 0.85; fill.intensity = s.show * 0.42;
      plants.forEach((p, i) => { const g = smootherstep((gap - p.d * 0.6) / 0.45, 0, 1) * p.s; dummy.position.set(p.x, -0.055, p.z); dummy.rotation.set(0, 0, p.r + Math.sin(t * 1.3 + p.x * 9) * 0.06); dummy.scale.setScalar(Math.max(g, 1e-4)); dummy.updateMatrix(); grass.setMatrixAt(i, dummy.matrix); if (!p.bloom) dummy.scale.setScalar(1e-4), dummy.updateMatrix(); blooms.setMatrixAt(i, dummy.matrix); }); grass.instanceMatrix.needsUpdate = blooms.instanceMatrix.needsUpdate = true;
      fly.forEach((f, i) => { const k = (f.a + t * f.v) % 1; dummy.position.set(f.w * (0.2 + k * 0.7) - k * 0.25, f.y + Math.sin(k * 7 + i) * 0.07 + k * 0.12, k * 1.5 - 0.08); dummy.rotation.set(t * 1.4 + i, t + i * 2, i); dummy.scale.setScalar(Math.max(1e-4, gap * s.show * Math.sin(Math.min(1, k * 1.02) * Math.PI) * 1.1)); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix); }); petals.instanceMatrix.needsUpdate = true;
      if (paper) { spill.intensity = gap * 0.5; air.intensity = 2.1; fill.intensity = 1.5; P.show.value = 1; } // on the bright page it grows out of the floor instead of being lit from the dark
      all.scale.setScalar(box.k * (paper ? Math.max(1e-3, smootherstep(s.show, 0, 1)) : 1));
      // the van drives on while you watch
      const slow = reduced ? 0 : 0.085; s.drive += slow * dt; planet.group.rotation.z = s.drive; planet.update(reduced ? 0 : t, dt); van.wheels.forEach((w) => (w.rotation.z -= (slow * dt * R) / 0.3)); van.body.position.y = Math.sin(t * 9) * 0.012;
      const e = smootherstep(s.go, 0, 1), px = m.x * 0.5 + (box.x > 0.2 ? -0.35 : 0);
      eye.position.set(px * 3.2, R + 6.0 - m.y * 0.7, lerp(24.5, 20, e)); eye.lookAt(px * 0.6, R + 2.9, 0);
      // walking through: up to the middle of the doorway, then over the step
      cam.position.set(lerp(m.x * 0.05, box.x, smootherstep(s.go * 1.5, 0, 1)), lerp(m.y * -0.03, box.y + 0.6 * box.k, smootherstep(s.go * 1.5, 0, 1)), lerp(4.15, 0.1, e * e)); return true;
    },
    /** get every shader and texture ready early, so the first look at the door never stutters */
    async warm() {
      const was = gl.outputColorSpace; const one = gl.compileAsync(inside, eye); gl.outputColorSpace = THREE.SRGBColorSpace; const two = gl.compileAsync(scene, cam); gl.outputColorSpace = was;
      await Promise.all([one, two]).catch(() => {}); this.draw(); // painted over by the next normal frame
    },
    draw() {
      const was = gl.outputColorSpace; gl.setRenderTarget(view); gl.render(inside, eye); gl.setRenderTarget(null);
      gl.outputColorSpace = THREE.SRGBColorSpace; gl.autoClear = false; gl.clearDepth(); gl.render(scene, cam); gl.autoClear = true; gl.outputColorSpace = was;
    },
  };
}
