/* Dipity Slimes site interactions (non-3D). Runs before the 3D modules. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const B = window.DipityBook;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200); };

/* ---------- Slime Lab state (read by hero3d.js) ---------- */
const COL = { Bubblegum: '#ff6fbf', Aqua: '#3fd3dc', Grape: '#a45ad8', Peach: '#ffa07a', Lime: '#9be15d', Midnight: '#3b3f9e' };
const LAB = window.LAB = { base: 'Icing', col: 'Bubblegum', add: new Set(['Sprinkles', 'Charm']), COL };
const BASES = ['Cloud', 'Icing', 'Clear', 'Clay', 'Jelly'], ADDS = ['Glitter', 'Sprinkles', 'Charm'];
$('#bases').innerHTML = BASES.map(n => `<button class="chip" data-k="base" data-v="${n}">${n}</button>`).join('');
$('#cols').innerHTML = Object.keys(COL).map(n => `<button class="sw" style="--c:${COL[n]}" data-k="col" data-v="${n}" aria-label="${n}" title="${n}"></button>`).join('');
$('#adds').innerHTML = ADDS.map(n => `<button class="chip" data-k="add" data-v="${n}">${n}</button>`).join('');
function syncLab() {
  $$('.panel [data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === 'add' ? LAB.add.has(b.dataset.v) : LAB[b.dataset.k] === b.dataset.v));
  const a = [...LAB.add]; $('#rname').textContent = `${LAB.col} ${LAB.base.toLowerCase()} slime${a.length ? ' with ' + a.join(' and ').toLowerCase() : ''}`;
}
$('.panel').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, v = b.dataset.v; if (k === 'add') LAB.add.has(v) ? LAB.add.delete(v) : LAB.add.add(v); else LAB[k] = v; syncLab(); window.dispatchEvent(new Event('lab')); play('click'); });
syncLab();
$('#bookThis').onclick = () => B.open({ exp: 'design', opt: 1, base: LAB.base === 'Jelly' ? 'Jelly-Cloud Mix' : LAB.base, notes: `Slime idea from the Slime Lab: ${$('#rname').textContent}.` });

/* ---------- drips + intro ---------- */
function drip(seed) { let r = seed || 1; const rn = () => (r = (r * 9301 + 49297) % 233280) / 233280; let d = 'M0 0H1440V26'; let x = 1440; while (x > 40) { const hw = 14 + rn() * 22, gap = 40 + rn() * 120, L = 46 + rn() * 64; const cx = x - gap - hw; if (cx - hw < 10) break; d += `L${cx + hw} 26C${cx + hw * .6} 26 ${cx + hw * .55} ${L - hw} ${cx + hw * .55} ${L - hw * .6}A${hw * .55} ${hw * .55} 0 0 1 ${cx - hw * .55} ${L - hw * .6}C${cx - hw * .55} ${L - hw} ${cx - hw * .6} 26 ${cx - hw} 26`; x = cx - hw; } return d + 'L0 26Z'; }
$$('.dp').forEach(p => p.setAttribute('d', drip(+(p.dataset.s || 7))));
const intro = $('#intro'); setTimeout(() => intro.classList.add('go'), 1000); setTimeout(() => intro.remove(), 2200);

