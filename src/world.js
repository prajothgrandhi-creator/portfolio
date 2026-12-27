import './style.css';
import * as THREE from 'three';
import { me, projects, stops } from './content.js';
import { C, createPlanet, createVan, glow, place, R, ROAD_Z, STEP } from './planet.js';
import { autoQuality, damp, el, link, reduced } from './util.js';
import { mark } from './icons.js';
import { noRenderer, still, useStills } from './world-still.js';

const $ = (s) => document.querySelector(s), TAU = Math.PI * 2;
const branded = (a, name) => { a.insertAdjacentHTML('afterbegin', mark(name)); Object.assign(a.style, { display: 'inline-flex', alignItems: 'center', gap: '.55rem' }); return a; }; // the real logo in front of its name
document.title = `${me.name}'s planet`; $('[data-name]').textContent = me.name;
const VAN = -0.21; // the van rides a little left of centre so it never hides a landmark
const canvas = $('#world'), touch = matchMedia('(pointer: coarse)').matches;

/* ---------- scene ---------- */
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { renderer = noRenderer(); }
const flat = !renderer.domElement; canvas.addEventListener('webglcontextlost', () => useStills(true)); canvas.addEventListener('webglcontextrestored', () => useStills(false));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.5, 220);
const planet = createPlanet(stops.map((s) => s.id), { detail: touch ? 0.5 : 1 }); scene.add(planet.group);
const van = createVan(); van.group.scale.setScalar(0.92); place(van.group, VAN, ROAD_Z, 0.06); scene.add(van.group);
const ground = van.group.position.clone(), normal = ground.clone().normalize();
const hemi = new THREE.HemisphereLight(0xffffff, 0x6fae8e, 1.9), sun = new THREE.DirectionalLight(0xfff0d2, 2.6);
sun.position.set(-11, R + 17, 15); sun.target.position.set(0, R - 1, 0); sun.castShadow = true;
sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 12, bottom: -14, near: 1, far: 55 });
scene.add(hemi, sun, sun.target);

const starGeo = new THREE.BufferGeometry(), sp = [];
for (let i = 0; i < 700; i++) sp.push((Math.random() - 0.5) * 260, Math.random() * 110 - 20, -70 - Math.random() * 60);
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: 0xfff3dc, size: 0.42, transparent: true, opacity: 0 });
const stars = new THREE.Points(starGeo, starMat); scene.add(stars);

/* sparks to collect: every third one floats high enough to need a jump */
const sparks = Array.from({ length: 12 }, (_, i) => {
  const holder = new THREE.Group(), gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), glow.bulb);
  const a = i * (TAU / 12) + 0.14, high = i % 3 === 1; place(holder, a, ROAD_Z, high ? 2.9 : 1);
  gem.castShadow = true; holder.add(gem); planet.group.add(holder); return { holder, gem, a, high, got: false };
});

/* confetti */
const MAX = 160, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.05), new THREE.MeshLambertMaterial(), MAX), parts = [], dummy = new THREE.Object3D(), tint = new THREE.Color();
for (let i = 0; i < MAX; i++) { parts.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }); bits.setColorAt(i, tint.set([C.tomato, C.marigold, C.pink, C.cream, C.sky][i % 5])); }
bits.frustumCulled = false; scene.add(bits); let nextBit = 0;
function burst(pos, n, force = 5) {
  if (reduced) return;
  for (let i = 0; i < n; i++) { const b = parts[nextBit++ % MAX]; b.life = 1; b.p.copy(pos); b.v.set((Math.random() - 0.5) * force * 1.5, force * (0.6 + Math.random()), (Math.random() - 0.5) * force); }
}

