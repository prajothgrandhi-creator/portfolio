// Landing page. Two studio-lit photos share one camera. Scrolling picks a scene and
// the move between scenes always plays at its own steady pace.
import './landing.css';
import * as THREE from 'three';
import Lenis from 'lenis';
import { damp, reduced } from './util.js';
import { sun } from './contact.js';
import { hideStill, showStill } from './still.js';
import { THEMES, onTheme, theme } from './theme.js';

/* ---------- words ---------- */
const h1 = document.querySelector('h1'); let n1 = 0;
h1.getAttribute('aria-label').split(' ').forEach((w, k) => { if (k) h1.append(' '); const box = document.createElement('span'); box.ariaHidden = 'true'; box.style.whiteSpace = 'nowrap'; [...w].forEach((c) => box.append(piece(c, n1++))); h1.append(box); });
function piece(t, i) { const m = document.createElement('span'), s = document.createElement('i'); m.className = 'm'; s.textContent = t; s.style.setProperty('--i', i); m.append(s); return m; }
document.querySelectorAll('h2').forEach((h) => { let i = 0; const split = (node) => [...node.childNodes].forEach((c) => { if (c.nodeType !== 3) return split(c); const out = []; c.data.split(/(\s+)/).forEach((w) => w && out.push(/\s/.test(w) ? ' ' : piece(w, i++ * 1.6))); c.replaceWith(...out); }); split(h); });
const secs = [...document.querySelectorAll('section')]; let scene = -1;
// where each section starts, measured only when the layout changes, never while scrolling
let tops = [], tall = []; const measure = () => { tops = secs.map((s) => s.offsetTop); tall = secs.map((s) => s.offsetHeight); }; measure(); new ResizeObserver(measure).observe(document.querySelector('main'));
const stageAt = () => { const y = scrollY + innerHeight * 0.55; let k = 0; for (let i = 0; i < tops.length; i++) if (y >= tops[i]) k = i; return k; };

/* ---------- scrolling: the wheel glides, and menu links travel straight to their section ---------- */
const lenis = reduced ? null : new Lenis({ autoRaf: false, lerp: 0.1, wheelMultiplier: 0.95 }); let jump = -1;
const EASE = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
function travel(y, k = -1) { if (!lenis) return scrollTo(0, y); jump = k; lenis.scrollTo(y, { duration: Math.min(1.8, 0.9 + Math.abs(y - scrollY) / innerHeight * 0.12), easing: EASE, onComplete: () => { jump = -1; } }); }
document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; const k = secs.findIndex((s) => '#' + s.id === a.hash); if (k < 0) return; e.preventDefault(); history.replaceState(null, '', a.hash); travel(tops[k], k); });
for (const n of ['wheel', 'touchstart', 'keydown']) addEventListener(n, () => { jump = -1; }, { passive: true });
function setScene(k) { if (k === scene) return; scene = k; secs.forEach((s, i) => { s.classList.toggle('on', i === k); s.classList.toggle('next', i > k); }); mark(); }
secs.forEach((s) => s.classList.add('next'));
// which picture each section asks for: 0 portrait, 1 on the steps, 2 ribbons, 3 the door, 4 horizon
const PIC = { top: 0, about: 1, skills: 2, stack: 2, projects: 2, education: 2, world: 3, contact: 4 }, pic = (k) => PIC[secs[k].id];

/* ---------- menu bar ---------- */
const bar = document.querySelector('.bar'), nav = bar.querySelector('nav'), links = [...nav.querySelectorAll('a')], menu = bar.querySelector('.menu');
function mark() { const id = secs[Math.max(0, scene)].id; nav.classList.toggle('none', id === 'world'); document.querySelector('header a[href="/world.html"]').classList.toggle('near', id === 'world'); links.forEach((a) => { const here = a.hash === '#' + (id === 'stack' ? 'skills' : id); a.classList.toggle('here', here); here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (here) nav.style.setProperty('--x', a.offsetLeft + a.offsetWidth / 2 + 'px'); }); }
const openMenu = (on) => { bar.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); menu.textContent = on ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => openMenu(!bar.classList.contains('open'))); nav.addEventListener('click', () => openMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { openMenu(false); menu.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!bar.contains(e.target)) openMenu(false); }); addEventListener('resize', mark); document.fonts.ready.then(mark);

/* ---------- projects and education ---------- */
const eye = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); eye.unobserve(e.target); } }), { threshold: 0.15 }); document.querySelectorAll('.rise').forEach((n) => eye.observe(n));
document.querySelectorAll('.shot').forEach((s) => { const set = (k, v) => s.style.setProperty(k, v);
  s.parentElement.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || reduced) return; const b = s.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; set('--mx', x * 100 + '%'); set('--my', y * 100 + '%'); set('--ry', THREE.MathUtils.clamp(x - 0.5, -0.7, 0.7) * 9 + 'deg'); set('--rx', THREE.MathUtils.clamp(0.5 - y, -0.7, 0.7) * 7 + 'deg'); });
  s.parentElement.addEventListener('pointerleave', () => { set('--rx', '0deg'); set('--ry', '0deg'); }); });
/* ---------- education: scrolling picks a stage, the orbit redraws itself to match the score ---------- */
const school = document.querySelector('#education'), marks = [...school.querySelectorAll('.marks li')], steps = [...school.querySelectorAll('.steps button')], STEP = 1.1, SCHOOL = secs.indexOf(school); let grade = -1;
marks.forEach((li) => { const s = li.firstElementChild, say = document.createElement('span'), box = document.createElement('span'); let i = 0; say.className = 'sr'; say.textContent = s.textContent.replace('CGPA', ' CGPA'); box.ariaHidden = 'true';
  [...s.childNodes].forEach((n) => { if (n.nodeType === 3) [...n.data].forEach((c) => box.append(piece(c, i++))); else { const t = n.textContent; n.replaceChildren(piece(t, i++)); box.append(n); } }); s.replaceChildren(say, box); });
const gradeAt = () => THREE.MathUtils.clamp(Math.floor((scrollY + innerHeight * 0.55 - tops[SCHOOL]) / (innerHeight * STEP)), 0, 2);
function setGrade(k) { if (k === grade) return; grade = k; [marks, steps].forEach((l) => l.forEach((n, i) => { n.classList.toggle('now', i === k); n.classList.toggle('past', i < k); })); steps.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); }
steps.forEach((b, i) => b.addEventListener('click', () => travel(tops[SCHOOL] + i * STEP * innerHeight, SCHOOL)));
const ring = { k: -1, t: 0, a: 0, b: 0, a0: 0, b0: 0, R: 0.22, spin: 0 };
function moonrise(on, dt) {
  const E = U.ecl.value, soft = (x) => THREE.MathUtils.smootherstep(x, 0, 1); E.w = reduced ? +on : THREE.MathUtils.clamp(E.w + (on ? dt / 1.1 : -dt / 1.3), 0, 1);
  if (!on) { if (!E.w) { ring.k = -1; ring.a = ring.b = 0; } return; }
  const k = gradeAt(); setGrade(k); const R = narrow ? Math.min(0.165, U.asp.value * 0.34, Math.max(0.1, 0.165 - (720 - innerHeight) * 0.00045)) * [0.84, 0.92, 1][k] : [0.225, 0.255, 0.285][k];
  if (k !== ring.k) { if (ring.k < 0) ring.R = R * 0.82; ring.t = ring.b - ring.a > 0.01 ? 0 : 0.7; ring.k = k; ring.a0 = ring.a; ring.b0 = ring.b; }
  ring.t += dt; const of = +marks[k].dataset.of; // first the old light runs out, then the new light is drawn
  if (reduced) { ring.a = 0; ring.b = of; } else if (ring.t < 0.7) ring.a = THREE.MathUtils.lerp(ring.a0, ring.b0, soft(ring.t / 0.7)); else { ring.a = 0; ring.b = of * soft((ring.t - 0.7) / 1.9); }
  ring.R = reduced ? R : damp(ring.R, R, 2.2, dt); E.set(narrow ? 0 : U.asp.value * 0.21, narrow ? -0.12 : 0.02, ring.R, E.w); ring.spin = reduced ? k * 0.9 : damp(ring.spin, k * 0.9, 1.5, dt); U.arc.value.set(ring.a, ring.b, -ring.spin - t * 0.13); // always turning, with an extra push at each stage
}

