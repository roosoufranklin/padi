{
const $ = s => document.querySelector(s), app = $('#app'), KEY = 'padi.v1';
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-') };
const mmss = s => { s = Math.max(0, Math.floor(s || 0)); const H = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return H ? `${H}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}` };
const I = { play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>', cam: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M9.2 4a1.5 1.5 0 0 0-1.3.75L6.9 6.5H4.5A2.5 2.5 0 0 0 2 9v8.5A2.5 2.5 0 0 0 4.5 20h15a2.5 2.5 0 0 0 2.5-2.5V9a2.5 2.5 0 0 0-2.5-2.5h-2.4l-1-1.75A1.5 1.5 0 0 0 14.8 4zM12 8.7a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6zm0 2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z"/></svg>', pause: '<svg viewBox="0 0 24 24"><rect x="5.5" y="4" width="4.6" height="16" rx="1.4"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.4"/></svg>', full: '<svg viewBox="0 0 24 24"><path d="M4 9V5a1 1 0 0 1 1-1h4v2H6v3zm11-5h4a1 1 0 0 1 1 1v4h-2V6h-3zM4 15h2v3h3v2H5a1 1 0 0 1-1-1zm14 0h2v4a1 1 0 0 1-1 1h-4v-2h3z"/></svg>', tick: '<svg class="tick" viewBox="0 0 24 24" aria-label="Done" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' };

/* ---------- saved state ---------- */
const fresh = () => ({ v: 1, courses: [], cur: 0, sheets: {}, quiz: {}, notes: {}, log: {}, days: {}, set: { key: '', model: 'gemini-3.8-flash', lang: 'English', goal: 60, fx: 'auto' } });
let S = fresh(); try { const r = JSON.parse(localStorage.getItem(KEY)); if (r?.v === 1) S = { ...S, ...r, set: { ...S.set, ...r.set } } } catch {}
let warned = 0; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { if (!warned++) toast('This browser is not saving your progress') } };
const C = () => S.courses[S.cur];
const pct = c => c.vids.length ? Math.round(c.vids.filter(v => v.done).length / c.vids.length * 100) : 0;
const seen = v => v.done ? 1 : v.dur && v.map ? Math.min(1, [...v.map].filter(x => x === '1').length / Math.ceil(v.dur / 5)) : 0;
const nextI = c => { const i = c.vids.findIndex(v => !v.done); return i < 0 ? 0 : i };
const streak = () => { let n = 0, o = S.days[today()] >= 60 ? 0 : -1; while (S.days[today(o)] >= 60) { n++; o-- } return n };
let tt; const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3600) };

function addDemo() {
  S.courses.push({ id: 'demo', title: DEMO.title, demo: 1, vids: DEMO.vids.map(([id, t, dur], i) => ({ id, t, dur, pos: i === 2 ? 38 : 0, done: i < 2 ? 1 : 0, map: i === 2 ? '1'.repeat(8) : '' })) });
  S.sheets[DEMO.vids[0][0]] = demoSheet(DEMO.vids[0][0]); S.sheets[DEMO.vids[1][0]] = demoSheet(DEMO.vids[1][0]);
  S.cur = S.courses.length - 1; save();
}
const demoSheet = id => clean(DEMO.vids.find(v => v[0] === id)[3]);
const arr = x => Array.isArray(x) ? x : [], str = x => typeof x === 'string' ? x : x == null ? '' : String(x);
function clean(j) { // accepts objects or short tuples, returns one safe shape
  const g = (o, ...k) => Array.isArray(o) ? o : k.map(n => o?.[n]);
  const q = arr(j.quiz).map(o => { const [Q, op, a, w] = g(o, 'q', 'options', 'a', 'why'); return { q: str(Q), o: arr(op).map(str), a: +a, w: str(w) } }).filter(x => x.q && x.o.length > 1 && x.a >= 0 && x.a < x.o.length);
  const r = { tldr: str(j.tldr), eli: str(j.eli15 ?? j.eli), learnt: arr(j.learnt).map(str), mem: arr(j.memorise ?? j.mem).map(o => g(o, 'q', 'a').map(str)), fx: arr(j.formulas ?? j.fx).map(o => g(o, 'f', 'means', 'when').map(str)), use: arr(j.practical ?? j.use).map(o => g(o, 'where', 'how').map(str)), quiz: q, tl: arr(j.notes ?? j.tl).map(o => { const [t, x] = g(o, 'at', 'text'); return [secs(t), str(x)] }).filter(x => x[0] >= 0 && x[1]) };
  if (!r.tldr) throw Error('The answer had no summary in it'); return r;
}

