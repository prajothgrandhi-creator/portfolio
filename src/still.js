// When a browser cannot draw the 3D picture (graphics help switched off, or its graphics part has stopped),
// show ready-made pictures of the same scenes instead of an empty page.
const root = document.documentElement, body = document.body, stage = document.querySelector('#stage'); let box = null, layers, front = 0, last = '', watch, seen = '', hue = '';
function paint() {
  const s = document.querySelector('section.on')?.id ?? 'top', src = `/still/${innerWidth / innerHeight > 1.1 ? 'wide' : 'tall'}-${s}-${root.dataset.hue}.webp`; if (src === last) return; last = src;
  // a new colour spreads from the button that was pressed; a new section glides in from the way you are scrolling
  const k = [...document.querySelectorAll('section')].findIndex((x) => x.id === s), how = !seen ? 'fade' : hue !== root.dataset.hue ? 'spread' : k >= seen - 1 ? 'down' : 'upward'; seen = k + 1; hue = root.dataset.hue;
  if (how === 'spread') { const b = document.querySelector('.hues [aria-pressed=true]').getBoundingClientRect(); box.style.setProperty('--x', (b.width ? b.left + b.width / 2 : innerWidth / 2) + 'px'); box.style.setProperty('--y', (b.width ? b.top + b.height / 2 : 0) + 'px'); }
  const img = new Image(); img.onload = () => { if (last !== src) return; front = 1 - front; layers[front].style.backgroundImage = `url(${src})`; layers[front].className = 'up1 ' + how + (src.includes('tall-about') ? ' low' : ''); layers[1 - front].className = layers[1 - front].style.backgroundImage ? 'under' + (layers[1 - front].className.includes('low') ? ' low' : '') : ''; const old = layers[1 - front]; setTimeout(() => { if (last === src) old.className = ''; }, 1200); }; img.src = src;
}
export function showStill() {
  if (!box) { box = document.createElement('div'); box.id = 'still'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i></i><i></i>'; layers = [...box.children]; stage.after(box); watch = new MutationObserver(paint); }
  body.classList.add('stills'); body.classList.remove('waiting'); paint(); watch.observe(root, { attributeFilter: ['data-hue'] }); document.querySelectorAll('section').forEach((s) => watch.observe(s, { attributeFilter: ['class'] })); addEventListener('resize', paint);
}
export function hideStill() { if (!box) return; body.classList.remove('stills'); watch.disconnect(); removeEventListener('resize', paint); }