/* ---------- the words never wait for the pictures ---------- */
let live = false; const early = () => { const now = jump < 0 ? stageAt() : jump; setScene(now); if (now === SCHOOL) setGrade(gradeAt()); }, plain = () => document.body.classList.remove('waiting');
if (innerWidth / innerHeight > 1.1) { document.body.classList.add('waiting'); setTimeout(plain, 7000); } // the name joins with the picture, or alone if that takes too long
void nav.offsetWidth; (function idle() { if (live) return; lenis?.raf(performance.now()); early(); requestAnimationFrame(idle); })(); // scrolling works from the first moment, picture or not
 addEventListener('unhandledrejection', plain);

/* ---------- picture ---------- */
let door = null, balls = null, asked = false, busy = false; // busy: still preparing, so a slow frame says nothing about this computer
const stage = document.querySelector('#stage'); let gl = null;
for (const powerPreference of ['high-performance', 'default']) { try { gl = new THREE.WebGLRenderer({ canvas: stage, antialias: false, powerPreference }); break; } catch { /* try the plainer way, then the ready-made pictures */ } }
if (!gl) { // leave the same room for the ready-made picture as for the live one
  const room = () => { const W = innerWidth, H = innerHeight, a = W / H, gut = document.querySelector('h1').parentElement.getBoundingClientRect().left, set = (n, x) => document.documentElement.style.setProperty(n, x + 'px'); if (a <= 1.1) { document.documentElement.style.removeProperty('--col'); set('--name', 100); set('--name', Math.min(((W - gut * 2) / Math.max(...[...h1.children].map((w) => w.offsetWidth))) * 100, W * 0.17, H * 0.12)); return; } document.documentElement.style.removeProperty('--name'); set('--col', Math.max(330, W / 2 + (Math.min(a * 0.24, 0.5) - 0.396) * H - gut - 12)); set('--edu', W * 0.71 - H * 0.355 - gut - 26); };
  room(); addEventListener('resize', room); showStill(); document.fonts.load('800 100px "Archivo Variable"').then(room, () => {}); await new Promise(() => {}); } // no 3D here: the words, menu and form carry on without it