/* ---------- experiences: tilt cards ---------- */
const TAGS = { Kids: '#dff9fa', Adults: '#2a1633', 'Parent + child': '#ffe1f1' };
$('#exps').innerHTML = B.EXP.map(e => `<article class="ex"><div class="ph"><img src="${e.img}" alt="${e.name} at Dipity Slimes" loading="lazy"><span class="tag" style="background:${TAGS[e.who]};color:${e.who === 'Adults' ? '#fff' : '#2a1633'}">${e.who}</span></div><div class="bd"><h3>${e.name}</h3><p>${e.short}</p><div class="ft"><b>from ${B.R(Math.min(...e.opts.map(o => o[1])))}<small>${e.res ? '15 or 30 minutes' : e.mins + ' minute slots'}</small></b><button class="btn" data-dipity-book="${e.id}">Book</button></div></div><i class="gl"></i></article>`).join('');
$('#fexp').innerHTML = B.EXP.map(e => `<li><button data-dipity-book="${e.id}">${e.name}</button></li>`).join('');
if (fine && !still) $$('.ex').forEach(c => {
  c.addEventListener('pointermove', e => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; c.style.transition = 'transform .1s'; c.style.transform = `rotateX(${(0.5 - y) * 12}deg) rotateY(${(x - 0.5) * 14}deg) translateZ(10px)`; c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%'); c.querySelector('.ph img').style.transform = `scale(1.12) translate(${(0.5 - x) * 12}px,${(0.5 - y) * 12}px)`; });
  c.addEventListener('pointerleave', () => { c.style.transition = ''; c.style.transform = ''; c.querySelector('.ph img').style.transform = ''; });
});

/* ---------- studio explorer UI ---------- */
const SHORT = ['Slime Bar', 'From scratch', 'Designing', 'Taba squishy', 'Sensory', 'Slime + Comfort'];
let cur = -1;
$('#hss').innerHTML = B.EXP.map((e, i) => `<button class="hs" data-i="${i}" aria-label="Visit station ${i + 1}: ${e.name}">${i + 1}</button>`).join('');
$('#stabs').innerHTML = `<button data-s="-1" role="tab">Whole studio</button>` + SHORT.map((s, i) => `<button data-s="${i}" role="tab">${i + 1}. ${s}</button>`).join('');
function select(i) {
  cur = i; const sp = $('#sp');
  $$('#stabs button').forEach(b => { const on = +b.dataset.s === i; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) { const st = $('#stabs'); st.scrollTo({ left: b.offsetLeft - st.clientWidth / 2 + b.offsetWidth / 2, behavior: still ? 'auto' : 'smooth' }); } });
  $$('.hs').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  sp.classList.add('hide');
  setTimeout(() => {
    if (i < 0) sp.innerHTML = `<img src="photos/bar1.jpg" alt="The Dipity Slimes studio"><h3>Welcome in</h3><p>Brick walls, a drip counter, paper flowers and six stations. Tap a number to visit one.</p><div class="row"><button class="btn pk" data-go="0">Start the tour</button></div>`;
    else { const e = B.EXP[i]; sp.innerHTML = `<img src="${e.img}" alt="${e.name}"><h3>${e.name}</h3><p>${e.short}</p><div class="meta"><span>${e.who}</span><span>${e.res ? '15 or 30 min' : e.mins + ' min'}</span><span>from ${B.R(Math.min(...e.opts.map(o => o[1])))}</span></div><div class="row"><button class="nb" data-go="${i - 1}" aria-label="Previous station">‹</button><button class="btn pk" data-dipity-book="${e.id}">Book this</button><button class="nb" data-go="${(i + 1) % 6}" aria-label="Next station">›</button></div>`; }
    sp.classList.remove('hide');
  }, still ? 0 : 220);
  if (window.STUDIO) window.STUDIO.focus(i);
}
$('#explorer').addEventListener('click', e => { const g = e.target.closest('[data-go],[data-s],.hs'); if (!g) return; const v = g.dataset.go ?? g.dataset.s ?? g.dataset.i; select(+v); play('click'); });
window.addEventListener('station', e => { select(e.detail); play('click'); });
select(-1);

