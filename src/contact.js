// The contact form. Each answered field makes the sun behind the planet rise a little more.
// Paste a free key from web3forms.com here and messages arrive in the inbox it was made for.
// The key is meant to be public; the email address itself never appears on the site.
const KEY = '4588ea26-718d-4e9e-a9aa-81c80e2e28ef';
const URL = 'https://api.web3forms.com/submit';

const form = document.querySelector('.letter'), said = form.querySelector('.said'), send = form.querySelector('button'), fields = [...form.querySelectorAll('.field')].map((box) => ({ box, el: box.querySelector('input,textarea'), err: box.querySelector('small') }));
export const sun = { goal: 0, burst: 0 };

const problem = ({ el }) => {
  const v = el.value.trim();
  if (el.required && !v) return { name: 'Please add your name.', email: 'Please add your email so I can reply.', message: 'Please write a short message.' }[el.name];
  return el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'This email looks incomplete. Try name@example.com.' : '';
};
const mark = (f) => { const p = problem(f); f.err.textContent = p; f.box.classList.toggle('bad', !!p); p ? f.el.setAttribute('aria-invalid', 'true') : f.el.removeAttribute('aria-invalid'); return !p; };
const count = () => { sun.goal = fields.filter((f) => f.el.value.trim() && !problem(f)).length / fields.length; };
fields.forEach((f) => { f.el.addEventListener('input', () => { if (f.box.classList.contains('bad')) mark(f); if (!send.disabled) said.textContent = ''; count(); }); f.el.addEventListener('blur', () => f.el.value.trim() && mark(f)); });
form.addEventListener('pointermove', (e) => fields.forEach(({ box }) => { const r = box.getBoundingClientRect(); box.style.setProperty('--mx', e.clientX - r.left + 'px'); box.style.setProperty('--my', e.clientY - r.top + 'px'); }), { passive: true });

form.addEventListener('submit', async (e) => {
  e.preventDefault(); if (send.disabled) return; said.textContent = '';
  const wrong = fields.filter((f) => !mark(f)); if (wrong.length) { wrong[0].el.focus(); return; }
  if (form.elements.website.value) return; // only bots fill in the hidden field
  if (!KEY) { said.textContent = "This form isn't connected yet, so nothing was sent. Please message me on LinkedIn."; return; }
  send.disabled = true; send.textContent = 'Sending…'; said.textContent = '';
  try {
    const { name, email, subject, message } = Object.fromEntries(new FormData(form));
    const r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: KEY, name, email, subject: subject.trim() || `Portfolio message from ${name}`, message }), signal: AbortSignal.timeout(15000) });
    if (!r.ok || !(await r.json()).success) throw 0;
    form.reset(); sun.goal = 0; sun.burst = 1; said.textContent = `Thank you, ${name.trim().split(/\s+/)[0]}. Your message is on its way.`;
  } catch { said.textContent = "That didn't send. Your message is still here, so please try again or use LinkedIn."; }
  send.disabled = false; send.textContent = 'Send message';
});