/* ---------- sound: tiny synth, off until asked for ---------- */
let audio = null, soundOn = false;
function beep(notes, type = 'triangle', len = 0.13) {
  if (!soundOn) return;
  notes.forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), s = audio.currentTime + i * 0.08;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.09, s); g.gain.exponentialRampToValueAtTime(0.001, s + len); o.connect(g).connect(audio.destination); o.start(s); o.stop(s + len); });
}
$('#sound').onclick = (e) => { soundOn = !soundOn; audio ??= new AudioContext(); audio.resume(); e.currentTarget.textContent = soundOn ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', soundOn); beep([440, 660]); };

/* ---------- day and night ---------- */
const hour = new Date().getHours(); let dark = hour < 6 || hour >= 18, night = dark ? 1 : 0;
const day = { sun: new THREE.Color(0xfff0d2), sky: new THREE.Color(0xffffff), gnd: new THREE.Color(0x6fae8e) }, eve = { sun: new THREE.Color(0x8fa4ff), sky: new THREE.Color(0x6272c9), gnd: new THREE.Color(0x3a2c5c) };
function applyNight() { document.body.classList.toggle('dark', dark); $('#light').textContent = dark ? 'Day' : 'Night'; }
$('#light').onclick = () => { dark = !dark; applyNight(); beep(dark ? [520, 390] : [390, 520]); }; applyNight();

/* ---------- driving ---------- */
const fromHash = stops.findIndex((s) => `#${s.id}` === location.hash);
let angle = Math.max(0, fromHash) * STEP, vel = 0, face = 1, turn = 0, auto = null, hop = 0, hopV = 0, squash = 0, intro = reduced ? 1 : 0, driven = 0;
const keys = new Set();
const nearest = () => Math.round(angle / STEP), wrap = (i) => ((i % 8) + 8) % 8;
function goTo(i) { const n = nearest(); let d = wrap(i - n); if (d > 4) d -= 8; auto = (n + d) * STEP; }
function jump() { if (hop <= 0) { hopV = 8.6; beep([300, 460], 'square', 0.08); } }
$('#next').onclick = () => { auto = ((auto != null ? Math.round(auto / STEP) : nearest()) + 1) * STEP; };
$('#prev').onclick = () => { auto = ((auto != null ? Math.round(auto / STEP) : nearest()) - 1) * STEP; };
addEventListener('wheel', (e) => { if (panel.open) return; auto = null; vel += THREE.MathUtils.clamp(Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, -120, 120) * 0.0016; }, { passive: true });
addEventListener('keydown', (e) => {
  if (panel.open) return;
  const k = e.key.toLowerCase();
  if (k === ' ' && e.target.closest?.('button,a')) return;
  if (['arrowright', 'arrowleft', 'arrowup', 'arrowdown', 'a', 'd', ' '].includes(k)) e.preventDefault();
  if (k === ' ' || k === 'arrowup') jump(); else if (k === 'h') beep([392, 330], 'sawtooth', 0.25); else keys.add(k);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let drag = null;
function pick(e) { // which thing is under the pointer?
  ptr.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); ray.setFromCamera(ptr, camera);
  if (ray.intersectObject(van.group, true).length) return 'van';
  const hit = ray.intersectObjects(planet.landmarks.map((l) => l.group), true)[0]; return hit ? hit.object.userData.landmark ?? up(hit.object) : null;
}
const up = (o) => { while (o && o.userData.landmark == null) o = o.parent; return o?.userData.landmark ?? null; };
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, moved: 0 }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) { if (!touch) canvas.classList.toggle('over', pick(e) != null); return; }
  const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx);
  if (drag.moved > 6) { auto = null; vel = damp(vel, (-dx * 60 * 7) / Math.max(innerWidth, 700) / 4, 14, 1 / 60) - dx * 0.0011; }
});
canvas.addEventListener('pointerup', (e) => {
  canvas.classList.remove('drag'); const was = drag; drag = null; if (!was || was.moved > 6) return;
  const hit = pick(e);
  if (hit === 'van') jump(); else if (hit != null) { play(hit); if (hit !== wrap(nearest())) goTo(hit); }
});
canvas.addEventListener('pointercancel', () => { drag = null; canvas.classList.remove('drag'); });
const tmp = new THREE.Vector3();
function play(i) { const l = planet.landmarks[i]; if (l.act > 0) return; l.trigger(); burst(l.group.getWorldPosition(tmp).addScaledVector(normal, 2.5), 26); beep([[523, 659, 784], [660, 660, 660], [330, 440, 554, 659], [262, 523, 392, 784], [110, 165, 220, 330], [880, 988, 1175], [294, 370, 440], [784, 1047]][i]); }

/* ---------- words ---------- */
const cap = $('.caption'), panel = $('#panel'); let shown = -1;
stops.forEach((s, i) => $('#stops').append(el('li', {}, el('button', { onclick: () => goTo(i), ariaLabel: s.label }, s.label))));
const dots = [...document.querySelectorAll('#stops button')];
function caption(i) {
  cap.classList.toggle('off', i < 0); dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
  if (i < 0 || i === shown) return; shown = i;
  const s = stops[i], p = projects[s.project]; history.replaceState(null, '', `#${s.id}`);
  $('#cap').textContent = p ? p.title : s.text; $('#sub').textContent = p ? p.summary : '';
  $('#act').replaceChildren(...(p ? [el('div', { className: 'row' }, el('button', { className: 'btn', onclick: () => openProject(p) }, 'Open project'))]
    : s.contact ? [el('div', { className: 'row' }, me.email ? link(me.email, `mailto:${me.email}`, 'btn') : null, ...me.links.map((l, k) => branded(link(l.label, l.url, me.email || k ? '' : 'btn'), l.label)))] : []));
}
function openProject(p) {
  $('#detail').replaceChildren(el('h2', {}, p.title), el('p', {}, el('strong', {}, [p.year, ...p.stack].filter(Boolean).join(', '))), el('p', {}, p.summary), el('p', {}, p.detail), el('div', { className: 'row' }, link('View the project', p.url, 'btn')));
  panel.showModal(); keys.clear(); vel = 0;
}
$('.close').onclick = () => panel.close(); panel.onclick = (e) => { if (e.target === panel) panel.close(); };
$('#hint').textContent = touch ? 'Swipe to drive. Tap the van to jump, tap anything else to see what it does.' : 'Scroll, drag or use the arrow keys to drive. Space jumps. Click things.';
if (flat) useStills(true);