/* ---------- gallery + lightbox ---------- */
const GAL = [['bar1.jpg', 'The Dipity drip counter and studio'], ['design1.jpg', 'The slime making station'], ['bar2.jpg', 'The slime bar'], ['make1.jpg', 'Slime making from scratch'], ['design2.jpg', 'Designing a slime'], ['sensory2.jpg', 'The Comfort Corner']];
$('#gal').innerHTML = GAL.map((g, i) => `<button data-i="${i}" aria-label="Open photo: ${g[1]}"><img src="photos/${g[0]}" alt="${g[1]}" loading="lazy"></button>`).join('');
$('#gp').onclick = () => $('#gal').scrollBy({ left: -360, behavior: 'smooth' }); $('#gn').onclick = () => $('#gal').scrollBy({ left: 360, behavior: 'smooth' });
const lb = $('#lb'), lbi = $('#lbi'); let li = 0, z = 1, px = 0, py = 0;
const setZ = () => { lbi.style.transform = `translate(${px}px,${py}px) scale(${z})`; $('#lbz').textContent = Math.round(z * 100) + '%'; };
const show = i => { li = (i + GAL.length) % GAL.length; lbi.src = 'photos/' + GAL[li][0]; lbi.alt = GAL[li][1]; z = 1; px = py = 0; setZ(); };
$('#gal').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.i); lb.classList.add('on'); } });
lb.addEventListener('click', e => { const a = e.target.closest('[data-lb]'); if (e.target === lb || (a && a.dataset.lb === 'x')) return lb.classList.remove('on'); if (!a) return; const k = a.dataset.lb; if (k === 'p') show(li - 1); if (k === 'n') show(li + 1); if (k === '+') z = Math.min(4, z + .5); if (k === '-') z = Math.max(1, z - .5); if (k === '0') { z = 1; px = py = 0; } setZ(); });
lb.addEventListener('wheel', e => { e.preventDefault(); z = Math.min(4, Math.max(1, z - e.deltaY * .002)); setZ(); }, { passive: false });
lbi.addEventListener('dblclick', () => { z = z > 1 ? 1 : 2.5; px = py = 0; setZ(); });
let drag = null, sx = 0;
lbi.addEventListener('pointerdown', e => { drag = { x: e.clientX - px, y: e.clientY - py }; sx = e.clientX; try { lbi.setPointerCapture(e.pointerId); } catch (err) { } });
lbi.addEventListener('pointermove', e => { if (drag && z > 1) { px = e.clientX - drag.x; py = e.clientY - drag.y; setZ(); } });
lbi.addEventListener('pointerup', e => { if (z === 1 && Math.abs(e.clientX - sx) > 60) show(li + (e.clientX < sx ? 1 : -1)); drag = null; });

/* ---------- 3D shop carousel ---------- */
const SHOP = [['Magic Macarons', 'magic-macarons', 'macarons.png', 145], ['Strawberry Icecream', 'strawberry-icecream', 'strawberry.png', 145], ['Blueberry Delight', 'blueberry-delight', 'blueberry.png', 140], ['Sour Mango', 'sour-mango', 'sourmango.png', 150], ['Outer Space', 'outer-space', 'outer.png', 110], ['Mango Sorbet', 'mango-sorbet', 'mangosorbet.jpg', 95]];
const ring = $('#ring'), shopw = $('#shopw'), n = SHOP.length, step = 360 / n;
ring.innerHTML = SHOP.map(p => `<a class="pr" href="https://dipityslimes.com/products/${p[1]}" target="_blank" rel="noopener" draggable="false"><img src="photos/${p[2]}" alt="${p[0]} slime" loading="lazy" draggable="false"><b>${p[0]}</b><span>From ${B.R(p[3])} · 150ml or 250ml</span></a>`).join('');
const cards = $$('.pr');
let ang = 0, tgt = 0, vel = 0, dragging = false, dx0 = 0, lastX = 0, movedC = false, lastUse = 0, shopVis = false;
const R = () => (cards[0].offsetWidth / 2) / Math.tan(Math.PI / n) + 50;
function drawRing() {
  const r = R(); ring.style.transform = `translateZ(${-r}px) rotateY(${ang}deg)`;
  cards.forEach((c, i) => { let a = ((i * step + ang) % 360 + 540) % 360 - 180; const f = Math.cos(a * Math.PI / 180); c.style.transform = `rotateY(${i * step}deg) translateZ(${r}px) translateY(${Math.sin(performance.now() / 900 + i) * 6}px)`; c.style.filter = `brightness(${0.75 + 0.25 * Math.max(0, f)}) saturate(${0.7 + 0.3 * Math.max(0, f)})`; c.style.zIndex = Math.round(f * 10) + 10; c.tabIndex = f > 0.9 ? 0 : -1; });
}
shopw.addEventListener('pointerdown', e => { dragging = true; movedC = false; dx0 = lastX = e.clientX; lastUse = Date.now(); });
addEventListener('pointermove', e => { if (!dragging) return; const d = e.clientX - lastX; lastX = e.clientX; if (Math.abs(e.clientX - dx0) > 6) movedC = true; ang += d * 0.35; vel = d * 0.35; });
addEventListener('pointerup', () => { if (!dragging) return; dragging = false; tgt = Math.round((ang + vel * 8) / step) * step; lastUse = Date.now(); });
shopw.addEventListener('click', e => { if (movedC) { e.preventDefault(); movedC = false; } }, true);
$('#sp1').onclick = () => { tgt = Math.round(ang / step) * step + step; lastUse = Date.now(); play('click'); };
$('#sn1').onclick = () => { tgt = Math.round(ang / step) * step - step; lastUse = Date.now(); play('click'); };
shopw.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') $('#sp1').click(); if (e.key === 'ArrowRight') $('#sn1').click(); });
new IntersectionObserver(es => { shopVis = es[0].isIntersecting; }).observe(shopw);
let autoT = Date.now();
(function spin() { requestAnimationFrame(spin); if (!shopVis) return; if (!dragging) { if (!still && Date.now() - lastUse > 5000 && Date.now() - autoT > 3200) { tgt -= step; autoT = Date.now(); } ang += (tgt - ang) * 0.08; } drawRing(); })();