/* ---------- views ---------- */
let P, view = '';
function vToday() {
  const c = C(), i = nextI(c), v = c.vids[i], all = pct(c) === 100, s = S.days[today()] || 0, g = S.set.goal * 60, st = streak();
  const ring = (r, w, f, k = '') => { const L = 2 * Math.PI * r; return `<circle class="rail" cx="50" cy="50" r="${r}" stroke-width="${w}"/><circle class="arc ${k}" cx="50" cy="50" r="${r}" stroke-width="${f > 0 ? w : 0}" stroke-dasharray="${L}" stroke-dashoffset="${L}" data-to="${L * (1 - Math.min(1, f))}"/>` };
  const wk = [...Array(7)].map((_, k) => { const o = k - 6, d = new Date(); d.setDate(d.getDate() + o); return `<div class="${o ? '' : 'now'}"><i><b style="height:${Math.min(100, (S.days[today(o)] || 0) / g * 100)}%"></b></i><span class="dim">${'SMTWTFS'[d.getDay()]}</span></div>` }).join('');
  app.innerHTML = `<div class="today in"><button class="tile hero" id="hero"><svg viewBox="0 0 100 100" aria-hidden="true">${ring(45, 3.2, pct(c) / 100, 'r')}</svg><span><span class="num" id="big"></span><br><span class="dim" id="mlab"></span></span></button>
  <button class="tile next press" data-act="open" data-i="${i}" style="--i:1"><span class="dim">${all ? 'Playlist finished. Watch again' : v.pos > 5 ? 'Carry on' : 'Up next'}, lesson ${i + 1}</span><h2>${h(v.t)}</h2><span class="foot"><span style="flex:1"><span class="dim">${v.pos > 5 && v.dur ? mmss(v.dur - v.pos) + ' left' : v.dur ? mmss(v.dur) : 'Ready to play'}</span>${dots(v)}</span><span class="go">${I.play}</span></span></button>
  <div class="tile sq" style="--i:2"><svg viewBox="0 0 100 100" aria-hidden="true">${ring(46, 4, s / g)}</svg><span></span><span style="text-align:center"><span class="num big">${Math.floor(s / 60)}</span><br><span class="dim sm">of ${S.set.goal} min</span></span><span></span></div>
  <div class="tile sq" style="--i:3"><span><span class="num big">${st}</span>&nbsp; <span class="dim sm">day streak</span></span><div class="week">${wk}</div></div></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.arc').forEach(a => a.style.strokeDashoffset = a.dataset.to)));
  let mode = 0; const M = [[pct(c), 'complete', '%'], [c.vids.filter(v => !v.done).length, 'lessons left', ''], [c.vids.filter(v => v.done).length, 'lessons finished', '']];
  const put = from => { const [n, l, u] = M[mode]; $('#mlab').textContent = l; count($('#big'), from, n, u) }; put(0); $('#hero').onclick = () => { const f = M[mode][0]; mode = (mode + 1) % 3; navigator.vibrate?.(8); put(f) };
}
const dots = v => `<span class="prog"><i style="width:${seen(v) * 100}%"></i></span>`;
function vLessons() {
  const c = C(), n = nextI(c), all = pct(c) === 100;
  app.innerHTML = `<div class="head"><h1>Lessons</h1><span class="num">${c.vids.filter(v => v.done).length}/${c.vids.length}</span></div><div class="list in">${c.vids.map((v, i) => `<button class="row ${v.done ? 'done' : i === n && !all ? 'cur' : ''}" data-act="open" data-i="${i}" style="--i:${Math.min(i, 14)}"><span class="n num">${i + 1}</span><span><b>${h(v.t)}</b>${v.done ? '' : dots(v)}</span>${v.done ? I.tick : `<span class="dim sm">${v.dur ? mmss(v.dur) : ''}</span>`}</button>`).join('')}</div>`;
}
function vSheets() {
  const c = C(), L = c.vids.map((v, i) => [v, i]).filter(([v]) => S.sheets[v.id] || S.notes[v.id]?.length);
  app.innerHTML = `<div class="head"><h1>Cheat sheets</h1><span class="num">${L.length}</span></div>` + (L.length ? `<div class="cs in">${L.map(([v, i], k) => `<button class="tile press" data-act="open" data-i="${i}" data-to="sheet" style="--i:${k}"><h2>${i + 1}. ${h(v.t)}</h2><p style="font-size:18px;line-height:1.35">${S.sheets[v.id] ? h(S.sheets[v.id].tldr) : 'Your notes, no cheat sheet yet.'}</p><p class="dim sm" style="margin-top:14px">${[S.sheets[v.id] && `${S.sheets[v.id].mem.length} to memorise, ${S.sheets[v.id].fx.length} formulas`, S.notes[v.id]?.length && `${S.notes[v.id].length} of your notes`].filter(Boolean).join(', ')}</p></button>`).join('')}</div>` : `<div class="tile"><p>Finish a lesson and its cheat sheet lands here.</p></div>`);
}
function vLesson(i) {
  const c = C(), v = c.vids[i]; if (!v) return go('today');
  app.innerHTML = `<div class="lesson"><div id="stage"><div id="vid"></div><div id="ctl"><div id="seek" role="slider" tabindex="0" aria-label="Position" aria-valuemin="0"><canvas></canvas><i></i></div><div class="time"><span id="t0">0:00</span><span id="t1"></span></div><div class="bar"><button data-act="rate" id="rate" aria-label="Speed">1x</button><button data-act="skip" data-s="-10" aria-label="Back 10 seconds">−10</button><button data-act="play" id="play" aria-label="Play">${I.play}</button><button data-act="skip" data-s="10" aria-label="Forward 10 seconds">+10</button><button data-act="snap" id="snap" aria-label="Screenshot to notes">${I.cam}</button><button data-act="full" aria-label="Full screen">${I.full}</button></div><p id="hint" role="status"></p></div></div>
  <div class="tile tt" style="padding:20px"><p class="dim">Lesson ${i + 1} of ${c.vids.length}</p><h1 id="vt">${h(v.t)}</h1><div class="btns"><button class="btn ${v.done ? 'soft' : ''}" data-act="done">${v.done ? 'Mark as not done' : 'Mark as done'}</button>${c.vids[i + 1] ? `<button class="btn soft" data-act="open" data-i="${i + 1}">Next lesson</button>` : ''}</div></div><section class="tile" id="notes" aria-label="Notes"></section><div id="cs"></div></div><i id="guide" aria-hidden="true"></i><input type="file" id="pick" accept="image/*" multiple hidden>`;
  P = new Player(c, v, i); sheetView(v); $('#pick').onchange = e => { const f = [...e.target.files]; e.target.value = ''; addPics(v, f) };
  const sk = $('#seek'), at = e => { const r = sk.getBoundingClientRect(); return Math.max(0, Math.min(1, down() ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width)) * (v.dur || 0) }; let dr = 0;
  sk.onpointerdown = e => { if (!v.dur) return; dr = 1; sk.setPointerCapture(e.pointerId); P.drag = at(e); P.paint() }; sk.onpointermove = e => { if (dr) { P.drag = at(e); P.paint() } }; sk.onpointerup = () => { if (dr) { dr = 0; P.seek(P.drag); P.drag = null } }; sk.onpointercancel = () => { dr = 0; P.drag = null };
  sk.onkeydown = e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) { e.preventDefault(); P.seek(P.t + d) } };
}
const busy = new Set(), errs = {};
function sheetView(v) {
  notesView(v);
  const e = $('#cs'), s = S.sheets[v.id]; if (!e || P?.v !== v) return;
  if (busy.has(v.id)) { e.innerHTML = `<div class="tile gen"><div class="load"></div><h2 style="font-size:22px">Writing your cheat sheet</h2><p class="dim">Gemini is going through the video. Long lectures can take a few minutes. Keep the app open.</p></div>`; return }
  if (!s) { e.innerHTML = `<div class="tile gen"><h2 style="font-size:24px">Cheat sheet</h2><p class="dim">${errs[v.id] ? h(errs[v.id]) : 'The point in one line, what to memorise, the formulas, where it is used in real life, and a quick test.'}</p><div class="btns"><button class="btn red" data-act="gen">Make cheat sheet</button>${C().demo ? '' : '<button class="btn soft" data-act="manual">Do it without a key</button>'}</div></div>`; return }
  const T = (t, b, k = '', n = 0) => b ? `<section class="tile ${k}" style="--i:${n}"><h2>${t}</h2>${b}</section>` : '';
  e.innerHTML = `<div class="cs in" id="csheet">${T('In one line', `<p>${h(s.tldr)}</p>`, 'ink tldr wide', 0)}${T('Like you are 15', s.eli && `<p style="font-size:17px">${h(s.eli)}</p>`, '', 1)}${T('What you learnt', s.learnt.length && `<ul>${s.learnt.map(x => `<li>${h(x)}</li>`).join('')}</ul>`, '', 2)}${T('Memorise', s.mem.length && `<div class="mem">${s.mem.map(m => `<button class="card" data-act="flip" aria-expanded="false"><b style="font-weight:500">${h(m[0])}</b><span class="hint">Say it aloud, then tap</span><span class="a"><span>${h(m[1])}</span></span></button>`).join('')}</div>`, '', 3)}${T('Formulas to understand', s.fx.length ? s.fx.map(f => `<div class="fx"><code>${h(f[0])}</code><p>${h(f[1])}</p><p class="dim sm">${h(f[2])}</p></div>`).join('') : '<p>No formulas in this one.</p>', '', 4)}${T('Where it is used', s.use.length ? s.use.map(u => `<div class="use"><b>${h(u[0])}</b><p>${h(u[1])}</p></div>`).join('') : '<p>Honestly, this video has no practical use on its own. It is groundwork for the next lessons.</p>', 'wide', 5)}<section class="tile quiz wide" id="quiz" style="--i:6"></section>${C().demo ? '' : '<button class="btn soft" data-act="regen" style="--i:7">Write it again</button>'}</div>`;
  quizView(v);
}
/* ---------- notes in time order ---------- */
let urls = [], ready;
const mine = v => S.notes[v.id] ||= [], waiting = v => mine(v).filter(n => n.wait);
function notesView(v) {
  const e = $('#notes'); if (!e || P?.v !== v) return; urls.forEach(URL.revokeObjectURL); urls = [];
  const L = [...mine(v).map((n, i) => ({ ...n, i })), ...(S.sheets[v.id]?.tl || []).map(([t, x]) => ({ t, x, ai: 1 }))].sort((a, b) => a.t - b.t || (a.ai ? -1 : 1)), w = waiting(v).length;
  e.innerHTML = `<div class="nh"><h2>Notes</h2>${w || !canGrab && !phoneApp ? `<button class="btn ${w ? 'red' : 'soft'}" data-act="addpic">${w ? `Add ${w} screenshot${w > 1 ? 's' : ''}` : 'Add pictures'}</button>` : ''}</div>${L.length ? `<ol class="tl">${L.map(n => `<li class="${n.ai ? 'ai' : ''}"><button class="at" data-act="jump" data-t="${+n.t}" aria-label="Play from ${mmss(n.t)}">${mmss(n.t)}</button><div>${n.img ? `<button class="pic" data-act="zoom" data-id="${h(n.id)}"><img data-pic="${h(n.id)}" alt="Screenshot at ${mmss(n.t)}"></button>` : n.wait ? `<button class="slot" data-act="addpic" data-id="${h(n.id)}">${I.cam}<span>Add the screenshot for ${mmss(n.t)}</span></button>` : ''}${n.ai ? `<p>${h(n.x)}</p>` : `<div class="cap"><textarea rows="1" data-note="${h(n.id)}" aria-label="Note at ${mmss(n.t)}" placeholder="Add a caption">${h(n.x)}</textarea><button data-act="delnote" data-id="${h(n.id)}" aria-label="Delete this note"><svg viewBox="0 0 24 24"><path d="M6.7 5.3 12 10.6l5.3-5.3 1.4 1.4L13.4 12l5.3 5.3-1.4 1.4L12 13.4l-5.3 5.3-1.4-1.4L10.6 12 5.3 6.7z"/></svg></button></div>`}</div></li>`).join('')}</ol>` : `<p class="dim">Tap the camera under the video. The screenshot lands here at its time in the video.</p>`}<button class="btn soft" data-act="write">Write a note at this moment</button>`;
  e.querySelectorAll('[data-pic]').forEach(async m => { try { const b = await pics.get(m.dataset.pic); if (!b) throw 0; const u = URL.createObjectURL(b); if (!m.isConnected) return URL.revokeObjectURL(u); urls.push(u); m.src = u } catch { m.closest('.pic').outerHTML = '<p class="dim sm">This picture is not on this device.</p>' } });
}
const newNote = (v, t, o) => { const n = { id: v.id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Math.floor(t), w: Date.now(), x: '', ...o }; mine(v).push(n); return n };
const hint = (m, ms) => { const e = $('#hint'); if (!e) return; clearTimeout(ready); e.textContent = m; document.body.classList.toggle('say', !!m); if (ms) ready = setTimeout(unready, ms) };
const unready = () => { clearTimeout(ready); document.body.classList.remove('ready', 'say'); if ($('#hint')) $('#hint').textContent = '' };
const flash = () => { const b = $('#snap'); b?.animate?.([{ scale: .8 }, { scale: 1.18 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); navigator.vibrate?.(14) };
let grabbing = 0;
async function snap() {
  if (!P || grabbing) return; const p = P, v = p.v; wake();
  if (canGrab || phoneApp) {
    grabbing = 1; try { const live = phoneApp || tab.v?.srcObject?.active, t0 = p.t; if (!live) hint('Choose this tab, then Share. It asks once per lesson.'); if (!phoneApp) await tab.open(); if (P !== p) return tab.close(); hint(''); const t = live ? t0 : p.t, b = await (phoneApp || tab).shot($('#vid')), n = newNote(v, t, { img: 1 }); try { await pics.put(n.id, b) } catch (e) { S.notes[v.id] = mine(v).filter(x => x !== n); throw Error('This browser would not store the picture') } save(); flash(); notesView(v); hint('Saved at ' + mmss(t), 2200) }
    catch (e) { hint(e.name === 'NotAllowedError' ? 'Not shared, so nothing was captured' : e.message, 4000) } finally { grabbing = 0 } return
  }
  const last = waiting(v).at(-1); if (last && Date.now() - last.w < 1500) return;
  newNote(v, p.t, { wait: 1, g: geometry($('#vid')) }); save(); flash(); notesView(v);
  const r = $('#vid').getBoundingClientRect(), g = $('#guide'); g.style.cssText = `left:0;width:${Math.max(0, r.left - 2)}px;top:${r.top + scrollY}px;height:${r.height}px`; document.body.classList.add('ready'); hint('Now press power + volume down', 7000);
}
async function addPics(v, files) {
  files = files.filter(f => f.type.startsWith('image/')); if (!files.length) return; const one = pickFor && mine(v).find(n => n.id === pickFor); pickFor = ''; let ok = 0, bad = 0;
  const heard = at => at && (S.log[v.id] || []).findLast(x => at >= x[0] - 1000 && at <= x[0] + 7000);
  const jobs = one && files.length === 1 ? [{ f: files[0], m: one }] : pair(files, waiting(v), heard);
  for (const { f, m, at } of jobs) try {
    const b = await cutout(f, m?.g); let n = m; if (!n) { const k = heard(at); n = newNote(v, k ? k[1] + Math.max(0, at - k[0]) / 1000 : v.pos || 0, {}) }
    try { await pics.put(n.id, b) } catch (e) { if (!m) S.notes[v.id] = mine(v).filter(x => x !== n); throw e } n.img = 1; delete n.wait; delete n.g; ok++
  } catch { bad++ }
  save(); notesView(v); toast(bad ? `${bad} picture${bad > 1 ? 's' : ''} could not be added` : `${ok} screenshot${ok > 1 ? 's' : ''} placed in your notes`);
}
let pickFor = '';
function quizView(v) {
  const q = S.sheets[v.id].quiz, A = S.quiz[v.id] ||= [], e = $('#quiz'); if (!q.length) return e.remove();
  let k = v.qk ?? A.length; if (k >= q.length) { const ok = q.filter((x, i) => x.a === A[i]).length; e.innerHTML = `<h2>Test yourself</h2><p class="num" style="font-size:64px">${ok}/${q.length}</p><p style="margin:12px 0 16px">${ok === q.length ? 'You understood it.' : 'Read the parts you missed, then try again.'}</p><button class="btn soft" data-act="requiz">Try again</button>`; return }
  const x = q[k], a = A[k], d = a != null;
  e.innerHTML = `<h2>Test yourself, ${k + 1} of ${q.length}</h2><p class="q">${h(x.q)}</p>${x.o.map((o, i) => `<button class="opt ${d && i === x.a ? 'ok' : d && i === a ? 'no' : ''}" data-act="ans" data-k="${k}" data-o="${i}" ${d ? 'disabled' : ''}>${h(o)}</button>`).join('')}${d ? `<div class="why"><p style="margin-bottom:14px">${a === x.a ? 'Right. ' : 'Not that one. '}${h(x.w)}</p><button class="btn" data-act="nextq">${k + 1 < q.length ? 'Next question' : 'See score'}</button></div>` : ''}`;
}
function vEmpty() { app.innerHTML = `<div class="empty in"><div class="tile orb" aria-hidden="true">${I.play}</div><div class="tile box" style="--i:1"><h1>One playlist. Nothing else.</h1><p class="dim" style="--i:2">Paste a YouTube playlist. You get the lessons, a percentage, and a cheat sheet for every video. No feed, no comments, no Shorts.</p><div class="btns" style="--i:3"><button class="btn red" data-act="add">Add a playlist</button><button class="btn soft" data-act="demo">Try the sample</button></div></div></div>`; }

function paint() {
  const r = location.hash.slice(1), c = C(), les = /^lesson-(\d+)$/.exec(r); P?.kill(); P = null; document.body.classList.toggle('plain', !!c && !['', 'today'].includes(r)); if (!les) cine(false); document.body.classList.remove('playing'); wallpaper(c, c ? pct(c) / 100 : 0);
  $('#cname').textContent = c ? c.title : 'Padi'; document.body.classList.toggle('less', !!les || !c);
  if (!c) return vEmpty(); if (les) return vLesson(+les[1] - 1);
  const k = Math.max(0, ['today', 'lessons', 'sheets'].indexOf(r)); $('#pill').style.translate = k * 100 + '%'; document.querySelectorAll('#nav a').forEach((a, i) => { a.classList.toggle('on', i === k); i === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') });
  [vToday, vLessons, vSheets][k]();
}
let to = ''; function render() { const f = () => { paint(); scrollTo(0, 0); if (to === 'sheet') { $('#cs')?.scrollIntoView() } to = '' }; f(); view = location.hash }
const go = r => { if (location.hash === '#' + r) render(); else location.hash = r };
addEventListener('hashchange', render);

/* ---------- full screen ---------- */
const side = matchMedia('(min-aspect-ratio:195/100) and (max-height:560px)'), wide = matchMedia('(orientation:landscape) and (max-height:560px)');
const down = () => side.matches && document.body.classList.contains('cine');
let turned = false, idle;
const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); if (document.body.classList.contains('cine')) idle = setTimeout(() => { if (P?.on) document.body.classList.add('idle') }, 3500) };
async function cine(on, byTurn) {
  const b = document.body.classList; if (b.contains('cine') === on) return; b.toggle('cine', on); turned = on && !!byTurn; wake(); P?.paint();
  $('[data-act=full]')?.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
  if (phoneApp) { phoneApp.tell({ a: 'full', on, turn: !!byTurn }); if (!on) scrollTo(0, 0); return }
  try { if (on) { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (!byTurn) await screen.orientation?.lock?.('landscape') } else { screen.orientation?.unlock?.(); if (document.fullscreenElement) await document.exitFullscreen(); scrollTo(0, 0) } } catch {}
  P?.paint();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) cine(false) });
wide.addEventListener('change', () => { if (!P) return; if (wide.matches) cine(true, true); else if (turned) cine(false) }); side.addEventListener('change', () => P?.paint());
for (const k of ['pointerdown', 'pointermove', 'keydown']) addEventListener(k, () => { if (document.body.classList.contains('cine')) wake() }, { passive: true });

/* ---------- player ---------- */
let api; const yt = () => api ||= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = () => ok(); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no(Error('YouTube could not be reached from here')) }; document.head.append(s); setTimeout(() => { if (!window.YT?.Player) { api = null; no(Error('YouTube took too long to answer')) } }, 15000) });
class Player {
  constructor(c, v, i) {
    Object.assign(this, { c, v, i, t: v.pos || 0, on: false, rate: 1, drag: null, dead: false }); this.last = performance.now();
    this.iv = setInterval(() => this.step(), 250); this.paint(); c.demo ? this.demo() : this.tube();
    this.ro = new ResizeObserver(() => this.paint()); this.ro.observe($('#seek'));
  }
  demo() { $('#vid').innerHTML = '<div class="orbs" role="img" aria-label="Sample lesson"><i></i><i></i></div>' }
  async tube() {
    $('#vid').innerHTML = '<div id="yt"></div>';
    try { await yt() } catch (e) { return this.fail(e.message) } if (this.dead) return;
    this.y = new YT.Player('yt', { host: 'https://www.youtube-nocookie.com', videoId: this.v.id, width: '100%', height: '100%', playerVars: { controls: 0, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0, disablekb: 1, start: Math.floor(this.v.pos || 0), origin: location.origin }, events: {
      onReady: () => { if (this.dead) return; this.ok = true; this.info() },
      onStateChange: e => { if (this.dead) return; this.info(); if (e.data === 0) return this.end(); this.on = e.data === 1; this.btn() },
      onError: e => this.fail([101, 150].includes(e.data) ? 'YouTube will not play this one here. Usually the owner has blocked it in other apps (code ' + (+e.data) + ').' : e.data === 100 ? 'This video was removed or is private.' : e.data === 153 ? 'YouTube needs the app to be opened from its web address.' : 'This video would not play (code ' + (+e.data) + ').') } });
  }
  info() { const d = this.y.getDuration?.(); if (d > 0) { this.v.dur = d } const t = this.y.getVideoData?.()?.title; if (t && this.v.auto) { this.v.t = t; delete this.v.auto; $('#vt').textContent = t; save() } this.paint() }
  fail(m) { if (this.dead) return; this.on = false; this.btn(); const e = $('#vid'); this.y?.destroy?.(); this.y = null; this.ok = false; e.innerHTML = `<div id="msg"><p>${h(m)}</p><a class="btn" style="background:#fff;color:#000" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${encodeURIComponent(this.v.id)}">Open on YouTube</a></div>` }
  toggle() { if (this.c.demo) { if (this.t >= this.v.dur - .5) this.t = 0; this.on = !this.on; this.btn() } else if (this.ok) this.on ? this.y.pauseVideo() : this.y.playVideo() }
  seek(t) { t = Math.max(0, Math.min(this.v.dur || 0, t)); this.t = this.v.pos = t; if (this.ok) this.y.seekTo(t, true); this.paint(); save() }
  speed() { const r = [1, 1.25, 1.5, 1.75, 2]; this.rate = r[(r.indexOf(this.rate) + 1) % r.length]; if (this.ok) this.y.setPlaybackRate(this.rate); $('#rate').textContent = this.rate + 'x' }
  step() {
    const n = performance.now(), dt = (n - this.last) / 1000; this.last = n; if (!this.on) return; const v = this.v;
    this.t = this.c.demo ? Math.min(v.dur, this.t + dt * this.rate) : this.y.getCurrentTime?.() ?? this.t; v.pos = this.t;
    if (dt < 5) S.days[today()] = (S.days[today()] || 0) + dt;
    if (Date.now() - (this.lg || 0) > 5000) { this.lg = Date.now(); const L = S.log[v.id] ||= []; L.push([this.lg, Math.round(this.t)]); if (L.length > 720) L.splice(0, L.length - 720) }
    if (v.dur) { const N = Math.ceil(v.dur / 5), m = (v.map || '').padEnd(N, '0').slice(0, N).split(''), b = Math.min(N - 1, Math.floor(this.t / 5)); if (m[b] !== '1') { m[b] = '1'; v.map = m.join(''); save() } }
    if (n - (this.sv || 0) > 4000) { this.sv = n; save() } this.paint(); if (this.c.demo && this.t >= v.dur) this.end();
  }
  end() { this.on = false; this.v.pos = 0; cine(false); if (this.y) { this.y.stopVideo() } this.t = 0; this.btn(); this.paint(); const near = seen(this.v) >= .8; if (!this.v.done && near) finish(this); else if (!this.v.done) toast('You skipped a lot, so this one is not marked as done'); save() }
  btn() { const b = $('#play'); if (b) { b.innerHTML = this.on ? I.pause : I.play; b.classList.toggle('on', this.on); $('#stage').classList.toggle('run', this.on); document.body.classList.toggle('playing', this.on); phoneApp?.tell({ a: 'awake', on: this.on }); wake(); b.setAttribute('aria-label', this.on ? 'Pause' : 'Play') } }
  paint() { const e = $('#seek'); if (!e || this.dead) return; const t = this.drag ?? this.t; track(e.firstChild, this.v.dur, this.v.map, down()); const p = (this.v.dur ? t / this.v.dur * 100 : 0) + '%'; e.lastChild.style.left = p; e.lastChild.style.setProperty('--p', p); $('#t0').textContent = mmss(t); $('#t1').textContent = this.v.dur ? mmss(this.v.dur) : ''; e.setAttribute('aria-valuemax', Math.round(this.v.dur || 0)); e.setAttribute('aria-valuenow', Math.round(t)); e.setAttribute('aria-valuetext', mmss(t)) }
  kill() { this.dead = true; phoneApp?.tell({ a: 'awake', on: false }); tab.close(); unready(); clearInterval(this.iv); this.ro.disconnect(); try { this.y?.destroy() } catch {} save() }
}
async function finish(p) { p.v.done = 1; save(); wallpaper(p.c, pct(p.c) / 100); await party(); if (P !== p) return; const b = $('[data-act=done]'); b.textContent = 'Mark as not done'; b.classList.add('soft'); toast(pct(p.c) + '% of the playlist done'); if (!S.sheets[p.v.id] && (p.c.demo || S.set.key)) make(p.v, p.i); $('#cs').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }) }

