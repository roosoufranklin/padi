// Small animation helpers.
const calm = matchMedia('(prefers-reduced-motion:reduce)');
function count(e, a, b, unit) { const T = performance.now(), D = 1100, put = n => { e.textContent = n; if (unit) { const s = document.createElement('small'); s.textContent = unit; e.append(s) } }; if (calm.matches) return put(b); const id = e.run = {}; const f = t => { if (!e.isConnected && t - T > 500 || e.run !== id) return; const q = Math.min(1, Math.max(0, t - T) / D); put(Math.round(a + (b - a) * (1 - (1 - q) ** 4))); if (q < 1) requestAnimationFrame(f) }; requestAnimationFrame(f) }
// Seek bar: the parts already watched are filled in
function track(c, dur, map) { const w = 600; if (c.width !== w) { c.width = w; c.height = 8 } const g = c.getContext('2d'); g.clearRect(0, 0, w, 8); if (!dur || !map) return; g.fillStyle = '#fff'; const n = Math.ceil(dur / 5); for (let i = 0; i < n; i++) if (map[i] === '1') g.fillRect(i / n * w, 0, w / n + 1, 8) }
// Glass ripple with a tick when a lesson is finished
function party() { navigator.vibrate?.([18, 50, 18, 50, 60]); if (calm.matches) return Promise.resolve(); const e = document.getElementById('party'); e.innerHTML = '<i></i><i></i><i></i><div><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>'; e.classList.add('on'); return new Promise(r => setTimeout(() => { e.classList.remove('on'); e.innerHTML = ''; r() }, 1900)) }
