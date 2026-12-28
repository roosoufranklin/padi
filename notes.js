// Screenshots for notes: storage, capture on computers, and cropping and placing phone screenshots.
const MARK = [0, 229, 160]; // colour of the thin guide shown beside the video while a phone screenshot is expected
const pics = {
  db: () => pics.p ||= new Promise((ok, no) => { const r = indexedDB.open('padi-pics', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => { pics.p = null; no(r.error) } }),
  run: async (mode, f) => { const d = await pics.db(); return new Promise((ok, no) => { const t = d.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || Error('Storage failed')) }) },
  put: (id, blob) => { navigator.storage?.persist?.().catch(() => {}); return pics.run('readwrite', s => s.put(blob, id)) },
  get: id => pics.run('readonly', s => s.get(id)), del: ids => pics.run('readwrite', s => { ids.forEach(i => s.delete(i)) })
};
const secs = x => { if (typeof x === 'number') return x; const p = String(x ?? '').trim().split(':').map(Number); return p.length && p.every(n => n >= 0) ? p.reduce((a, b) => a * 60 + b, 0) : NaN };
function shrink(src, x, y, w, h) { const k = Math.min(1, 1600 / w), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('That picture could not be saved')), 'image/jpeg', .86)) }

/* ---------- one-tap capture, where the browser has it ---------- */
const canGrab = !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const tab = {
  async open() {
    if (tab.v?.srcObject?.active) return;
    const s = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser', frameRate: 10 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
    if (s.getVideoTracks()[0].getSettings().displaySurface !== 'browser') { s.getTracks().forEach(t => t.stop()); throw Error('Choose this browser tab, not a window or the whole screen') }
    const v = tab.v = document.createElement('video'); v.muted = true; v.srcObject = s; await v.play(); await new Promise(r => setTimeout(r, 450));
  },
  async shot(el) { const v = tab.v, r = el.getBoundingClientRect(), k = v.videoWidth / innerWidth, y = Math.max(0, r.top), b = Math.min(innerHeight, r.bottom); if (b - y < 40) throw Error('Scroll up so the video is on screen'); return shrink(v, r.left * k, y * k, r.width * k, (b - y) * k) },
  close() { tab.v?.srcObject?.getTracks().forEach(t => t.stop()); tab.v = null }
};

/* ---------- phone screenshots ---------- */
// What the screen looked like when the button was pressed, so the video can be cut out later
const geometry = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, W: innerWidth, H: innerHeight, full: !!document.fullscreenElement } };
async function cutout(file, g) {
  const im = await createImageBitmap(file); try {
    const W = im.width, H = im.height, all = () => shrink(im, 0, 0, W, H); if (!g) return await all();
    if (g.full && Math.abs(W / H - g.W / g.H) < .03) { const k = W / g.W, j = H / g.H; return await shrink(im, g.l * k, g.t * j, g.w * k, g.h * j) }
    if (W > H !== g.W > g.H) return await all();
    // Find the guide: a run of its colour in the margin left of the video
    const k = W / g.W, x = Math.round(Math.max(1, g.l / 2) * k), c = document.createElement('canvas'); c.width = 1; c.height = H; const q = c.getContext('2d'); q.drawImage(im, x, 0, 1, H, 0, 0, 1, H); const d = q.getImageData(0, 0, 1, H).data;
    let a = -1, b = -1; for (let y = 0; y < H; y++) if (MARK.every((m, i) => Math.abs(d[y * 4 + i] - m) < 45)) { if (a < 0) a = y; b = y }
    return b - a > g.h * k * .6 ? await shrink(im, g.l * k, a, g.w * k, b - a + 1) : await all();
  } finally { im.close() }
}
// Phones name screenshots by date, for example Screenshot_20261228-114012.png
function takenAt(f) { const m = /(20\d\d)[-_.]?(\d\d)[-_.]?(\d\d)[-_. ]+(?:at )?(\d\d)[-_.]?(\d\d)[-_.]?(\d\d)/.exec(f.name); if (m) return +new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]); return Date.now() - f.lastModified > 4000 ? f.lastModified : 0 }
// Pairs each picture with the button press just before it; the rest go in order
function pair(files, marks, known) { // known: was the video playing at this moment?
  const F = files.map((f, i) => ({ f, i, at: takenAt(f) })).sort((a, b) => a.at && b.at ? a.at - b.at : a.i - b.i), left = [...marks].sort((a, b) => a.w - b.w), out = [];
  for (const x of F) if (x.at) { const m = left.filter(m => x.at >= m.w - 2500 && x.at <= m.w + 90000).sort((a, b) => b.w - a.w)[0]; if (m) { x.m = m; left.splice(left.indexOf(m), 1) } }
  for (const x of F) { if (!x.m && !(x.at && known(x.at))) x.m = left.shift(); out.push(x) } return out;
}

/* ---------- inside the Android app ---------- */
const phoneApp = window.PadiApp ? { n: 0, wait: {}, tell: m => window.PadiApp.postMessage(JSON.stringify(m)),
  shot: el => new Promise((ok, no) => { const id = ++phoneApp.n, r = el.getBoundingClientRect(); phoneApp.wait[id] = { ok, no }; setTimeout(() => { if (phoneApp.wait[id]) { delete phoneApp.wait[id]; no(Error('The screenshot took too long. Tap again.')) } }, 8000); phoneApp.tell({ a: 'shot', id, l: r.left, t: r.top, w: r.width, h: r.height, W: innerWidth }) }) } : null;
if (phoneApp) window.PadiApp.onmessage = e => { const m = JSON.parse(e.data), w = phoneApp.wait[m.id]; if (!w) return; delete phoneApp.wait[m.id]; if (m.error || !m.data) return w.no(Error(m.error === 'offscreen' ? 'Scroll up so the video is on screen' : m.error === 'blank' ? 'That came out black. Let the video play for a second, then tap again.' : 'That did not work. Tap again.')); w.ok(new Blob([Uint8Array.from(atob(m.data), c => c.charCodeAt(0))], { type: 'image/jpeg' })) };