/* ---------- cheat sheets ---------- */
const prompt = v => `Watch this YouTube video: https://www.youtube.com/watch?v=${v.id}
You teach like Richard Feynman, to a curious 15-year-old who will work as a mechanical engineer. Write a cheat sheet in ${S.set.lang}. Use only what the video covers. Be honest and direct, no praise.
Reply with JSON only, in this shape:
{"tldr":"the whole point in one or two sentences","eli15":"a plain explanation with one everyday picture, under 90 words","learnt":["3 to 6 short points"],"notes":[{"at":"mm:ss where this is explained in the video","text":"one or two sentences"}],"memorise":[{"q":"recall question","a":"short answer"}],"formulas":[{"f":"formula in plain Unicode, never LaTeX","means":"what it says in words, with each symbol","when":"when it applies"}],"practical":[{"where":"a real machine, product or job","how":"how this idea is used there"}],"quiz":[{"q":"question that tests understanding in a new situation, not arithmetic","options":["four options"],"a":0,"why":"why it is right"}]}
Rules: practical uses matter more than numericals. If the video has no practical use, give "practical" as []. If it has no formulas, give "formulas" as []. "notes" follow the video from start to end, 5 to 12 of them, with true times. Write 4 quiz questions, each with a different real-life example. "a" is the index of the right option; vary its place.`;
const parse = t => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw Error('The answer was not in the right format'); return clean(JSON.parse(t.slice(a, b + 1))) };
async function ask(v) {
  const vid = { fileData: { fileUri: 'https://www.youtube.com/watch?v=' + v.id } }; if (v.dur > 2400) vid.videoMetadata = { fps: .2 };
  const call = m => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': S.set.key }, body: JSON.stringify({ contents: [{ role: 'user', parts: [vid, { text: prompt(v) }] }], generationConfig: { responseMimeType: 'application/json', mediaResolution: 'MEDIA_RESOLUTION_LOW' } }) });
  let r; try { r = await call(S.set.model); if (r.status === 404) r = await call('gemini-flash-latest') } catch { throw Error('Could not reach Gemini. Check your internet and try again.') }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(r.status === 429 ? 'The free Gemini limit is used up for now. Try again later.' : r.status === 400 && /key/i.test(j.error?.message) || r.status === 401 || r.status === 403 ? 'Gemini did not accept this. Check the key in settings, and that the video is public.' : 'Gemini said: ' + (j.error?.message || 'error ' + r.status));
  return parse((j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join(''));
}
async function make(v) {
  if (busy.has(v.id)) return; const d = C().demo; if (!d && !S.set.key) return settings('Add a Gemini key first. It is free, and it stays on this device.');
  busy.add(v.id); delete errs[v.id]; sheetView(v);
  try { S.sheets[v.id] = d ? (await new Promise(r => setTimeout(r, 1800)), demoSheet(v.id)) : await ask(v); delete S.quiz[v.id]; delete v.qk; save() } catch (e) { errs[v.id] = e instanceof SyntaxError ? 'The answer came back broken. Try again.' : e.message }
  busy.delete(v.id); P?.v === v ? sheetView(v) : toast(S.sheets[v.id] ? 'Cheat sheet ready: ' + v.t : errs[v.id]);
}

/* ---------- playlist import ---------- */
function ids(text) { const l = /[?&]list=([\w-]{10,})/.exec(text)?.[1] || (/^(PL|UU|OL|FL)[\w-]{10,}$/.test(text.trim()) ? text.trim() : ''); const v = [...text.matchAll(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})(?![\w-])/g)].map(m => m[1]); return { l, v: [...new Set(v)] } }
async function fromList(list) {
  await yt(); const box = $('#probe'); box.innerHTML = '<div id="pb"></div>'; let y;
  try { return await new Promise((ok, no) => { const t0 = Date.now(); let iv; const stop = (f, x) => { clearInterval(iv); f(x) };
    y = new YT.Player('pb', { width: 200, height: 200, playerVars: { listType: 'playlist', list, origin: location.origin }, events: { onReady: () => y.cuePlaylist({ listType: 'playlist', list }) } });
    iv = setInterval(() => { const p = y.getPlaylist?.(); if (p?.length) stop(ok, p); else if (Date.now() - t0 > 20000) stop(no, Error('No videos found. The playlist must be public or unlisted.')) }, 400) }) } finally { try { y?.destroy() } catch {} box.innerHTML = '' }
}
async function names(c) { const q = c.vids.filter(v => v.auto); const w = async () => { for (let v; v = q.shift();) try { const j = await (await fetch('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + v.id))).json(); if (j.title && v.auto) { v.t = j.title; delete v.auto } } catch {} }; await Promise.all([w(), w(), w(), w()]); save(); if (C() === c) wallpaper(c, pct(c) / 100); if (C() === c && !P && !document.body.classList.contains('open')) paint() }
async function add(b) {
  const x = $('#url').value, n = $('#cn').value.trim(), { l, v } = ids(x), e = $('#aerr'); if (!l && !v.length) return e.textContent = 'That does not look like a YouTube link.';
  b.disabled = true; b.textContent = 'Reading playlist'; e.textContent = '';
  try { const L = l ? await fromList(l) : v; const c = { id: l || v[0], title: n || 'My playlist', vids: L.filter(i => /^[\w-]{11}$/.test(i)).map((id, i) => ({ id, t: 'Lesson ' + (i + 1), auto: 1, pos: 0, done: 0, map: '' })) }; if (!c.vids.length) throw Error('No videos found in that link.'); S.courses.push(c); S.cur = S.courses.length - 1; save(); close(); names(c); go('today'); toast(c.vids.length + ' lessons added') } catch (er) { e.textContent = er.message; b.disabled = false; b.textContent = 'Add playlist' }
}

/* ---------- bottom sheet ---------- */
let back; const open = html => { if (!document.body.classList.contains('open')) back = document.activeElement; $('#sbody').innerHTML = html; $('#sheet').inert = false; $('#sheet').scrollTop = 0; document.body.classList.add('open'); $('#sbody').querySelector('h2')?.setAttribute('tabindex', '-1'); $('#sbody h2')?.focus({ preventScroll: true }) };
const close = () => { document.body.classList.remove('open'); $('#sheet').inert = true; $('#sheet').style.removeProperty('--drag'); back?.focus?.({ preventScroll: true }) };
{ const g = $('.grab'), s = $('#sheet'); let y = null, d = 0; g.onpointerdown = e => { y = e.clientY; d = 0; g.setPointerCapture(e.pointerId); s.classList.add('drag') }; g.onpointermove = e => { if (y != null) { d = Math.max(0, e.clientY - y); s.style.setProperty('--drag', d + 'px') } }; g.onpointerup = g.onpointercancel = () => { y = null; s.classList.remove('drag'); d > 110 ? close() : s.style.setProperty('--drag', '0px') } }
const addView = () => open(`<h2>Add a playlist</h2><label>YouTube playlist link<textarea id="url" placeholder="https://youtube.com/playlist?list=…"></textarea></label><label>Name for this course<input id="cn" placeholder="GATE mechanics" maxlength="60"></label><p id="aerr" role="alert" style="color:var(--redtext)"></p><button class="btn red" data-act="doadd">Add playlist</button><p class="dim sm">Up to 200 videos per playlist. You can also paste single video links, one per line.</p>`);
const courses = () => open(`<h2>Your courses</h2><div class="list">${S.courses.map((c, i) => `<button class="row ${i === S.cur ? 'cur' : ''}" style="background-color:${i === S.cur ? 'var(--ink)' : 'var(--tile2)'}" data-act="pick" data-i="${i}"><span class="n num">${pct(c)}</span><span><b>${h(c.title)}</b><span class="dim sm">${c.vids.length} lessons</span></span></button>`).join('')}</div>${C() ? `<label>Wallpaper for this course<select id="look"><option value="">Match the subject (${LOOKS[subject({ ...C(), look: '' })]})</option>${Object.entries(LOOKS).map(([k, n]) => `<option value="${k}" ${C().look === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}<div class="btns"><button class="btn red" data-act="add">Add a playlist</button>${C() ? '<button class="btn soft" data-act="drop">Remove this course</button>' : ''}</div>`);
function settings(note = '') {
  const s = S.set; open(`<h2>Settings</h2>${note ? `<p style="color:var(--redtext)">${h(note)}</p>` : ''}<label>Gemini API key<input id="key" type="password" autocomplete="off" value="${h(s.key)}" placeholder="Paste your key"></label><p class="dim sm">Needed for automatic cheat sheets. Get a free key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. It is saved only in this browser and sent only to Google.</p>
  <label>Cheat sheet language<select id="lang">${[['English', 'English'], ['simple Tamil written in Tamil script, keeping technical terms in English', 'தமிழ்'], ['Tanglish: spoken Tamil in English letters, keeping technical terms in English', 'Tanglish']].map(([v, t]) => `<option value="${h(v)}" ${v === s.lang ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Daily goal in minutes<input id="goal" type="number" inputmode="numeric" min="5" max="600" value="${+s.goal}"></label><label>Visual effects<select id="fx">${[['auto', 'Automatic'], ['full', 'Full glass'], ['light', 'Light, for slower phones']].map(([k, n]) => `<option value="${k}" ${s.fx === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Gemini model<input id="model" value="${h(s.model)}"></label><button class="btn" data-act="saveset">Save</button>
  <label>Backup<textarea id="bk" placeholder="Paste a backup here to restore it"></textarea></label><div class="btns"><button class="btn soft" data-act="copybk">Copy backup</button><button class="btn soft" data-act="restore">Restore</button></div>`);
}
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m) } catch { toast('Copying is blocked in this browser') } };

window.padiBack = () => { const b = document.body.classList; if (b.contains('open')) { close(); return true } if (b.contains('cine')) { cine(false); return true } return false };

/* ---------- taps ---------- */
let sure = 0; const A = {
  open: b => { to = b.dataset.to || ''; close(); go('lesson-' + (+b.dataset.i + 1)) }, play: () => P?.toggle(), skip: b => P?.seek(P.t + +b.dataset.s), rate: () => P?.speed(),
  full: () => cine(!document.body.classList.contains('cine')),
  done: b => { const v = P.v; if (v.done) { v.done = 0; save(); wallpaper(P.c, pct(P.c) / 100); b.textContent = 'Mark as done'; b.classList.remove('soft') } else { if (P.on) P.toggle(); finish(P) } },
  snap, jump: b => { P.seek(Math.max(0, +b.dataset.t - 2)); if (!P.on) P.toggle(); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }) },
  addpic: b => { pickFor = b.dataset.id || ''; $('#pick').click() }, write: () => { const v = P.v, n = newNote(v, P.t, {}); save(); notesView(v); $(`[data-note="${n.id}"]`)?.focus() },
  delnote: b => { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Delete?'; setTimeout(() => { if (b.isConnected && P) { b.classList.remove('sure'); notesView(P.v) } }, 3000); return } const v = P.v, id = b.dataset.id; S.notes[v.id] = mine(v).filter(n => n.id !== id); pics.del([id]).catch(() => {}); save(); notesView(v) },
  zoom: b => { const n = mine(P.v).find(n => n.id === b.dataset.id); open(`<h2>${mmss(n.t)}</h2><img alt="Screenshot at ${mmss(n.t)}" src="${b.firstElementChild.src}" style="width:100%;border-radius:18px;touch-action:pinch-zoom">${n.x ? `<p>${h(n.x)}</p>` : ''}<button class="btn" data-act="close">Close</button>`) },
  gen: () => make(P.v), regen: () => { delete S.sheets[P.v.id]; make(P.v); sheetView(P.v) }, flip: b => { b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); navigator.vibrate?.(6) },
  ans: b => { const v = P.v, k = +b.dataset.k, o = +b.dataset.o; S.quiz[v.id][k] = o; v.qk = k; navigator.vibrate?.(o === S.sheets[v.id].quiz[k].a ? 12 : [30, 40, 30]); save(); quizView(v) }, nextq: () => { P.v.qk++; save(); quizView(P.v) }, requiz: () => { S.quiz[P.v.id] = []; P.v.qk = 0; save(); quizView(P.v) },
  add: addView, doadd: add, demo: () => { addDemo(); go('today') }, courses: () => C() ? courses() : addView(), pick: b => { S.cur = +b.dataset.i; save(); close(); go('today') },
  drop: b => { if (Date.now() - sure > 4000) { sure = Date.now(); b.textContent = 'Tap again to remove'; return } sure = 0; const [gone] = S.courses.splice(S.cur, 1), kept = new Set(S.courses.flatMap(c => c.vids.map(v => v.id))); for (const v of gone.vids) if (!kept.has(v.id)) { pics.del((S.notes[v.id] || []).map(n => n.id)).catch(() => {}); delete S.notes[v.id]; delete S.log[v.id] } S.cur = 0; save(); close(); go('today') },
  settings: () => settings(), saveset: () => { S.set = { key: $('#key').value.trim(), model: $('#model').value.trim() || 'gemini-3.8-flash', lang: $('#lang').value, fx: $('#fx').value, goal: Math.max(5, Math.min(600, +$('#goal').value || 60)) }; S.slow = 0; save(); effects(); close(); if (!P) paint(); toast('Saved') },
  copybk: () => copy(JSON.stringify({ ...S, log: {}, set: { ...S.set, key: '' } }), 'Backup copied, without your key or screenshots'),
  restore: () => { try { const r = JSON.parse($('#bk').value); if (r.v !== 1 || !Array.isArray(r.courses) || !r.courses.every(c => Array.isArray(c.vids))) throw 0; const k = S.set.key; S = { ...fresh(), ...r, set: { ...fresh().set, ...r.set, key: k } }; S.cur = S.courses[S.cur] ? S.cur : 0; save(); close(); go('today'); toast('Backup restored') } catch { toast('That is not a Padi backup') } },
  manual: () => open(`<h2>Without a key</h2><p>Copy the prompt, paste it into the Gemini app, then paste its whole answer here.</p><button class="btn" data-act="cpp">Copy prompt</button><label>Gemini's answer<textarea id="ansr"></textarea></label><button class="btn red" data-act="usea">Use this answer</button>`), cpp: () => copy(prompt(P.v), 'Prompt copied'), usea: () => { try { S.sheets[P.v.id] = parse($('#ansr').value); delete S.quiz[P.v.id]; delete P.v.qk; save(); close(); sheetView(P.v) } catch { toast('That answer is not complete. Copy all of it.') } }, close
};
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { const t = e.target.closest?.('.tile'); if (t) { const r = t.getBoundingClientRect(); t.style.setProperty('--x', e.clientX - r.left + 'px'); t.style.setProperty('--y', e.clientY - r.top + 'px') } }, { passive: true });
addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) A[b.dataset.act]?.(b) });
addEventListener('input', e => { const id = e.target.dataset?.note; if (id && P) { const n = mine(P.v).find(n => n.id === id); if (n) { n.x = e.target.value; save() } } });
addEventListener('change', e => { if (e.target.id === 'look') { C().look = e.target.value; save(); wallpaper(C(), pct(C()) / 100) } });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.body.classList.contains('cine')) cine(false); else close() } if (P && e.key === 's' && !e.ctrlKey && !e.metaKey && !e.target.closest('input,textarea,select')) snap(); if (P && e.key === 'f' && !e.ctrlKey && !e.metaKey && !e.target.closest('input,textarea,select')) A.full(); if (P && e.key === ' ' && !e.target.closest('button,input,textarea,select,a')) { e.preventDefault(); P.toggle() } });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
// Inside claude.ai the YouTube player is blocked, so that copy opens on the sample.
if (!S.courses.length && /claude/.test(location.hostname + document.referrer)) addDemo();
const effects = () => document.body.classList.toggle('light', S.set.fx === 'light' || S.set.fx === 'auto' && !!S.slow);
effects(); watchFrames(() => { if (S.set.fx !== 'auto') return; S.slow = 1; save(); effects() });
render(); if ('serviceWorker' in navigator && /^http/.test(location.protocol) && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