/* ---------- loop ---------- */
let back = 1, sharp = Math.min(devicePixelRatio, touch ? 1.6 : 1.75);
const quality = autoQuality(sharp, (q) => { sharp = q; resize(); });
function resize() {
  renderer.setPixelRatio(sharp); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); back = Math.max(1, 1.12 / Math.max(camera.aspect, 0.62));
}
addEventListener('resize', resize); resize();
const clock = new THREE.Timer(), look = new THREE.Vector3(); let t = 0, got = 0;
renderer.setAnimationLoop(() => {
  clock.update(); quality(clock.getDelta()); const dt = Math.min(clock.getDelta(), 0.05); t += dt;
  const push = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  if (push) { auto = null; vel += push * dt * 2; }
  if (auto != null) { const d = auto - angle; vel = damp(vel, THREE.MathUtils.clamp(d * 2.4, -0.75, 0.75), 6, dt); if (Math.abs(d) < 0.002) { auto = null; vel = 0; } }
  else {
    vel *= Math.exp(-2.3 * dt); vel = THREE.MathUtils.clamp(vel, -0.95, 0.95);
    const d = nearest() * STEP - angle; if (!push && !drag && Math.abs(vel) < 0.12 && Math.abs(d) < 0.16) vel += d * dt * 3; // settle gently at a stop
  }
  const step = vel * dt; angle += step; driven += Math.abs(step); if (driven > 0.5) $('#hint').classList.add('off');
  planet.group.rotation.z = angle; stars.position.x = -Math.sin(angle * 0.5) * 6;

  if (Math.abs(vel) > 0.02) face = Math.sign(vel);
  turn = damp(turn, face > 0 ? 0 : Math.PI, 8, dt);
  if (hopV || hop > 0) { hop += hopV * dt; hopV -= 21 * dt; if (hop <= 0) { hop = 0; hopV = 0; squash = 1; } }
  squash = damp(squash, 0, 9, dt);
  van.group.position.copy(ground).addScaledVector(normal, hop);
  place(dummy, VAN, ROAD_Z); van.group.quaternion.copy(dummy.quaternion); van.group.rotateY(turn);
  const speed = Math.abs(vel);
  van.body.rotation.z = -speed * 0.07 + (hop > 0 ? hopV * 0.018 : 0); van.body.position.y = Math.sin(t * 22) * Math.min(speed, 0.5) * 0.05 + Math.sin(t * 9) * 0.006;
  van.group.scale.set(0.92 * (1 + squash * 0.12), 0.92 * (1 - squash * 0.22), 0.92 * (1 + squash * 0.12));
  van.wheels.forEach((w) => (w.rotation.z -= (Math.abs(step) * R) / 0.3));

  sparks.forEach((s, i) => { s.gem.rotation.y = t * 2 + i; s.gem.position.y = Math.sin(t * 2.4 + i) * 0.12;
    if (s.got) { s.gem.scale.setScalar(damp(s.gem.scale.x, 0, 10, dt)); return; }
    let d = (((s.a - angle - VAN) % TAU) + TAU) % TAU; if (d > Math.PI) d -= TAU;
    if (Math.abs(d) < 0.09 && (!s.high || hop > 0.9)) { s.got = true; got++; $('#count').textContent = got; burst(s.gem.getWorldPosition(tmp), 10, 3.4); beep([784 + got * 40, 1175 + got * 40]);
      if (got === 12) { const h = $('#hint'); h.textContent = 'All twelve sparks. You know this planet better than I do.'; h.classList.remove('off'); driven = -2; planet.landmarks.forEach((l) => l.trigger()); burst(tmp, 120, 9); beep([523, 659, 784, 1047, 1319]); } } });
  parts.forEach((b, i) => { if (b.life > 0) { b.life -= dt * 0.7; b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt); } dummy.position.copy(b.p); dummy.rotation.set(t * 5 + i, t * 4, i); dummy.scale.setScalar(Math.max(0, Math.min(1, b.life * 2))); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); }); bits.instanceMatrix.needsUpdate = true;

  night = damp(night, dark ? 1 : 0, 3, dt); planet.setNight(night); planet.update(reduced ? 0 : t, dt);
  sun.color.lerpColors(day.sun, eve.sun, night); sun.intensity = 2.6 - night * 1.5; hemi.color.lerpColors(day.sky, eve.sky, night); hemi.groundColor.lerpColors(day.gnd, eve.gnd, night); hemi.intensity = 1.9 - night * 0.9;
  starMat.opacity = night; van.beam.intensity = night * 60;

  intro = Math.min(1, intro + dt / 2.6); const e = 1 - Math.pow(1 - intro, 4); // arrive from space
  look.set(0, (R + 2.9) * e, 0); camera.position.set(Math.sin((1 - e) * 1.4) * 40, R * e + 6.4 * e + (1 - e) * 24, 17.5 * back + (1 - e) * 66); camera.lookAt(look);

  const i = wrap(nearest()), off = Math.abs(nearest() * STEP - angle); caption(e > 0.9 && off < 0.2 ? i : -1);
  still(stops[i].id, dark); renderer.render(scene, camera);
});