gl.outputColorSpace = THREE.LinearSRGBColorSpace; const late = setTimeout(showStill, 9000); // a very slow computer sees the ready-made picture until the live one is done
stage.addEventListener('webglcontextlost', showStill); stage.addEventListener('webglcontextrestored', hideStill);
const small = Math.min(innerWidth, innerHeight) < 600;
const pictures = new THREE.ImageBitmapLoader().setOptions({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); // unpacked off the main thread
const tex = (src, mip) => pictures.loadAsync(src).then((img) => { const t = new THREE.Texture(img); t.needsUpdate = true; t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; if (mip) t.anisotropy = 4; return t; });
const [one, two, oneM, twoM] = await Promise.all([tex('/me/one.webp', true), tex('/me/two.webp', true), tex('/me/one-map.png'), tex('/me/two-map.png')]);
const dust = (() => { const d = new Uint8Array(256 * 256 * 4); let r = 7; for (let i = 0; i < d.length; i++) { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; d[i] = r >>> 24; } const t = new THREE.DataTexture(d, 256, 256); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const U = { one: { value: one }, two: { value: two }, oneM: { value: oneM }, twoM: { value: twoM }, prog: { value: 0 }, time: { value: 0 }, born: { value: reduced ? 1 : 0 }, asp: { value: 1 }, px: { value: 1 },
  focus: { value: new THREE.Vector2() }, anchor: { value: new THREE.Vector2() }, span: { value: 600 }, mouse: { value: new THREE.Vector2() }, lamp: { value: new THREE.Vector3(0, 0, 0) }, dark: { value: 1 }, name: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, rows: { value: new THREE.Vector4(-9, -9, -9, 0) }, ecl: { value: new THREE.Vector4(0, 0, 0.2, 0) }, arc: { value: new THREE.Vector3() }, arch: { value: new THREE.Vector3(0.8, -0.7, 1) }, lit: { value: 0 }, rise: { value: 0 }, moon: { value: null }, dust: { value: dust },
  // colours: a is the look we are leaving, b the one we are in; the change spreads from the button (seed) as sweep grows
  a1: { value: new THREE.Vector3() }, a2: { value: new THREE.Vector3() }, b1: { value: new THREE.Vector3() }, b2: { value: new THREE.Vector3() }, fa1: { value: new THREE.Vector3() }, fa2: { value: new THREE.Vector3() }, fb1: { value: new THREE.Vector3() }, fb2: { value: new THREE.Vector3() }, ha: { value: new THREE.Vector3() }, hb: { value: new THREE.Vector3() }, seed: { value: new THREE.Vector2() }, sweep: { value: 99 }, pap: { value: new THREE.Vector2() }, melt: { value: 0 } }; // pap: is each look a light page?
const wear = (side, name) => { const T = THEMES[name]; U[side + '1'].value.set(...T.cool); U[side + '2'].value.set(...T.hot); U['f' + side + '1'].value.set(...T.f1); U['f' + side + '2'].value.set(...T.f2); U['h' + side].value.set(T.on, T.fog, T.stars); U.pap.value[side === 'a' ? 'x' : 'y'] = T.paper ?? 0; }; wear('a', theme()); wear('b', theme()); let worn = theme();
onTheme((name, x, y) => { wear('a', worn); wear('b', name); worn = name; U.seed.value.set((x / innerWidth - 0.5) * U.asp.value, y / innerHeight - 0.5); U.sweep.value = reduced ? 99 : 0; balls?.setTheme(THEMES[name]); door?.setTheme(THEMES[name]); ink(); frame(false); tone(); });
/* Shared by the picture and the sparks, so sparks leave exactly where the picture burns. */
const COMMON = `
  uniform float prog,time,born,asp,span,px,dark; uniform vec2 focus,anchor,mouse; uniform vec3 lamp,arc,a1,a2,b1,b2,ha,hb; uniform vec4 ecl; uniform vec2 seed,pap; uniform float sweep;
  const vec4 ONE=vec4(221.,41.,530.,662.), TWO=vec4(0.,0.,960.,1280.); // where each photo sits
  // orange light becomes the light of the chosen look; greys and whites stay as they are
  vec3 hue(vec3 c,vec3 h1,vec3 h2){ float A=c.r-c.b; if(A<=0.) return c; return vec3(c.b)+A*mix(h1,h2,clamp((c.g-c.b)/(A+.001)*1.7-.55,0.,1.)); }
  float turned(vec2 s){ return sweep>9.?1.:1.-smoothstep(sweep-.42,sweep,length(s-seed)); }
  vec3 grade(vec3 c,vec2 s){ float k=turned(s); vec3 b=mix(c,hue(c,b1,b2),hb.x); return k>=1.?b:mix(mix(c,hue(c,a1,a2),ha.x),b,k); }
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  uniform sampler2D dust; // ready-made random dots: far quicker to prepare than working them out
  float ns(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(dust,(i+f+.5)/256.,0.).r; }
  float fbm(vec2 p){ return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08; }
  // smoke: each layer is turned a little, so no straight edges show through
  float sn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return textureLod(dust,(i+f+.5)/256.,0.).r; }
  float mist(vec2 p){ const mat2 T=mat2(1.62,1.22,-1.22,1.62); float r=sn(p)*.5; p=T*p+3.7; r+=sn(p)*.27; p=T*p+1.9; r+=sn(p)*.15; p=T*p+5.3; return r+sn(p)*.08; }
  float ease(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
  vec2 toTwo(vec2 p){ return vec2(530.,305.)+(p-vec2(490.,230.))*.9; }
  vec2 fromTwo(vec2 p){ return vec2(490.,230.)+(p-vec2(530.,305.))/.9; }
  // when each spot burns away: from the ground up, so the face goes last
  float burnAt(vec2 q){ return clamp(.03+.34*(1.-q.x/960.)+.62*(1.-q.y/1280.)+(fbm(q/70.)-.5)*.42,0.,1.); }`;
const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: COMMON + `
  varying vec2 v; uniform vec3 fa1,fa2,fb1,fb2; uniform sampler2D one,two,oneM,twoM,name,moon;
  vec4 body1(vec2 q){ vec2 u=(q-ONE.xy)/ONE.zw, e=step(abs(u-.5),vec2(.5)); return textureLod(oneM,vec2(u.x,clamp(u.y,.002,.996)*.5+.5),0.)*e.x*e.y; } uniform float lit,rise,melt; uniform vec4 rows;
  // the name sits between the sky and the person; each line slides through its own slot
  vec2 word(vec2 s,float i){ float top=i<.5?rows.x:rows.y, h=rows.z; if(h<0.||s.y<top||s.y>top+h) return vec2(0.);
    float in1=1.-pow(1.-clamp(born*2.1-.75-i*.14,0.,1.),4.), out1=ease(prog*3.4-i*.25); float y=s.y-(1.-in1)*h+out1*h; if(y<top||y>top+h) return vec2(0.);
    return texture2D(name,vec2(s.x/asp+.5,y+.5)).rg; }
  vec4 shot(sampler2D t,sampler2D m,vec4 R,vec2 q,vec2 l,float amt){
    vec2 u=(q-R.xy)/R.zw; float dep=texture2D(m,vec2(u.x,clamp(u.y,.002,.996)*.5)).b;
    u+=mouse*(dep-.42)*vec2(.021,.012);
    vec2 a=step(vec2(0.),u)*step(u,vec2(1.)); float in1=a.x*a.y; vec2 mu=vec2(u.x,clamp(u.y,.002,.996)*.5);
    vec3 c=texture2D(t,u).rgb*in1; float mask=texture2D(m,mu+vec2(0.,.5)).r*in1;
    vec2 n=texture2D(m,mu).rg*2.-1.; vec2 d=(l-q)/170.; float r2=dot(d,d);
    float dif=max(dot(normalize(vec3(d.x,-d.y,.55)),normalize(vec3(n,.62))),0.)/(1.+r2*1.7);
    c+=c*vec3(1.9,.78,.2)*dif*.95*amt*(.35+.65*mask);                       // the cursor is a warm lamp
    return vec4(c,mask);
  }
  void main(){
    vec2 s=vec2(v.x*asp,-v.y)*.5; vec2 p=focus+(s-anchor)*span, lp=focus+(vec2(lamp.x*asp,-lamp.y)*.5-anchor)*span;
    float turn=clamp(prog,0.,1.), burn=clamp(prog-1.,0.,1.);
    // scene 1 to 2: a sheet of light crosses the frame and leaves the second photo behind it
    float w=.12, line=mix(1.+w*2.,-w*2.,turn), f=(s.x-anchor.x)*span/1150.+.5+s.y*.16+(fbm(p/210.+time*.05)-.5)*.2;
    float k=smoothstep(line+w,line-w,f); k=1.-k; float band=turn>0.&&turn<1.?4.*k*(1.-k):0.;
    float cell=mix(3.,15.,band)*span/900.; vec2 id=floor(p/cell); float rnd=hash(id);
    vec2 shove=vec2((rnd-.5)*70.+(ns(vec2(p.y/9.,1.))-.5)*90.,(hash(id+9.)-.5)*22.)*band*band;
    vec2 pa=mix(p,(id+.5)*cell,smoothstep(.12,.6,band))+shove; float dotr=length(fract(p/cell)-.5);
    // on the light page the jumper carries on below the end of the photo
    vec2 pj=pa; float past=1.; if(pap.y>.5){ float low=ONE.y+ONE.w*.89; pj.y=min(pa.y,low+8.); past=smoothstep(low+300.,low+215.,pa.y); }
    vec4 A=k<.999?shot(one,oneM,ONE,pj,lp,lamp.z)*past:vec4(0.); if(pap.y>.5&&k<.999) A.rgb=mix(A.rgb,vec3(.030,.019,.015)*A.a,smoothstep(-34.,2.,pa.y-ONE.y-ONE.w*.89)*step(.63,dark)); vec4 B=k>.001?shot(two,twoM,TWO,toTwo(pa),toTwo(lp),lamp.z):vec4(0.);
    vec4 c=mix(A,B,step(rnd*.86+.07,k)*step(.12,band)+k*step(band,.12));
    vec4 parts=k<.999?body1(pa+mouse*vec2(5.,3.)*.5)*(1.-k):vec4(0.); float skin=parts.b*(1.-smoothstep(.05,.4,band)); // skin keeps its own colour
    float tk=turned(s), pp=mix(pap.x,pap.y,tk); float grain=smoothstep(.12,.55,band), lum=dot(c.rgb,vec3(.4,.4,.2));
    c.rgb=mix(c.rgb,c.rgb*(1.3+band*1.2)*smoothstep(.16+.42*sqrt(lum),.02+.3*sqrt(lum),dotr)*1.5,grain);
    c.rgb+=vec3(1.,.40,.07)*pow(band,3.)*(lum*2.6+c.a*.09+.012);
    // opening: the edge light comes on first, then the key light
    float e1=ease(born*2.4), e2=ease(born*1.9-.75); vec3 rim=c.rgb*mix(parts.g*1.5,clamp((c.r-c.b)*1.9,0.,1.),k); c.rgb=mix(rim*e1*1.15,c.rgb,e2);
    // scene 2 to 3: burns away
    float alive=1.;
    if(burn>0.){ vec2 q=toTwo(p); float at=burnAt(q)*.62, g=burn-at; alive=1.-smoothstep(0.,.012,g);
      float hot=exp(-max(-g,0.)*34.)*alive, spark=exp(-max(-g,0.)*140.)*alive;
      c.rgb=c.rgb*(alive*(1.-hot*.65))+(vec3(1.,.36,.05)*hot*.4+vec3(1.,.78,.45)*spark*1.1)*(c.a*.9+lum*.9)*(.45+ns(q/7.)*1.1); }
    float a=c.a*alive*max(e2,.4);
    // room: a warm glow behind, moving slowly like haze
    vec2 g1=(s-vec2(anchor.x+mix(-.34,.2,turn),.42))/vec2(1.05,.62), g2=(s-vec2(asp*.5+.08,-.05))/vec2(.42,.75); float haze=.72+.56*fbm(s*2.2+vec2(time*.05,-time*.03));
    vec3 bg=vec3(.027,.019,.015)+vec3(.60,.165,.018)*(exp(-dot(g1,g1)*3.4)*.42+exp(-dot(g2,g2)*3.2)*.27)*haze*(.25+.75*e1);
    // drifting smoke, thickest beside the person; solid things cover it
    float much=mix(ha.y,hb.y,tk), clear=1.; vec3 smoke=vec3(0.); if(much>.01){ vec2 fp=s*1.15+vec2(time*.016,-time*.011); float n1=mist(fp*1.7+40.), n2=mist(fp*2.3+n1*1.1+20.+vec2(-time*.021,time*.014));
      vec2 fc=(s-vec2(anchor.x-.44,-.10))/vec2(.60,.62), fd=(s-vec2(anchor.x+.62,.28))/vec2(.45,.55); float place=exp(-dot(fc,fc))+.42*exp(-dot(fd,fd))+.17;
      smoke=mix(mix(fa1,fa2,smoothstep(.38,.66,n1)),mix(fb1,fb2,smoothstep(.38,.66,n1)),tk)*smoothstep(.22,.82,n2)*place*much*(.3+.7*e1)*(1.-.45*lit)*(1.-.35*smoothstep(1.,2.,prog)); }
    c.rgb*=mix(1.,smoothstep(.56,.02,s.y),dark*.86*(1.-pp*(1.-clamp((dark-.62)/.4,0.,1.)*(1.-melt)))); float disc=0., table=0., mA=0.; vec3 mC=vec3(0.);
    // a dark planet rises behind the opening scene; its lit edge explains the orange light
    float show=(1.-smoothstep(.05,.8,turn))*step(burn,0.); if(show>0.){ vec2 o=(s-vec2(anchor.x-.02,.19)+mouse*.008)/(1.+turn*.5); float R=.56, d=length(o)-R, side=clamp(dot(normalize(o),normalize(vec2(-.50,-.86)))*.5+.5,0.,1.);
      bg=mix(bg,bg*.32+vec3(.10,.028,.004)*pow(clamp(1.+d/.3,0.,1.),2.)*side,(1.-smoothstep(-.0015,.0015,d))*show*e1); disc=(1.-smoothstep(-.0015,.0015,d))*show*e1; clear*=1.-.55*(1.-smoothstep(-.0015,.0015,d))*show;
      float glow=exp(-abs(d)*230.)*1.1+exp(-max(d,0.)*15.)*.34*step(0.,d)+exp(min(d,0.)*34.)*.2*step(d,0.); bg+=vec3(1.,.42,.09)*glow*pow(side,3.2)*show*e1; }
    bg*=1.-.62*lit;
    float dawn=ease((prog-3.35)/.65); if(dawn>0.){ float d=length(s-vec2(0.,1.57))-1.35, mid=exp(-s.x*s.x*2.6);
      bg=mix(bg,bg*.4+vec3(.05,.013,.002)*mid,(1.-smoothstep(-.002,.002,d))*dawn); table=(1.-smoothstep(-.002,.002,d))*dawn; clear*=1.-(1.-smoothstep(-.002,.002,d))*dawn; bg+=vec3(1.,.43,.1)*(exp(-abs(d)*210.)*.95+exp(-max(d,0.)*9.)*.33*step(0.,d))*(.22+.78*mid)*dawn*(1.+rise*.55);
      bg+=(vec3(1.,.36,.07)*exp(-max(d,0.)*4.2)*.34+vec3(1.,.72,.42)*exp(-abs(d)*46.)*.42)*exp(-s.x*s.x*mix(9.,3.,rise))*step(-.004,d)*rise*dawn; }
    // education: a cratered moon, with an orbit around it that is lit as far as the score
    if(ecl.w>0.){ vec2 o=s-ecl.xy+mouse*.010; float R=ecl.z*(.86+.14*ease(ecl.w)), l=length(o), d=l-R, on=ease(ecl.w), T=6.28318, out1=max(d,0.), k=l/R;
      float side=.5+.5*dot(o/max(l,1e-4),vec2(.83,.55)); bg+=vec3(1.,.40,.09)*(exp(-out1/R*3.6)*.20+exp(-out1/R*15.)*.24)*side*side*on+vec3(1.,.80,.60)*exp(-out1/R*9.)*.07*on;
      vec3 q=vec3(o.x/R,-o.y/R,sqrt(max(1.-k*k,.0001))); float cs=cos(arc.z), sn=sin(arc.z); vec3 b3=vec3(q.x*cs-q.z*sn,q.y,q.x*sn+q.z*cs);
      float u1=atan(b3.x,b3.z)/T, u2=fract(u1+1.); vec4 g=texture2D(moon,vec2(fwidth(u1)<=fwidth(u2)+1e-5?u1:u2,asin(clamp(b3.y,-1.,1.))/3.14159+.5));
      if(k<1.01){ float cp=max(length(b3.xz),.001); vec3 E=vec3(b3.z,0.,-b3.x)/cp, N=cross(b3,E);
        vec3 n=normalize(b3-(E*g.r+N*g.g)*.74); n=vec3(n.x*cs+n.z*sn,n.y,-n.x*sn+n.z*cs);
        vec3 L=normalize(vec3(-.62+mouse.x*.20,.46-mouse.y*.20,.66)); float w=clamp((dot(n,L)+.20)/1.20,0.,1.)*smoothstep(-.42,.30,dot(q,L));
        // shade runs from deep ember through apricot to warm cream
        vec3 c3=mix(vec3(.040,.014,.009),vec3(.46,.155,.055),smoothstep(.0,.30,w)); c3=mix(c3,vec3(.86,.60,.42),smoothstep(.20,.56,w)); c3=mix(c3,vec3(1.,.93,.84),smoothstep(.46,.95,w)); c3*=mix(vec3(.90,.60,.42),vec3(1.),smoothstep(.45,.95,g.b))*(.35+.65*g.b);
        float fr=pow(1.-q.z,3.); c3+=vec3(1.,.42,.10)*fr*max(q.x*.85-q.y*.5,0.)*.95+vec3(1.,.86,.70)*fr*max(-q.x*.6+q.y*.6,0.)*.16;
        mC=c3; mA=on*smoothstep(.0016,-.0016,d); bg=mix(bg,c3,mA); clear*=1.-on*smoothstep(.0016,-.0016,d); }
      // the orbit
      float Q=ecl.z*1.24, ed=abs(l-Q), a=fract(atan(o.x,-o.y)/T+1.), lit=step(arc.x,a)*step(a,arc.y);
      bg+=on*(vec3(1.,.80,.55)*smoothstep(.0021,.0006,ed)*(.13+.87*lit)+vec3(1.,.45,.12)*exp(-ed*210.)*.30*lit);
      vec2 tip=o-Q*vec2(sin(arc.y*T),-cos(arc.y*T)); float b=length(tip), rb=.0125; vec3 bn=vec3(tip/rb,sqrt(max(1.-b*b/(rb*rb),0.)));
      bg+=on*vec3(1.,.5,.16)*exp(-b*48.)*.4; bg=mix(bg,vec3(.16,.06,.02)+vec3(1.,.62,.28)*pow(clamp(dot(bn,normalize(vec3(-.6,-.45,.6))),0.,1.),.8)*1.1,on*smoothstep(rb+.0008,rb-.0008,b)); }
    vec3 lineC=bg; bg=grade(bg,s)+smoke*clear;
    // the light look: a cream page with window light on it, where every glow turns into a clay tint
    if(pp>0.){ float g=max(dot(lineC-vec3(.027,.019,.015),vec3(.6,.3,.1)),0.)*(1.-mA);
      vec3 pg=mix(vec3(.962,.930,.886),vec3(.925,.866,.798),smoothstep(-.45,.5,s.y)); float q=s.x*.80+s.y*.60+(mist(s*1.3+time*.012)-.5)*.05;
      float ray=smoothstep(.13,.07,abs(q+.40))+smoothstep(.055,.02,abs(q+.20))*.8+smoothstep(.17,.09,abs(q-.46))*.55; pg+=vec3(.026,.030,.034)*ray*smoothstep(.55,-.4,s.y)*(1.-.8*max(disc,table)); pg-=vec3(.020,.030,.038)*smoothstep(.38,.72,mist(s*1.6+vec2(time*.013,-time*.009)+30.));
      pg=mix(pg,mix(vec3(.914,.796,.702),vec3(.878,.722,.612),smoothstep(-.35,.45,s.y)),disc); pg=mix(pg,mix(vec3(.886,.800,.702),vec3(.835,.722,.604),smoothstep(.2,.5,s.y)),table);
      pg*=exp(-min(g,1.1)*vec3(.24,.78,1.04)); pg=mix(pg,vec3(.47,.31,.245)+grade(mC,s)*vec3(.52,.62,.66),mA); bg=mix(bg,pg,pp); }
    if(turn<.6){ vec2 w=word(s,0.)+word(s,1.); float shade=1.-.13*(body1(p+vec2(5.,0.)).r+body1(p+vec2(10.,3.)).r+body1(p+vec2(16.,5.)).r+body1(p+vec2(23.,7.)).r); skin*=1.-w.g*.95;
      bg=mix(bg,mix(vec3(.985,.953,.918)*shade,vec3(.200,.130,.098),pp),w.r); c.rgb=mix(c.rgb,mix(vec3(1.,.50,.13),vec3(1.,.62,.42),pp),w.g*smoothstep(.35,.8,a)*.95); }
    c.rgb=mix(grade(c.rgb,s),c.rgb,skin);
    vec3 col=bg*(1.-a*.985)+c.rgb; if(pp>0.){ float hold=1.-melt*clamp((dark-.62)/.4,0.,1.)*smoothstep(-.02,.17,s.y), ma=smoothstep(.42,.95,a), ap=ma*hold; vec3 steps=c.rgb*(1.-smoothstep(0.,.5,a))*hold; col=mix(col,bg*exp(-steps*vec3(1.5,2.2,2.6))*(1.-ap)+(c.rgb*ma+vec3(.045,.028,.020)*ma)*hold,pp); } if(sweep<9.) col+=hb.x*b1*exp(-abs(length(s-seed)-sweep+.2)*13.)*.10+(1.-hb.x)*vec3(1.,.4,.07)*exp(-abs(length(s-seed)-sweep+.2)*13.)*.10; col+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.013;
    gl_FragColor=vec4(col,1.);
  }` }));
