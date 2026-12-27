// The mark painted on each ball, drawn in code. Every mark sits in a box about 200 wide around 0,0.
const TAU = Math.PI * 2, HEAD = '"Archivo Variable",sans-serif';
const INK = '#1b1410';
function word(c, text, y, size, color = INK, weight = 750) { c.font = `${weight} ${size}px ${HEAD}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(text, 0, y); }
function hex(c, r, y = 0) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.sin((i / 6) * TAU) * r, y - Math.cos((i / 6) * TAU) * r); c.closePath(); }
function shield(c, dark, light, n) {
  const half = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, -112); c.lineTo(82 * s, -112); c.lineTo(67 * s, 42); c.lineTo(0, 62); c.fill(); };
  half(-1, dark); half(1, dark); c.save(); c.translate(0, -8); c.scale(0.8, 0.84); c.translate(0, -2); half(1, light); c.restore(); word(c, n, -26, 112, '#fff', 850);
}
function drum(c, x, y, w, h, col) { const e = w * 0.2; c.fillStyle = col; c.beginPath(); c.ellipse(x, y - h / 2, w / 2, e, 0, Math.PI, TAU); c.lineTo(x + w / 2, y + h / 2); c.ellipse(x, y + h / 2, w / 2, e, 0, 0, Math.PI); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; for (const k of [-0.5, -0.13, 0.22]) { c.beginPath(); c.ellipse(x, y + h * k, w / 2 - 3, e, 0, 0, Math.PI); c.stroke(); } }

const PY = ['M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05z',
  'M21.04 6.11l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01z'];
const CAT = 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z';

export const LOGOS = {
  Java(c) { c.strokeStyle = '#e8590c'; c.lineWidth = 13; c.lineCap = 'round'; for (const [x, s] of [[-14, 1], [22, 0.8]]) { c.beginPath(); c.moveTo(x, -28); c.bezierCurveTo(x - 38 * s, -58, x + 40 * s, -76, x + 4, -114 * s); c.stroke(); }
    c.strokeStyle = c.fillStyle = '#2f6c9e'; c.beginPath(); c.moveTo(-62, -12); c.lineTo(56, -12); c.bezierCurveTo(54, 46, 30, 52, -3, 52); c.bezierCurveTo(-38, 52, -60, 46, -62, -12); c.fill(); c.lineWidth = 11; c.beginPath(); c.arc(60, 12, 19, -1.5, 1.7); c.stroke(); word(c, 'Java', 92, 54, '#e8590c'); },
  Python(c) { c.save(); c.scale(7, 7); c.translate(-12, -16.5); c.fillStyle = '#3572a5'; c.fill(new Path2D(PY[0])); c.fillStyle = '#f7c32e'; c.fill(new Path2D(PY[1])); c.fillStyle = '#fff'; for (const [x, y] of [[8.6, 3.05], [15.3, 21]]) { c.beginPath(); c.arc(x, y, 0.92, 0, TAU); c.fill(); } c.restore(); word(c, 'Python', 92, 50, '#3572a5'); },
  C(c) { hex(c, 112); c.fillStyle = '#2f5f9e'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 25; c.lineCap = 'butt'; c.beginPath(); c.arc(4, 0, 46, 0.75, TAU - 0.75); c.stroke(); },
  JavaScript(c) { c.fillStyle = '#f7d327'; c.fillRect(-100, -100, 200, 200); c.font = `850 122px ${HEAD}`; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = INK; c.fillText('JS', 88, 86); },
  SQL(c) { drum(c, 0, -36, 122, 96, '#e8590c'); word(c, 'SQL', 88, 62); },
  HTML(c) { shield(c, '#d9481f', '#f0672f', '5'); word(c, 'HTML', 96, 50, '#d9481f'); },
  CSS(c) { shield(c, '#2457c9', '#3a7bea', '3'); word(c, 'CSS', 96, 50, '#2457c9'); },
  React(c) { c.strokeStyle = c.fillStyle = '#23a7cf'; c.lineWidth = 9; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, -28, 96, 36, (i * Math.PI) / 3, 0, TAU); c.stroke(); } c.beginPath(); c.arc(0, -28, 17, 0, TAU); c.fill(); word(c, 'React', 102, 50, '#23a7cf'); },
  'Node.js'(c) { hex(c, 82, -34); c.fillStyle = '#4f9a41'; c.fill(); word(c, 'JS', -30, 72, '#fff', 850); word(c, 'Node.js', 88, 52, '#3f8233'); },
  Express(c) { word(c, 'ex', -32, 150, INK, 200); word(c, 'Express', 74, 50); },
  MySQL(c) { c.font = `800 74px ${HEAD}`; const a = c.measureText('My').width, b = c.measureText('SQL').width; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#2f6c8f'; c.fillText('My', -(a + b) / 2, 52); c.fillStyle = '#e8820c'; c.fillText('SQL', a - (a + b) / 2, 52); drum(c, 0, -54, 88, 66, '#2f6c8f'); },
  MongoDB(c) { c.fillStyle = '#3f9c43'; c.beginPath(); c.moveTo(0, -122); c.bezierCurveTo(62, -62, 58, 4, 4, 38); c.lineTo(0, 38); c.bezierCurveTo(-58, 4, -62, -62, 0, -122); c.fill(); c.fillStyle = '#2f7a35'; c.beginPath(); c.moveTo(0, -122); c.bezierCurveTo(62, -62, 58, 4, 4, 38); c.lineTo(0, 38); c.fill(); c.fillStyle = '#c9d8bf'; c.fillRect(-3.5, -40, 7, 98); word(c, 'MongoDB', 92, 46, '#2f7a35'); },
  Git(c) { c.save(); c.translate(0, -30); c.rotate(Math.PI / 4); c.fillStyle = '#ee4d2e'; c.beginPath(); c.roundRect(-62, -62, 124, 124, 16); c.fill(); c.restore(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 11; c.beginPath(); c.moveTo(-8, -82); c.lineTo(-8, 18); c.moveTo(-8, -60); c.lineTo(32, -26); c.stroke(); for (const [x, y] of [[-8, -64], [-8, 14], [34, -24]]) { c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill(); } word(c, 'Git', 92, 54, '#ee4d2e'); },
  GitHub(c) { c.save(); c.translate(-72, -108); c.scale(9, 9); c.fillStyle = INK; c.fill(new Path2D(CAT)); c.restore(); word(c, 'GitHub', 80, 50); },
  LangChain(c) { c.strokeStyle = '#1f6f5c'; c.lineWidth = 17; for (const s of [-1, 1]) { c.save(); c.translate(s * 31, -30 - s * 24); c.rotate(-0.66); c.beginPath(); c.roundRect(-46, -25, 92, 50, 25); c.stroke(); c.restore(); } word(c, 'LangChain', 76, 42, '#1f6f5c'); },
};
export const NAMES = Object.keys(LOGOS);

/** One ball's skin: the mark on the front and again on the back. */
export function skin(name, h) {
  const cv = document.createElement('canvas'); cv.width = h * 2; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = '#fbf6f1'; c.fillRect(0, 0, h * 2, h);
  for (const x of [0.5, 1.5]) { c.save(); c.translate(x * h, h / 2); c.scale(h / 512, h / 512); LOGOS[name](c); c.restore(); }
  return cv;
}
