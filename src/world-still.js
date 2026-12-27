// The planet in pictures, for browsers that cannot draw 3D. The page itself runs as usual (stops, words, projects, night);
// only the drawing is swapped for a ready-made picture of the stop you are at.
const canvas = document.querySelector('#world'); let box = null, layers, front = 0, last = '', on = false;
/** Stands in for the 3D renderer: keeps the page's clock going and draws nothing. */
export const noRenderer = () => ({ shadowMap: {}, setPixelRatio() {}, setSize() {}, render() {}, setAnimationLoop(fn) { const go = () => { fn(); requestAnimationFrame(go); }; requestAnimationFrame(go); } });
export function useStills(yes) {
  on = yes; if (on && !box) {
    const css = document.createElement('style'); css.textContent = '#stills{position:fixed;inset:0;pointer-events:none}#stills[hidden]{display:none}#stills i{position:absolute;inset:0;background:center/cover no-repeat;opacity:0}#stills .under{opacity:1}#stills .top{opacity:1;z-index:1;animation:arrive .7s ease both}@keyframes arrive{from{opacity:0}}.flat #world{opacity:0}.flat .sparks{display:none}'; document.head.append(css);
    box = document.createElement('div'); box.id = 'stills'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i></i><i></i>'; layers = [...box.children]; canvas.after(box);
    const hint = document.querySelector('#hint'); hint.textContent = 'This browser can\'t show the moving 3D planet, so here it is in pictures. Use the arrows to look around. Restarting the browser may bring the 3D back.';
  }
  if (box) box.hidden = !on; document.body.classList.toggle('flat', on);
}
/** Called every frame with the stop you are nearest to. */
export function still(id, dark) {
  if (!on) return; const src = `/still/world-${innerWidth / innerHeight > 1.1 ? 'wide' : 'tall'}-${id}-${dark ? 'night' : 'day'}.webp`; if (src === last) return; last = src;
  const img = new Image(); img.onload = () => { if (last !== src) return; const old = layers[front]; front = 1 - front; layers[front].style.backgroundImage = `url(${src})`; layers[front].className = 'top'; old.className = old.style.backgroundImage ? 'under' : ''; }; img.src = src;
}