/* ---------- scroll effects ---------- */
const prog = $('#prog'), tube = $('#tube'), how = $('#how'), calmImg = $('#calmImg');
function onScroll() {
  const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  const b = how.getBoundingClientRect(); tube.style.setProperty('--p', Math.max(0, Math.min(1, (innerHeight * 0.8 - b.top) / (b.height * 0.8))));
  if (!still) { const c = calmImg.getBoundingClientRect(); calmImg.style.transform = `translateY(${(c.top - innerHeight / 2) * -0.08 - 30}px)`; }
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
if ('IntersectionObserver' in window && !still) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.animationPlayState = 'running'; io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.band h2, .ex, .st, .cc, .gift, .explorer, .calm .ph').forEach((el, i) => { el.classList.add('rv'); el.style.animationDelay = (i % 3) * .08 + 's'; el.addEventListener('animationend', () => el.classList.remove('rv'), { once: true }); io.observe(el); });
}

/* ---------- magnetic buttons ---------- */
if (fine && !still) document.addEventListener('pointermove', e => { $$('.mag').forEach(b => { const r = b.getBoundingClientRect(); const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); const d = Math.hypot(x, y); b.style.transform = d < 90 ? `translate(${x * 0.22}px,${y * 0.3}px)` : ''; }); });

/* ---------- contact ---------- */
const dial = $('#dial'), dt = $('#dialT'), callS = $('#callS');
dt.onclick = e => { e.stopPropagation(); const o = dial.classList.toggle('open'); dt.setAttribute('aria-expanded', o); };
document.addEventListener('click', e => { if (!dial.contains(e.target)) { dial.classList.remove('open'); dt.setAttribute('aria-expanded', false); } if (e.target.closest('[data-call]')) { callS.classList.add('on'); dial.classList.remove('open'); } if (e.target === callS || e.target.closest('[data-close]')) callS.classList.remove('on'); });
$('#copyN').onclick = async () => { try { await navigator.clipboard.writeText('0736995095'); toast('Number copied'); } catch (e) { toast('Number: 073 699 5095'); } };
document.addEventListener('keydown', e => { if (e.key === 'Escape') { lb.classList.remove('on'); callS.classList.remove('on'); dial.classList.remove('open'); } if (!lb.classList.contains('on')) return; if (e.key === 'ArrowRight') show(li + 1); if (e.key === 'ArrowLeft') show(li - 1); if (e.key === '+' || e.key === '=') { z = Math.min(4, z + .5); setZ(); } if (e.key === '-') { z = Math.max(1, z - .5); setZ(); } if (e.key === '0') { z = 1; px = py = 0; setZ(); } });