back.frustumCulled = false; back.renderOrder = 0;

/* ---------- sparks: they leave the photo, weave into silk, then draw an archway, then a horizon ---------- */
const RIB = 3, CU = small ? 270 : 560, CV = small ? 30 : 46, N = RIB * CU * CV, geo = new THREE.BufferGeometry();
const attr = (n, size, f) => { const a = new Float32Array(N * size); for (let i = 0; i < N; i++) a.set(f(i), i * size); geo.setAttribute(n, new THREE.BufferAttribute(a, size)); };
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const cv = document.createElement('canvas'); cv.width = 240; cv.height = 320; const cx = cv.getContext('2d', { willReadFrequently: true });
cx.drawImage(two.image, 0, 0, 240, 320); const cl = cx.getImageData(0, 0, 240, 320).data; cx.drawImage(twoM.image, 0, 640, 480, 640, 0, 0, 240, 320); const mk = cx.getImageData(0, 0, 240, 320).data;
const from = []; for (let i = 0; i < 240 * 320; i++) if (mk[i * 4] > 130) { const l = cl[i * 4] / 255, times = 1 + Math.round(l * 5); for (let k = 0; k < times; k++) from.push([(i % 240) * 4 + 2, Math.floor(i / 240) * 4 + 2, l]); }
attr('position', 3, () => { const f = from[Math.floor(rnd() * from.length)]; return [f[0] + rnd() * 4 - 2, f[1] + rnd() * 4 - 2, f[2]]; });
attr('silk', 3, (i) => { const r = Math.floor(i / (CU * CV)), j = i % (CU * CV); return [((j % CU) + rnd() * 0.5) / CU * 2 - 1, Math.floor(j / CU) / (CV - 1) * 2 - 1, r]; });
attr('rand', 3, () => [rnd(), rnd(), rnd()]);
const order = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
attr('ball', 4, (q) => { const i = order[q], n = Math.floor(N * 0.74);
  if (i < n) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), t = i * 2.399963, x = Math.cos(t) * r, z = Math.sin(t) * r, land = Math.sin(x * 3.1 + 1) * Math.sin(y * 3.7 + 0.6) + Math.sin(z * 4.1 + x * 2.3) * 0.55 + Math.sin(y * 9 + z * 7) * 0.16; return [x, y, z, Math.abs(y * 0.93 + x * 0.36) < 0.03 ? 1 : land > 0.16 ? 0.55 : 0.12]; }
  const t = rnd() * 6.2832, b = rnd(), r = b < 0.55 ? 1.36 + rnd() * 0.17 : 1.6 + rnd() * 0.16; return [Math.cos(t) * r, Math.cos(t) * r * -0.3 + (rnd() - 0.5) * 0.012, Math.sin(t) * r, 2]; });
