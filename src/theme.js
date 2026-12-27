// The looks. cream is the only light one (paper: 1): glows become clay tones on a cream page. Each holds the page colours (css), how orange light is re-coloured in the
// picture (cool, hot), the smoke (fog, two colours) and the lights on the balls and the door.
import { reduced } from './util.js';
export const THEMES = {
  ember: { on: 0, cool: [1, 0.4, 0.07], hot: [1, 0.72, 0.45], fog: 0, f1: [0.3, 0.09, 0.01], f2: [0.3, 0.09, 0.01], stars: 1, rim: '#ff7420', panel: ['#ff7a1a', '#ff5a10'], lamp: '#ff8a30', title: '#ff7a1a', leaf: '#ff7a1a', leafDeep: '#f0650f', glow: '#ff5a10', air: '#ffc79a', fill: '#ffb27a', bar: '#070504' },
  crimson: { on: 1, cool: [1, 0.035, 0.05], hot: [1, 0.4, 0.33], fog: 1, f1: [0.4, 0.008, 0.016], f2: [0.62, 0.03, 0.03], stars: 0.55, rim: '#ff2a26', panel: ['#ff2622', '#d8101a'], lamp: '#ff4a40', title: '#ff3d42', leaf: '#e3262b', leafDeep: '#c3161f', glow: '#d01018', air: '#ffb0a0', fill: '#ff8a7a', bar: '#070303' },
  space: { on: 1, cool: [0.36, 0.22, 1], hot: [0.6, 0.68, 1], fog: 0.9, f1: [0.05, 0.1, 0.46], f2: [0.3, 0.07, 0.5], stars: 1.9, rim: '#6a5cff', panel: ['#6f5cff', '#2f6bff'], lamp: '#8f86ff', title: '#9a86ff', leaf: '#7059f0', leafDeep: '#5a43d6', glow: '#4b36d8', air: '#c3c0ff', fill: '#9a96ff', bar: '#04040b' },
  cream: { paper: 1, on: 1, cool: [0.95, 0.40, 0.24], hot: [1, 0.76, 0.58], fog: 0, f1: [0, 0, 0], f2: [0, 0, 0], stars: 0.8, rim: '#ffc49c', panel: ['#ffd9b8', '#eeb08c'], lamp: '#ffd2ac', title: '#a8492f', ink: '#33231b', room: '#8d7566', leaf: '#c56a4c', leafDeep: '#b2583b', glow: '#7a3018', air: '#fff0de', fill: '#ffe6cf', frame: '#cfa381', bar: '#f1e7da' },
};
const root = document.documentElement, group = document.querySelector('.hues'), buttons = [...group.querySelectorAll('button')], hear = [];
let now = THEMES[root.dataset.hue] ? root.dataset.hue : 'cream';
const show = () => { root.dataset.hue = now; buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === now)); document.querySelector('meta[name="theme-color"]').content = THEMES[now].bar; };
show();
export const theme = () => now;
/** fn(name, x, y) runs on every change; x and y are where on the page it was picked */
export const onTheme = (fn) => hear.push(fn);
group.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b || b.dataset.pick === now) return; now = b.dataset.pick; try { localStorage.setItem('look', now); } catch { /* private window: it simply isn't remembered */ } const r = b.getBoundingClientRect(); if (!reduced) { root.classList.add('turning'); clearTimeout(show.t); show.t = setTimeout(() => root.classList.remove('turning'), 1100); } show(); hear.forEach((fn) => fn(now, r.left + r.width / 2, r.top + r.height / 2)); });
