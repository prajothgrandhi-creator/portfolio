export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// Small DOM builder; text always goes in as text, never as markup.
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in n && k !== 'list' ? (n[k] = v) : n.setAttribute(k, v);
  n.append(...kids.flat().filter((x) => x != null)); return n;
}
export const link = (label, url, cls = '') => el('a', { href: url, className: cls, ...(url.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) }, label);
/** Lowers render sharpness a step at a time whenever the frame rate stays low. */
export function autoQuality(start, apply, min = 0.8) {
  let q = start, frames = 0, time = 0, warm = 0;
  return (rawDt) => {
    if (rawDt > 0.25 || (warm += rawDt) < 1.5) return; // ignore loading and tab switches
    frames++; time += rawDt;
    if (time < 1) return;
    if (frames / time < 52 && q > min) { q = Math.max(min, q * 0.82); apply(q); }
    frames = time = 0;
  };
}