const sparks = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: COMMON + `
  uniform float calm; uniform vec3 arch; attribute vec3 silk,rand; attribute vec4 ball; varying vec3 col; varying float al;
  void main(){
    float burn=clamp(prog-1.,0.,1.), orb=clamp(prog-2.,0.,1.); const float hh=1.112;
    vec2 q=position.xy; float at=burnAt(q)*.62; float go=clamp((burn-at)/.38,0.,1.);
    if(prog<1.001||(go<=0.)){ gl_Position=vec4(9.); gl_PointSize=0.; col=vec3(0.); al=0.; return; }
    vec2 s=(fromTwo(q)-focus)/span+anchor; vec3 a=vec3(s.x,-s.y,0.)*2.*hh;
    // silk
    float r=silk.z, u=silk.x, x=u*2.9, T=time*.32+r*1.9;
    float tw=u*(1.7+r*.35)+T*.55+sin(u*2.1+T)*.7, wide=.40-.07*r;
    vec3 b=vec3(x,-.5+r*.13+sin(u*2.4+T*.9)*.2+sin(u*5.1-T*1.3)*.045,-.25*r);
    b.y+=silk.y*wide*cos(tw); b.z+=silk.y*wide*sin(tw)*1.5; b.y+=sin(silk.y*5.+u*7.+T*2.)*.014;
    float g=ease(go); vec3 p=mix(a,b,g);
    float air=4.*g*(1.-g); vec2 curl=vec2(fbm(a.xy*1.7+rand.x*.6+time*.1)-.5,fbm(a.yx*1.9+9.+rand.y*.6)-.5);
    p.xy+=(curl*1.5+vec2(.28,.3))*air*(.4+rand.z*.9); p.z+=(rand.x-.4)*air*1.3;
    // an archway of light: each spark finds its place along the outline, one side after the other
    float start=rand.x*.25+(1.-(u*.5+.5))*.25, o=ease((orb-start)/.5); float spin=time*.16, cs=cos(spin), sn=sin(spin);
    bool ring=ball.w>1.5; vec3 n=ball.xyz; n.xz=mat2(cs,-sn,sn,cs)*n.xz; float R=.7; if(ring){ n=ball.xyz; float ph=time*.1; float cc=cos(ph),ss=sin(ph); vec2 xz=mat2(cc,-ss,ss,cc)*n.xz; n=vec3(xz.x,xz.x*-.3+(ball.y+ball.x*.3),xz.y); }
    const float AR=.462, AS=.8; float walk=rand.x*(AS*2.+3.14159*AR), stray=rand.y*rand.y*rand.y*.16; vec3 c;
    if(walk<AS) c=vec3(-AR-stray,walk,0.); else if(walk<AS+3.14159*AR){ float w1=3.14159-(walk-AS)/AR; c=vec3(cos(w1)*(AR+stray),AS+sin(w1)*(AR+stray),0.); } else c=vec3(AR+stray,AS*2.+3.14159*AR-walk,0.);
    c.xy+=vec2(sin(time*.7+rand.y*30.),cos(time*.6+rand.x*40.))*(.003+stray*.12); c=c*arch.z+vec3(arch.xy,(rand.y-.5)*.1); float edge=step(rand.z,.16);
    float far=ease(prog-3.); if(far>0.){ if(ring) far=ease((prog-3.)*2.); vec3 h=vec3(n.xy*3.,n.z*.7)+vec3(0.,-3.49,0.); c=ring?c:mix(c,h,far); }
    float ao=4.*o*(1.-o); vec3 mid=mix(p,c,o); float sw=(1.-o)*o*3.2; vec2 ctr=arch.xy+vec2(0.,.6*arch.z)*(1.-far); vec2 dl=mid.xy-ctr; dl=mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*dl; p=vec3(ctr+dl,mid.z+(rand.y-.4)*ao*.7);
    vec4 V=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*V;
    vec2 lw=vec2(lamp.x*asp,lamp.y)*hh-p.xy; float near=exp(-dot(lw,lw)*7.)*lamp.z;
    // light on the silk gathers where it turns edge-on
    float fold=pow(1.-abs(cos(tw+.5)),2.), thread=.55+.45*cos(silk.y*70.7), rimS=smoothstep(.86,1.,abs(silk.y));
    vec3 silkC=mix(vec3(.62,.17,.02),vec3(1.,.62,.26),fold)*(.30+1.05*fold)*thread+vec3(1.,.70,.40)*rimS*.7; silkC*=smoothstep(1.,.72,abs(u))*(1.-.22*r)*(1.-.66*calm)*(1.-ease(ecl.w*1.4));
    vec3 ember=mix(vec3(1.,.4,.07),vec3(1.,.74,.5),position.z*.8)*(.16+.75*rand.y*rand.y);
    col=mix(ember,silkC,smoothstep(.45,1.,g));
    float lit=pow(clamp(dot(n,normalize(vec3(.78,.42,.38))),0.,1.),.9), limb=pow(1.-clamp(n.z,0.,1.),3.);
    vec3 pc=ring?mix(vec3(1.,.46,.1),vec3(1.,.82,.58),rand.y)*(.14+.42*smoothstep(-1.4,1.4,n.x)):(ball.w>.9?vec3(1.,.8,.5)*(.25+lit*1.2):mix(vec3(.75,.2,.03),vec3(1.,.72,.45),ball.w)*(.06+lit*(.55+ball.w*2.1)))+vec3(1.,.45,.1)*limb*(.12+lit*.8);
    float vis=ring?(n.z<0.&&length(n.xy)<1.?0.:1.):smoothstep(-.04,.1,n.z);
    vec3 rimC=mix(vec3(1.,.42,.08),vec3(1.,.80,.52),rand.y*rand.x)*edge*(.30+.35*sin(time*(1.+rand.y*2.)+rand.x*50.)*rand.y);
    col=mix(col,mix(rimC,pc*vis*(ring?0.:1.5),ease(far*1.6)),smoothstep(.35,.95,o)); col*=1.+near*1.6; col+=vec3(1.,.45,.12)*near*.12*(1.-ecl.w*(1.-o));
    al=mix(.95,.62,smoothstep(.5,1.,g))*smoothstep(0.,.05,go); al=mix(al,.95,o);
    gl_PointSize=px*(mix(1.5+rand.z*rand.z*2.6,2.15,g)+ao*.6+far*1.1-o*(1.-far)*.5)*4.15/-V.z*${small ? '1.25' : '1.0'}; col=grade(col,gl_Position.xy/gl_Position.w*vec2(asp,-1.)*.5); if(pap.y>.5) col=vec3(.24,.60,.72)*min(max(col.r,max(col.g,col.b)),1.)*.58;
  }`, fragmentShader: 'varying vec3 col; varying float al; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(col,al*(1.-r*r)); }' }));