/* ---------- ASMR sounds (off until switched on) ---------- */
let ac = null, sndOn = false; const snd = $('#snd');
snd.onclick = () => { sndOn = !sndOn; snd.setAttribute('aria-pressed', sndOn); snd.setAttribute('aria-label', sndOn ? 'Turn squish sounds off' : 'Turn squish sounds on'); $('#sndw').setAttribute('opacity', sndOn ? 1 : .25); if (sndOn) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { } play('poke'); toast('Squish sounds on. Poke the slime!'); } };
function play(type) {
  if (!sndOn || !ac) return; const t = ac.currentTime;
  if (type === 'click') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(760, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.07); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.09); return; }
  const snap = type === 'snap', len = snap ? 0.2 : 0.32; const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2) * (0.6 + 0.4 * Math.sin(i / 40));
  const src = ac.createBufferSource(); src.buffer = buf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3.5;
  bp.frequency.setValueAtTime(snap ? 2400 : 420, t); bp.frequency.exponentialRampToValueAtTime(snap ? 500 : 1500, t + len);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(bp).connect(g).connect(ac.destination); src.start(t);
  const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(snap ? 900 : 300, t); o.frequency.exponentialRampToValueAtTime(snap ? 180 : 110, t + 0.14); og.gain.setValueAtTime(0.22, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(og).connect(ac.destination); o.start(t); o.stop(t + 0.16);
}
window.addEventListener('squish', e => play(e.detail));

/* ---------- sprinkle burst when a booking is made ---------- */
const cv = $('#confetti'), cx = cv.getContext('2d');
window.addEventListener('dipity:booked', () => {
  if (still) return; cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  const C = ['#ff6fbf', '#3fd3dc', '#ffe066', '#b98cff', '#ffffff', '#7ee08a']; const ps = Array.from({ length: 170 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.45, vx: (Math.random() - .5) * 22, vy: -Math.random() * 20 - 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: C[Math.floor(Math.random() * C.length)], w: 4 + Math.random() * 3, h: 12 + Math.random() * 8 }));
  const t0 = performance.now(); play('snap');
  (function f(now) { const age = now - t0; cx.clearRect(0, 0, innerWidth, innerHeight); ps.forEach(p => { p.vy += 0.55; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.globalAlpha = Math.max(0, 1 - age / 3200); cx.beginPath(); cx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, p.w / 2); cx.fill(); cx.restore(); }); if (age < 3300) requestAnimationFrame(f); else cx.clearRect(0, 0, innerWidth, innerHeight); })(t0);
});

/* ---------- smooth scroll ---------- */
let lenis = null;
if (window.Lenis && !still) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  new MutationObserver(() => { const lock = document.querySelector('.dpb') || lb.classList.contains('on') || callS.classList.contains('on'); lock ? lenis.stop() : lenis.start(); }).observe(document.body, { childList: true, subtree: false, attributes: true, attributeFilter: ['class'] });
  [lb, callS].forEach(el => new MutationObserver(() => { const lock = document.querySelector('.dpb') || lb.classList.contains('on') || callS.classList.contains('on'); lock ? lenis.stop() : lenis.start(); }).observe(el, { attributes: true, attributeFilter: ['class'] }));
}
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href'); const t = id === '#top' ? document.body : document.querySelector(id); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: -80 }) : t.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

/* ---------- 3D fallbacks ---------- */
setTimeout(() => { if (!window.__hero3d && !$('#stage .fb')) { const st = $('#stage'); st.classList.add('no3d'); st.insertAdjacentHTML('afterbegin', '<img class="fb" src="photos/macarons.png" alt="" draggable="false">'); } if (!window.__studio3d) $('#explorer').classList.add('no3d'); }, 8000);
}
