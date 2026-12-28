// Living wallpaper: glass objects for the course's subject, over light whose colour follows progress.
const LOOKS = { mech: 'Mechanical', math: 'Maths', hist: 'History', phys: 'Physics', code: 'Coding', chem: 'Chemistry and biology', elec: 'Electrical', any: 'General' };
const WORDS = {
  mech: /mechanic|machine|fixture|\bbiw\b|\bcad\b|catia|solidworks|siemens nx|\bnx\b|\bfea\b|\bfem\b|ansys|gear|weld|truss|beam|friction|manufactur|robot|thermodynamic|\bfluid|strength of material|gd&t|automobile|engine\b|இயந்திர/gi,
  math: /\bmath|calculus|algebra|geometr|trigonometr|integra(l|tion)|differential|probabilit|statistic|matri(x|ces)|equation|theorem|கணித|கணக்கு/gi,
  hist: /histor|ancient|empire|chola|pandya|pallava|mughal|\bking|dynast|civili[sz]ation|world war|medieval|archaeolog|temple|வரலாறு|சோழ|பாண்டிய/gi,
  phys: /physic|quantum|relativity|optics|astronom|cosmolog|universe|\bspace\b|gravity|இயற்பியல்/gi,
  code: /\bcod(e|ing)|program|python|javascript|\bjava\b|\brust\b|\bhtml|\bcss\b|\breact|algorithm|data structure|software|web dev|machine learning|\bsql\b|\bai\b|c\+\+|c#/gi,
  chem: /chemi|biolog|organic|molecul|\bcell|genetic|\bdna\b|anatomy|botany|zoolog|nutrition|metallurg|வேதியியல்|உயிரியல்/gi,
  elec: /electric|electronic|circuit|arduino|esp32|\bvoltage|semiconductor|\bpcb\b|embedded|\bplc\b|transistor|\bmotor|மின்/gi };
function subject(c) { if (LOOKS[c.look]) return c.look; const body = c.vids.map(v => v.t).join(' | '); let best = 'any', top = 0; for (const k in WORDS) { const n = (c.title.match(WORDS[k]) || []).length * 5 + (body.match(WORDS[k]) || []).length; if (n > top) { top = n; best = k } } return best }
// x and y in % of the screen, size in vmin-like units, tilt, drift seconds
const SPOTS = [[74, 5, 210, 14, 34], [-9, 25, 190, -16, 41], [70, 47, 170, 10, 37], [6, 64, 150, 18, 45], [62, 84, 200, -12, 39], [30, 40, 96, -8, 31]];
const defs = (d, i) => `<defs><linearGradient id="f${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--g1)"/><stop offset=".5" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--g3)"/></linearGradient><linearGradient id="e${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient><clipPath id="c${i}"><path clip-rule="evenodd" d="${d}"/></clipPath><path id="p${i}" fill-rule="evenodd" d="${d}"/><filter id="b${i}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs>`;
// The sharp copy is for the Today screen. The soft copy is blurred once, so panels over it need no live blur.
const glass = (d, i) => `<svg viewBox="-20 -20 140 140">${defs(d, i)}<g class="sharp">${[6, 5, 4, 3, 2, 1].map(k => `<use href="#p${i}" x="${k * .75}" y="${k}" fill="var(--side)"/>`).join('')}<use href="#p${i}" fill="url(#f${i})"/><g clip-path="url(#c${i})"><use href="#p${i}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="6"/></g><use href="#p${i}" fill="none" stroke="url(#e${i})" stroke-width=".9"/></g><g class="soft" filter="url(#b${i})"><use href="#p${i}" fill="url(#f${i})"/></g></svg>`;
let shown;
function wallpaper(c, done) { // done: 0 to 1
  const w = document.getElementById('wall'), r = document.documentElement.style, mix = a => done <= .5 ? `color-mix(in oklch,${a[1]} ${done * 200}%,${a[0]})` : `color-mix(in oklch,${a[2]} ${(done - .5) * 200}%,${a[1]})`;
  const s = c ? subject(c) : 'any', key = s + done; if (shown === key) return; const first = !shown, box = w.querySelector('.objs'), same = !first && shown.startsWith(s); shown = key;
  const put = () => {
    r.setProperty('--h1', mix(['#1f6bff', '#8a3dff', '#ff7a1c'])); r.setProperty('--h2', mix(['#12b7d9', '#d03fd0', '#ff3f5e'])); r.setProperty('--acc', mix(['#1f55e0', '#7a34dd', '#c2450a']));
    if (!same) { box.innerHTML = Object.entries(SHAPES[s]).map(([k, d], i) => { const [x, y, z, t] = SPOTS[i]; return `<div style="left:${x}%;top:${y}%;--z:${z};--i:${i}"><b style="transform:rotate(${t}deg)" data-spin="${/gear|nut|bearing|coin/.test(k) ? 1 : ''}">${glass(d, i)}</b></div>` }).join(''); floaters = [...box.querySelectorAll('b')] }
    w.classList.remove('out') };
  if (first) put(); else { w.classList.add('out'); setTimeout(put, 380) }
}
// The drift is about a pixel a second, so eight small steps a second look the same as sixty and cost far less.
let floaters = [], clock = 0, lastScroll = 0;
addEventListener('scroll', () => { lastScroll = performance.now() }, { passive: true });
setInterval(() => {
  const b = document.body.classList; if (document.hidden || calm.matches || b.contains('playing') || b.contains('open') || b.contains('light') || b.contains('plain') || performance.now() - lastScroll < 400) return;
  clock += .125; floaters.forEach((e, i) => { const [, , z, t, d] = SPOTS[i], a = clock / d * 3.14159 + i; e.style.transform = `translate3d(${(Math.sin(a) * z * .09).toFixed(2)}px,${(Math.cos(a * .8) * z * .1).toFixed(2)}px,0) rotate(${(t + (e.dataset.spin ? clock * 4 : Math.sin(a * .7) * 5)).toFixed(2)}deg)` })
}, 125);
// Watches real scrolling. If this phone keeps dropping frames, live blur and drift are switched off.
function watchFrames(on) { let slow = 0, n = 0, l = 0, run = 0; const f = t => { if (l && t - l < 250) { n++; if (t - l > 26) slow++ } l = t; if (n >= 90) { if (slow / n > .22) { removeEventListener('scroll', go); on(); return } n = slow = 0 } if (t - lastScroll < 200) requestAnimationFrame(f); else { run = 0; l = 0 } }; const go = () => { if (!run) { run = 1; l = 0; requestAnimationFrame(f) } }; addEventListener('scroll', go, { passive: true }) }