sparks.frustumCulled = false; sparks.renderOrder = 1;

/* ---------- sky: sparse stars and a few small rocks, always behind the person ---------- */
U.fly = { value: 0 }; U.calm = { value: 0 };
const BEHIND = COMMON + `
  uniform sampler2D oneM,twoM,name; uniform vec4 rows; uniform float fly;
  float seen(sampler2D m,vec4 R,vec2 q){ vec2 u=(q-R.xy)/R.zw; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 0.; return texture2D(m,vec2(u.x,clamp(u.y,.002,.996)*.5+.5)).r; }
  // 1 in open sky, 0 where the person or the steps are
  float open(vec2 s){
    vec2 p=focus+(s-anchor)*span; float turn=clamp(prog,0.,1.), burn=clamp(prog-1.,0.,1.);
    float line=mix(1.24,-.24,turn), f=(s.x-anchor.x)*span/1150.+.5+s.y*.16, k=1.-smoothstep(line+.12,line-.12,f);
    float body=max(seen(oneM,ONE,p)*step(k,.95),seen(twoM,TWO,toTwo(p))*step(.05,k));
    float left=burn>0.?smoothstep(0.,.05,burnAt(toTwo(p))*.62-burn):1.;
    float ground=smoothstep(.0,.2,s.y)*(1.-smoothstep(.9,1.3,abs(prog-1.)*1.5))*.9;
    float ball=(1.-smoothstep(1.346,1.354,length(s-vec2(0.,1.57))))*smoothstep(3.3,3.8,prog); // the horizon is solid too
    float shut=ecl.w*(1.-smoothstep(ecl.z-.003,ecl.z+.02,length(s-ecl.xy+mouse*.012)));
    return (1.-shut)*(1.-smoothstep(.04,.3,body)*left)*(1.-ground)*(1.-ball)*(1.-(rows.z>0.?texture2D(name,vec2(s.x/asp+.5,s.y+.5)).r*step(prog,.25)*step(.6,born):0.));
  }`;
const SN = small ? 170 : 380, sg = new THREE.BufferGeometry(), sa = new Float32Array(SN * 3), sb = new Float32Array(SN * 3);
let sd = 77; const sr = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
for (let i = 0; i < SN; i++) { sa.set([sr() * 2 - 1, sr() * 2 - 1, sr()], i * 3); sb.set([sr(), sr(), sr()], i * 3); }
sg.setAttribute('position', new THREE.BufferAttribute(sa, 3)); sg.setAttribute('rand', new THREE.BufferAttribute(sb, 3));
const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: BEHIND + `
  attribute vec3 rand; varying vec3 col;
  void main(){
    float z=fract(position.z-fly), d=.35+z*1.65;                              // drifting slowly towards us
    vec2 s=position.xy*vec2(asp,1.)*1.05/d+vec2(-mouse.x,-mouse.y)*.016/d;
    float big=step(.955,rand.x), glint=.78+.22*sin(time*(.5+rand.y*1.1)+rand.z*40.);
    float a=smoothstep(0.,.12,z)*smoothstep(1.,.72,z)*glint*mix(.34+.62*rand.x*rand.x,1.,big)*open(s)*ease(born*1.6-.5);
    col=mix(vec3(1.,.93,.85),vec3(1.,.62,.30),step(.8,rand.y))*a*mix(ha.z,hb.z,turned(s)); col=grade(col,s); if(pap.y>.5) col=vec3(.22,.50,.60)*max(col.r,col.b)*.6;
    gl_PointSize=px*mix(1.6+rand.x*1.1,3.7,big)*mix(1.25,.85,z); gl_Position=vec4(s.x*2./asp,-s.y*2.,0.,1.);
  }`, fragmentShader: 'varying vec3 col; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(col*(1.-r*r*.8),1.); }' }));
stars.frustumCulled = false; stars.renderOrder = 0.2;

let rock = new THREE.IcosahedronGeometry(1, 3); { const q = rock.attributes.position, w = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { w.fromBufferAttribute(q, i); const b = 1 + 0.2 * Math.sin(w.x * 3.1 + w.y * 2) + 0.14 * Math.sin(w.y * 5.3 - w.z * 3.7) + 0.07 * Math.sin(w.z * 11 + w.x * 9); q.setXYZ(i, w.x * b * 1.25, w.y * b * 0.86, w.z * b); } rock.computeVertexNormals(); }
const rg = new THREE.InstancedBufferGeometry(); rg.setAttribute('position', rock.attributes.position); rg.setAttribute('normal', rock.attributes.normal);
// start across, height on screen, size, speed
const rocks = [[0.1, -0.33, 0.0125, 0.0042], [0.83, -0.2, 0.0085, 0.0055], [0.24, 0.05, 0.0065, 0.0062], [0.93, 0.1, 0.015, 0.0036], [0.6, -0.4, 0.005, 0.007]]; rg.instanceCount = small ? 3 : 5;
rg.setAttribute('way', new THREE.InstancedBufferAttribute(new Float32Array(rocks.flat()), 4));
const belt = new THREE.Mesh(rg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, vertexShader: COMMON + `
  uniform float fly; attribute vec4 way; varying vec3 n; varying vec2 at; varying float far;
  void main(){
    float a=time*(.1+way.w*9.)+way.x*20., b=.6+way.y*3.; mat3 R=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
    vec3 q=R*position; n=R*normal; float x=fract(way.x+time*way.w*.5+fly*way.z*9.);
    at=vec2((x-.5)*(asp+.12),way.y+sin(time*.09+way.x*9.)*.012)-mouse*way.z*1.5+vec2(q.x,-q.y)*way.z;
    far=way.z/.015; gl_Position=vec4(at.x*2./asp,-at.y*2.,0.,1.);
  }`, fragmentShader: BEHIND + `
  varying vec3 n; varying vec2 at; varying float far;
  void main(){ vec3 m=normalize(n); float key=pow(max(dot(m,normalize(vec3(.8,.42,.3))),0.),1.3), fill=max(dot(m,normalize(vec3(-.6,.5,.6))),0.);
    vec3 c=vec3(.032,.024,.02)+vec3(.95,.42,.13)*key*.62+vec3(.5,.45,.41)*fill*.13; c=mix(grade(c,at),vec3(.72,.57,.47)+vec3(.20,.21,.20)*key+vec3(.07)*fill,mix(pap.x,pap.y,turned(at))); gl_FragColor=vec4(c*(.55+.45*far),open(at)*ease(born*1.6-.5)*(.6+.35*far)*(1.-.45*mix(pap.x,pap.y,turned(at)))); }` }));
belt.frustumCulled = false; belt.renderOrder = 0.3;

const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30); cam.position.z = 4.15; world.add(back, stars, belt, sparks);
// on a light page the sparks and stars darken what is behind them, like ink, instead of glowing
function ink() { const on = U.pap.value.y > 0.5; for (const o of [sparks, stars]) Object.assign(o.material, on ? { blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : { blending: THREE.AdditiveBlending }); } ink();
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; // set before anything is prepared, so nothing has to be prepared twice
/* The moon's surface was worked out ahead of time and saved as three stacked grey pictures: slopes east and north, and brightness.
   Here they are unpacked into one map (r, g, b). Slopes are stored as square roots, which keeps gentle ground smooth. */
const MW = small ? 1024 : 2048, moonMap = new THREE.WebGLRenderTarget(MW, MW / 2, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8 }); U.moon.value = moonMap.texture;
async function loadMoon() {
  const src = await tex(small ? '/me/moon-small.webp' : '/me/moon.webp'), shop = new THREE.Scene(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { src: { value: src } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D src;
    float at(float k){ return texture2D(src,vec2(v.x,(clamp(v.y,${1 / MW},${1 - 1 / MW})+k)/3.)).r; } float slope(float k){ float s=at(k)*2.-1.; return s*abs(s)*1.8; }
    void main(){ gl_FragColor=vec4(slope(0.),slope(1.),at(2.),1.); }` })); sheet.frustumCulled = false; shop.add(sheet);
  await gl.compileAsync(shop, cam); gl.setRenderTarget(moonMap); gl.render(shop, cam); gl.setRenderTarget(null); src.dispose(); src.image.close?.(); sheet.geometry.dispose(); sheet.material.dispose();
}
/* ---------- the door to the 3D world: built once the first screen is up and the browser is idle ---------- */
 const passage = document.querySelector('.doorway');
const archAt = (a) => (a > 1.1 ? [a * 1.112 * 0.4, -0.7, 1.13] : [-0.07 * Math.min(0.86, a * 1.45), -0.97, Math.min(0.86, a * 1.45)]);
function placeDoor() { const a = innerWidth / innerHeight, [x, y, k] = archAt(a), px = innerHeight / 2.224, set = (n, v) => passage.style.setProperty(n, v + 'px'); U.arch.value.set(x, y, k); door?.layout(a); set('--dx', innerWidth / 2 + (x - 0.46 * k) * px); set('--dw', 0.92 * k * px); set('--dy', innerHeight / 2 - (y + 1.26 * k) * px); set('--dh', 1.28 * k * px); }
async function readyShots() { for (const i of document.querySelectorAll('.shot img')) { i.loading = 'eager'; await i.decode().catch(() => {}); await new Promise((r) => setTimeout(r, 60)); } } // project pictures are unpacked before you reach them
function askDoor() { asked = busy = true; readyShots(); (window.requestIdleCallback ?? setTimeout)(async () => { const { createBalls } = await import('./balls.js'), b = await createBalls(gl, small); b.layout(innerWidth / innerHeight); b.setTheme(THEMES[theme()]); await b.warm(); b.layout(innerWidth / innerHeight); b.setTheme(THEMES[theme()]); balls = b; await new Promise((r) => setTimeout(r, 200)); const { createDoor } = await import('./door.js'); const d = createDoor(gl, small); d.layout(innerWidth / innerHeight); d.setTheme(THEMES[theme()]); await d.warm(); d.layout(innerWidth / innerHeight); d.setTheme(THEMES[theme()]); door = d; setTimeout(() => { busy = false; }, 600); }); }
const kit = document.querySelector('.kit'); kit.querySelectorAll('span').forEach((e) => { e.addEventListener('pointerenter', (ev) => { const k = balls?.names.indexOf(e.textContent) ?? -1; if (k < 0 || ev.pointerType === 'touch' || narrow) return; balls.state.pick = k; e.classList.add('me'); kit.classList.add('pick'); }); e.addEventListener('pointerleave', () => { if (balls) balls.state.pick = -1; e.classList.remove('me'); kit.classList.remove('pick'); }); });
document.querySelectorAll('.enter').forEach((a) => { a.addEventListener('pointerenter', () => door && (door.state.hover = 1)); a.addEventListener('pointerleave', () => door && (door.state.hover = 0));
  a.addEventListener('click', (e) => { if (!door || !door.state.show || reduced || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (door.state.go) return; door.state.go = 0.001; document.body.classList.add('going'); setTimeout(() => { location.href = a.href; }, 1560); }); });
addEventListener('pageshow', (e) => { if (e.persisted) { document.body.classList.remove('going'); if (door) door.state.go = 0; } });
let held = null, dpr = Math.min(devicePixelRatio, 1.75), shots, narrow = false; const SHARP = Math.min(dpr, 1);
/* Lowers sharpness a step only after two slow seconds in a row, so one busy moment never blurs the page. */
let qf = 0, qt = 0, slowFor = 0; function quality(raw) { if (raw > 0.1) { qf = qt = 0; return; } qf++; qt += raw; if (qt < 1) return; slowFor = qf / qt < 50 ? slowFor + 1 : 0; qf = qt = 0; if (slowFor > 1 && dpr > SHARP) { slowFor = 0; dpr = Math.max(SHARP, dpr * 0.85); resize(); if (goal0) shots[0] = [...goal0]; } }
function resize() {
  const a = innerWidth / innerHeight, wide = a > 1.1; cam.aspect = a; cam.updateProjectionMatrix(); gl.setPixelRatio(dpr); gl.setSize(innerWidth, innerHeight, false); U.asp.value = a; U.px.value = (dpr * innerHeight) / 810;
  narrow = !wide; placeDoor(); balls?.layout(a); document.documentElement.style.setProperty('--edu', innerWidth * 0.71 - innerHeight * 0.355 - Math.min(64, Math.max(19, innerWidth * 0.04)) - 26 + 'px'); // room left of the moon's orbit
  // where the camera looks in each scene: [x, y, how much it sees, where that sits on screen]
  const h = Math.max(730, 420 / a), words = wide ? 0 : secs[1].querySelector('.in').getBoundingClientRect().bottom / innerHeight, b = Math.max(1700, 900 / a, 1230 / Math.max(0.17, 0.95 - words)); // on tall screens the person sits below the words
  shots = wide ? [[505, 308, 715, Math.min(a * 0.24, 0.5), 0], [479, 600, 1360, Math.min(a * 0.23, 0.46), 0], [479, 570, 1480, a * 0.2, 0]] : [[490, 90 - h * 0.13 + h * 0.5, h, 0, 0], [455, 1325 - b * 0.5, b, 0, 0], [455, 1280 - b * 0.5, b * 1.08, 0, 0]];
}
addEventListener('resize', resize); resize();

/* The name is sized to stop just short of the hair, whatever its length. */
const pen = document.createElement('canvas').getContext('2d'), layered = 'letterSpacing' in pen && 'fontStretch' in pen; let nameTex;
function setName() {
  const W = innerWidth, H = innerHeight, root = document.documentElement.style, words = [...h1.children], gut = h1.parentElement.getBoundingClientRect().left, [fx, , sp, ax] = shots[0];
  const edge = W / 2 + (ax + (368 - fx) / sp) * H; // where the hair begins
   
  root.setProperty('--name', '100px'); const wide = Math.max(...words.map((w) => w.offsetWidth));
  const size = narrow ? Math.min(((W - gut * 2) / wide) * 100, W * 0.17, H * 0.12) : Math.min(((edge - H * 0.045 - gut) / wide) * 100, H * (H < 720 ? 0.148 : 0.175)); root.setProperty('--name', size + 'px');
  if (narrow) { // tall windows: the whole face stays above the name, and wider ones move the person right
    const top = h1.getBoundingClientRect().top / H, w = W / H, h = Math.max(730, 420 / w, 275 / Math.max(0.2, top - 0.135)); shots[0] = [490, 76 + h * 0.335, h, THREE.MathUtils.clamp((w - 0.5) * 0.42, 0, 0.17), 0]; }
  frame(true);
  if (!narrow) root.setProperty('--col', Math.max(330, W / 2 + (ax + (222 - fx) / sp) * H - gut - 12) + 'px'); else root.removeProperty('--col');
  const on = layered && !narrow; document.body.classList.toggle('layered', on); tone(); if (!on) { U.rows.value.z = -9; return; }
  const k = Math.min(2, Math.max(1, dpr)), c = pen.canvas; c.width = W * k; c.height = H * k; pen.scale(k, k);
  pen.font = `800 ${size}px "Archivo Variable"`; pen.fontStretch = 'expanded'; pen.letterSpacing = -0.045 * size + 'px'; pen.lineJoin = 'round'; pen.lineWidth = Math.max(2.4, size * 0.026);
  const f = pen.measureText('H'), box = h1.getBoundingClientRect(), base = (size - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent;
  const put = (how) => words.forEach((w, i) => pen[how](w.textContent, box.left, box.top + i * size + base));
  // green holds the outline alone, red the solid letters
  pen.strokeStyle = '#0f0'; put('strokeText'); pen.globalCompositeOperation = 'destination-out'; put('fillText'); pen.globalCompositeOperation = 'source-over'; pen.fillStyle = '#f00'; put('fillText');
  nameTex?.dispose(); nameTex = new THREE.CanvasTexture(c); nameTex.flipY = false; nameTex.generateMipmaps = false; nameTex.minFilter = THREE.LinearFilter; U.name.value = nameTex;
  U.rows.value.set(box.top / H - 0.5, (box.top + size) / H - 0.5, size / H, 0);
}
/* On tall screens the words cross the black jumper. On the light page each letter is therefore cream
   where it covers the person and coffee brown where it covers the page. */
/* On the light page nothing hides the end of the photo, so on wide screens it sits lower: the real sleeve reaches the bottom. */
let usual = null, goal0 = null;
function frame(now) {
  if (now) usual = [...shots[0]]; goal0 = [...usual];
  if (THEMES[theme()].paper && !narrow) goal0[1] = 628 - usual[2] / 2;
  if (now) shots[0] = [...goal0];
}
let figure = null, toned = '';
function tone() {
  const on = narrow && !!THEMES[theme()].paper; document.body.classList.toggle('toned', on); if (!on) return;
  const W = innerWidth, H = innerHeight, [fx, fy, sp, ax] = goal0, k = H / sp, S = 0.5; // one photo unit in pixels
  if (!figure) { const c = document.createElement('canvas'), i = oneM.image; c.width = i.width; c.height = i.height / 2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, -c.height); const d = x.getImageData(0, 0, c.width, c.height); for (let q = 0; q < d.data.length; q += 4) { d.data[q + 3] = d.data[q]; d.data[q] = 255; d.data[q + 1] = 245; d.data[q + 2] = 232; } x.putImageData(d, 0, 0); figure = { c, d: d.data }; }
  const X = W / 2 + ax * H + (221 - fx) * k, Y = H / 2 + (41 - fy) * k, w = 530 * k, h = 662 * k, box = h1.parentElement.getBoundingClientRect(), key = [W, H, X, Y, k].join();
  if (key !== toned) { toned = key; const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const x = c.getContext('2d'); x.fillStyle = '#33231b'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(figure.c, X * S, Y * S, w * S, h * S); x.drawImage(figure.c, 0, figure.c.height * 0.89, figure.c.width, 1, X * S, (Y + h * 0.89) * S, w * S, 300 * k * S); h1.style.setProperty('--both', `url(${c.toDataURL()})`); h1.style.setProperty('--full', `${W}px ${H}px`); }
  h1.querySelectorAll('i').forEach((i) => { i.style.backgroundPosition = `${-(box.left + i.offsetLeft)}px ${-(box.top + i.offsetTop)}px`; });
  const role = document.querySelector('.role'), r = role.getBoundingClientRect(), row = Math.min(Math.floor(figure.c.height * 0.89), Math.max(0, Math.round((r.top + r.height / 2 - Y) / h * figure.c.height))); let q = 0; while (q < figure.c.width && figure.d[(row * figure.c.width + q) * 4 + 3] < 128) q++;
  role.style.setProperty('--cut', X + (q / figure.c.width) * w - r.left + 'px');
}
addEventListener('resize', setName); await document.fonts.load('800 100px "Archivo Variable"').catch(() => {}); resize(); setName();

/* ---------- motion ---------- */
const m = { x: 0, y: 0, on: false }; let first = true;
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; m.x = (e.clientX / innerWidth) * 2 - 1; m.y = 1 - (e.clientY / innerHeight) * 2; m.on = true; if (first) { first = false; U.lamp.value.set(m.x, m.y, 0); } }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { m.on = false; });
const clock = new THREE.Timer(); let p = pic(stageAt()), v = 0, t = 0, ready = 0, drift = 0;
/** Moves p to a goal with a soft start and stop and a top speed, however the visitor scrolls. */
function glide(goal, dt) { const T = 0.42, w = 2 / T, x = w * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), lim = 0.95 * T, ch = THREE.MathUtils.clamp(p - goal, -lim, lim), to = p - ch, tmp = (v + w * ch) * dt; v = (v - w * tmp) * ex; p = to + (ch + tmp) * ex; }
const at = (i, q) => { q = Math.min(q, 2); const k = Math.min(1, Math.floor(q)), f = THREE.MathUtils.smoothstep(q - k, 0, 1); return THREE.MathUtils.lerp(shots[k][i], shots[k + 1][i], f); };
await gl.compileAsync(world, cam).catch(() => {}); live = true; plain(); clearTimeout(late); hideStill(); document.body.classList.add('ready'); // prepared in the background, so nothing freezes
gl.setAnimationLoop(() => {
  clock.update(); const raw = clock.getDelta(), dt = Math.min(raw, 0.05); if (!busy) quality(raw); if (!reduced) t += dt;
  if (!asked && (t > 1.2 || reduced)) { loadMoon().catch(() => {}); askDoor(); }
  lenis?.raf(performance.now()); const now = jump < 0 ? stageAt() : jump, goal = pic(now); if (ready++ > 3) setScene(now);
  if (held !== null) p = held; else if (reduced) p = goal; else glide(goal, dt);
  const snap = Math.round(p); U.prog.value = Math.abs(p - snap) < 0.004 ? snap : p; U.time.value = t; if (U.sweep.value < 9) { U.sweep.value += dt * (0.5 + U.sweep.value * 1.5); if (U.sweep.value > U.asp.value + 1.7) U.sweep.value = 99; } U.born.value = Math.min(1, U.born.value + dt / 2.8);
  if (!reduced) U.fly.value += dt * (0.006 + Math.min(Math.abs(v), 1) * 0.05); // stars pass a touch faster while a scene changes
  for (let i = 0; i < 4; i++) shots[0][i] = damp(shots[0][i], goal0[i], 3, dt); // a new look may frame the photo differently
  const s = secs[now]; U.calm.value = damp(U.calm.value, s.id === 'stack' ? 1.5 : s.id === 'skills' ? 1.25 : s.classList.contains('flow') ? 1 : 0, 3, dt); moonrise(s.id === 'education', dt); drift = damp(drift, reduced ? 0 : jump < 0 ? (scrollY - tops[now]) / tall[now] : 0, 5, dt); // the picture answers every bit of scroll
  U.focus.value.set(at(0, p), at(1, p) + drift * 26); U.span.value = at(2, p) * (1 - drift * 0.07) * (1 + (1 - THREE.MathUtils.smootherstep(U.born.value, 0, 1)) * 0.12); U.anchor.value.set(at(3, p), at(4, p)); U.dark.value = Math.max(0, 1 - p * 1.6) * (narrow ? 1.08 : 0.62);
  const l = U.lamp.value; l.x = damp(l.x, m.x, 8, dt); l.y = damp(l.y, m.y, 8, dt); l.z = damp(l.z, m.on ? 1 : 0, 4, dt);
  const mx = m.on ? m.x : Math.sin(t * 0.5) * 0.55, my = m.on ? m.y : Math.cos(t * 0.4) * 0.3; U.mouse.value.set(damp(U.mouse.value.x, mx, 3, dt), damp(U.mouse.value.y, -my, 3, dt));
  sun.burst = Math.max(0, sun.burst - dt / 4); U.rise.value = damp(U.rise.value, s.id === 'contact' ? sun.goal + Math.sin(Math.PI * sun.burst) * 1.5 : 0, 2.2, dt);
  const inDoor = door?.update(dt, t, s.id === 'world' && p > 2.2, THREE.MathUtils.clamp(drift * 1.6, 0, 1), U.mouse.value); const near = s.id === 'skills' || s.id === 'stack', roll = balls?.update(dt, near && p > 1.45 ? (s.id === 'stack' ? 1 : 0) : null, now > secs.findIndex((x) => x.id === 'stack') ? 1 : -1); U.lit.value = Math.max(door ? door.state.show : 0, balls ? balls.state.stack * (roll ? 1 : 0) : 0);
  sparks.visible = p > 1.001 || ready < 4; back.visible = true; gl.render(world, cam); if (roll) balls.draw(); if (inDoor) door.draw();
});
if (import.meta.env.DEV) { window.__hold = (x) => { held = x; }; window.__U = U; } // lets tests freeze one moment
