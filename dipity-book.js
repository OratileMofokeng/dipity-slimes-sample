/* Dipity Slimes booking engine (ISO Ltd demo build)
   One script: the booking pop-up, availability, follow-up rules and demo storage.
   Drop into any page (new site or the current Shopify theme):
   <script src="dipity-book.js" data-floating="Book a session"></script>
   Any element with data-dipity-book="bar|scratch|design|taba|sensory|combo" opens the pop-up on that experience. */
(function () {
  const ROOT = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : '';
  const SCRIPT = document.currentScript;

  /* ---------- experiences (prices and options as listed on dipityslimes.com, Dec 2026) ---------- */
  const EXP = [
    { id: 'bar', name: 'Slime Bar', short: 'Pick a ready-made slime, then load it up with colour and toppings.', img: 'photos/bar2.jpg', mins: 30, hours: [9, 15], cap: 6, who: 'Kids', label: 'Size', opts: [['50ml', 70], ['150ml', 200], ['250ml', 250]] },
    { id: 'scratch', name: 'Slime Making (From Scratch)', short: 'Mix clay slime from scratch with us, then add colour, scent and decorations.', img: 'photos/make1.jpg', mins: 30, hours: [9, 15], cap: 6, who: 'Kids', label: 'Size', opts: [['150ml', 160], ['250ml', 230], ['Deluxe 150ml', 200], ['Deluxe 250ml', 250]] },
    { id: 'design', name: 'Slime Designing Workshop', short: 'Choose a base, colour it and decorate it with glitter, beads, sprinkles and charms.', img: 'photos/design1.jpg', mins: 30, hours: [9, 15], cap: 8, who: 'Kids', label: 'Size', base: true, opts: [['70ml', 90], ['150ml', 200], ['250ml', 270]] },
    { id: 'taba', name: 'Taba Squishy Making', short: 'Make your own taba squishy in small, medium or large.', img: 'photos/taba.png', mins: 60, hours: [9, 15], cap: 6, who: 'Kids', label: 'Size', opts: [['Small', 200], ['Medium', 350], ['Large', 450]] },
    { id: 'sensory', name: 'Sensory Therapy Session', short: 'A personalised ASMR session in a calm, quiet space. You choose your triggers.', img: 'photos/sensory1.jpg', mins: 60, hours: [9, 16], cap: 1, res: 'comfort', one: true, who: 'Adults', label: 'Session', opts: [['15 minutes', 250], ['30 minutes', 500]] },
    { id: 'combo', name: 'Slime Making + Comfort Corner', short: 'Your child makes slime while you unwind with a sensory session.', img: 'photos/sensory2.jpg', mins: 60, hours: [9, 16], cap: 1, res: 'comfort', one: true, who: 'Parent + child', label: 'Package', opts: [['150ml slime + 15 min', 400], ['150ml slime + 30 min', 650], ['250ml slime + 15 min', 450], ['250ml slime + 30 min', 700]] }
  ];
  const BASES = ['Cloud', 'Icing', 'Clay', 'Clear', 'Cloud-Clay Mix', 'Cloud-Clear Mix', 'Icing-Clay Mix', 'Jelly-Icing Mix', 'Jelly-Cloud Mix', 'Jelly-Clay Mix', 'Clear-Clay Mix'];
  const X = id => EXP.find(e => e.id === id) || EXP[0];

  /* ---------- follow-up rules ---------- */
  const AUTO = [
    { k: 'conf', name: 'Booking confirmation', when: 'Straight after booking', on: true, t: 'Hi {first}! Your {exp} booking is confirmed for {day} at {time}. Ref {ref}. We can\'t wait to see {kids}. Need to change anything? Just reply here.' },
    { k: 'rem24', name: 'Day-before reminder', when: '24 hours before', on: true, t: 'Hi {first}, a quick reminder that {kids} {is} booked for {exp} tomorrow at {time}. Wear clothes that can get a little messy. Need a new time? Tap here: {link}' },
    { k: 'rem2', name: 'See you soon', when: '2 hours before', on: true, t: 'See you at {time} today, {first}! Your table is set up and ready.' },
    { k: 'thanks', name: 'Thank you + review', when: '3 hours after the visit', on: true, t: 'Thank you for coming to Dipity today! Keep the slime in its tub with the lid closed so it stays soft. If {kids} had fun, a quick Google review would mean the world to us: {review}' },
    { k: 'activator', name: 'Activator top-up', when: '3 days after', on: true, t: 'Hi {first}! How is the slime holding up? If it is getting sticky, our Activator (R30) brings it back to life. Reply YES and we will set one aside.' },
    { k: 'rebook', name: 'Come back soon', when: '3 weeks after', on: true, t: 'Hi {first}, it has been a few weeks since {kids} made slime with us. New dates are open, book your next visit here: {link}' },
    { k: 'noshow', name: 'We missed you', when: '45 min after a no-show', on: true, t: 'Hi {first}, we missed you at {time} today. No stress at all, pick a new time here: {link}' }
  ];
  const DUE = { conf: b => new Date(b.created), rem24: b => add(slotDate(b), -24 * 60), rem2: b => add(slotDate(b), -120), thanks: b => add(slotDate(b), X(b.exp).mins + 180), activator: b => add(slotDate(b), 3 * 1440), rebook: b => add(slotDate(b), 21 * 1440), noshow: b => add(slotDate(b), 45) };

  /* ---------- dates ---------- */
  const p2 = n => String(n).padStart(2, '0');
  const dkey = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const hm = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
  const add = (d, mins) => new Date(d.getTime() + mins * 60000);
  const slotDate = b => { const d = pd(b.date); const [h, m] = b.time.split(':').map(Number); d.setHours(h, m, 0, 0); return d; };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const longDay = s => { const d = pd(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
  const R = n => 'R' + Number(n).toLocaleString('en-ZA').replace(/,/g, ' ');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

  /* ---------- store (demo: this browser only; live version = shared database) ---------- */
  const KEY = 'dipity-demo-v2';
  let mem = null;
  function defaults() {
    return { open: [0, 3, 4, 5, 6], closed: [], caps: {}, review: 'g.page/r/dipity-slimes', link: 'dipityslimes.com/book', mode: 'auto', auto: Object.fromEntries(AUTO.map(a => [a.k, { on: a.on, t: a.t }])), shopify: true };
  }
  function seed() {
    const P = [['Naledi Khumalo', ['Lerato', 'Kea']], ['Megan van Wyk', ['Mia']], ['Thandi Mokoena', ['Amara']], ['Priya Naidoo', ['Anika', 'Isla']], ['Lindiwe Dlamini', ['Neo']], ['Sarah Botha', ['Zoe']], ['Zanele Mthembu', ['Thato', 'Ruby', 'Ava']], ['Ayesha Patel', ['Lily']], ['Karabo Molefe', ['Kgomotso']], ['Jessica Pretorius', ['Ella']], ['Nomsa Ndlovu', ['Ayanda']], ['Bianca Jacobs', ['Chloe', 'Leah']], ['Refilwe Sithole', ['Olwethu']], ['Tracy Adams', ['Noah']]];
    const s = { v: 1, settings: defaults(), bookings: [] };
    let r = 7; const rnd = n => { r = (r * 9301 + 49297) % 233280; return Math.floor(r / 233280 * n); };
    const t0 = today(); let i = 0; let busy = 0;
    while (!s.settings.open.includes(new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + busy).getDay())) busy++;
    for (let off = -12; off <= 12; off++) {
      const d = new Date(t0); d.setDate(d.getDate() + off);
      if (!s.settings.open.includes(d.getDay())) continue;
      const n = off === busy ? 6 : 1 + rnd(3);
      for (let j = 0; j < n; j++) {
        const [parent, kids] = P[i++ % P.length]; const e = off === busy ? EXP[[2, 0, 4, 1, 3, 5][j]] : EXP[[0, 1, 2, 2, 0, 3, 4, 5, 1][rnd(9)]];
        const sl = slots(e); const time = off === busy ? ['09:00', '09:30', '10:00', '11:00', '12:00', '14:00'][j] : sl[rnd(sl.length)];
        const guests = (e.one ? kids.slice(0, 1) : kids).map(k => ({ name: e.id === 'sensory' ? parent.split(' ')[0] : k, opt: rnd(e.opts.length), base: BASES[rnd(5)] }));
        const b = { id: ref(), exp: e.id, date: dkey(d), time, guests, parent, phone: '27710000' + p2(10 + i), email: '', notes: '', consent: true, status: 'confirmed', source: ['website', 'website', 'shopify', 'whatsapp'][rnd(4)], created: new Date(Math.min(add(d, -60 * 24 * (2 + rnd(9)) + 600).getTime(), Date.now() - (2 + rnd(40)) * 3600e3)).toISOString(), sent: {} };
        b.total = total(b);
        if (off < 0) b.status = rnd(9) === 0 ? 'noshow' : 'arrived';
        s.bookings.push(b);
      }
    }
    mem = s; autoSend(true); return s;
  }
  function load() {
    if (mem) return mem;
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    if (s && s.v) mem = s; else { seed(); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } }
    mem.settings = Object.assign(defaults(), mem.settings);
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } window.dispatchEvent(new CustomEvent('dipity:change')); }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) { } mem = null; load(); save(); }
  window.addEventListener('storage', e => { if (e.key === KEY) { mem = null; load(); window.dispatchEvent(new CustomEvent('dipity:change')); } });
  function ref() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = 'DS-'; for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }

  /* ---------- availability ---------- */
  function slots(e) { const out = []; for (let m = e.hours[0] * 60; m + e.mins <= e.hours[1] * 60; m += e.mins) out.push(hm(m)); return out; }
  const cap = e => (load().settings.caps[e.id] || e.cap);
  const seats = b => X(b.exp).res ? 1 : b.guests.length;
  function used(e, date, time, skip) {
    return load().bookings.filter(b => b.id !== skip && b.status !== 'cancelled' && b.date === date && b.time === time && (e.res ? X(b.exp).res === e.res : b.exp === e.id)).reduce((a, b) => a + seats(b), 0);
  }
  const free = (e, date, time, skip) => Math.max(0, cap(e) - used(e, date, time, skip));
  function isOpen(d) { const st = load().settings; const t = today(); const lim = new Date(t); lim.setDate(lim.getDate() + 75); return d >= t && d <= lim && st.open.includes(d.getDay()) && !st.closed.includes(dkey(d)); }
  function slotOK(e, date, time) { const d = pd(date); const [h, m] = time.split(':').map(Number); d.setHours(h, m); return d.getTime() > Date.now() + 30 * 60000; }
  const total = b => b.guests.reduce((a, g) => a + X(b.exp).opts[g.opt][1], 0);

  /* ---------- follow-ups ---------- */
  function fill(t, b) {
    const st = load().settings; const ks = b.guests.map(g => g.name.trim().split(' ')[0] || 'your little one');
    const kids = X(b.exp).id === 'sensory' ? 'you' : ks.length > 1 ? ks.slice(0, -1).join(', ') + ' and ' + ks[ks.length - 1] : ks[0];
    const v = { first: b.parent.trim().split(' ')[0], kids, is: (ks.length > 1 || kids === 'you') ? 'are' : 'is', exp: X(b.exp).name, day: longDay(b.date), time: b.time, ref: b.id, link: st.link, review: st.review };
    return t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
  }
  function queue() {
    const s = load(); const out = [];
    s.bookings.forEach(b => {
      if (b.status === 'cancelled') return;
      AUTO.forEach(a => {
        const cfg = s.settings.auto[a.k]; if (!cfg || !cfg.on) return;
        if (a.k === 'noshow' ? b.status !== 'noshow' : (b.status === 'noshow' && a.k !== 'conf' && !a.k.startsWith('rem'))) return;
        if (!b.consent && a.k !== 'conf' && !a.k.startsWith('rem')) return;
        const due = DUE[a.k](b); const created = new Date(b.created);
        if (a.k !== 'conf' && due < created) return;
        out.push({ b, a, due, sent: b.sent[a.k] || null, text: fill(cfg.t, b) });
      });
    });
    return out.sort((x, y) => x.due - y.due);
  }
  function autoSend(quiet) {
    const s = load(); if (s.settings.mode !== 'auto') return 0; let n = 0; const now = new Date();
    queue().forEach(q => { if (!q.sent && q.due <= now) { q.b.sent[q.a.k] = q.due.toISOString(); n++; } });
    if (n && !quiet) save();
    return n;
  }
  const wa = (phone, text) => 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
  function normPhone(v) { let d = String(v).replace(/\D/g, ''); if (d.startsWith('0')) d = '27' + d.slice(1); return /^27[6-8]\d{8}$/.test(d) ? d : null; }
  function gcal(b) {
    const s = slotDate(b), e = add(s, X(b.exp).mins); const f = d => d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + 'T' + p2(d.getHours()) + p2(d.getMinutes()) + '00';
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Dipity Slimes: ' + X(b.exp).name) + '&dates=' + f(s) + '/' + f(e) + '&ctz=Africa/Johannesburg&details=' + encodeURIComponent('Booking ' + b.id);
  }

  /* ---------- pop-up styles ---------- */
  const CSS = `
.dpb{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;background:rgba(48,14,60,.38);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font:16px/1.5 'DM Sans',system-ui,sans-serif;color:#2a1633;opacity:0;transition:opacity .25s}
.dpb.on{opacity:1}.dpb *{box-sizing:border-box;min-width:0}
.dpb-s{width:min(760px,100%);max-height:min(92vh,860px);display:flex;flex-direction:column;border-radius:30px;background:rgba(255,255,255,.9);backdrop-filter:blur(26px) saturate(1.5);-webkit-backdrop-filter:blur(26px) saturate(1.5);border:1px solid rgba(255,255,255,.8);box-shadow:0 40px 100px -30px rgba(120,30,110,.55),inset 0 1px 0 #fff;transform:translateY(24px) scale(.97);transition:transform .45s cubic-bezier(.2,1.4,.4,1);overflow:hidden}
.dpb.on .dpb-s{transform:none}
.dpb-h{padding:20px 24px 14px;display:flex;align-items:center;gap:12px}
.dpb-h h3{margin:0;font:600 22px/1.15 Fredoka,'DM Sans',sans-serif;flex:1}
.dpb-x{width:44px;height:44px;border-radius:50%;border:0;background:#f6eaf5;color:#2a1633;font-size:22px;cursor:pointer}
.dpb-pr{height:6px;margin:0 24px;border-radius:9px;background:#f3e4f1;overflow:hidden}.dpb-pr i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#3fd3dc,#ff6fbf);transition:width .45s cubic-bezier(.2,1,.3,1)}
.dpb-st{margin:8px 24px 0;font-size:13px;color:#8a6b90}
.dpb-b{padding:16px 24px 20px;overflow:auto;flex:1}
.dpb-f{display:flex;gap:10px;align-items:center;padding:14px 24px 20px;border-top:1px solid #f1e3ef}
.dpb-f .dpb-tot{flex:1;font:600 18px Fredoka,sans-serif}.dpb-f .dpb-tot small{display:block;font:13px 'DM Sans',sans-serif;color:#8a6b90}
.dpb-btn{min-height:48px;padding:0 22px;border-radius:99px;border:0;font:600 16px 'DM Sans',sans-serif;cursor:pointer;background:#2a1633;color:#fff;transition:transform .2s}
.dpb-btn:hover{transform:translateY(-2px)}.dpb-btn.ghost{background:#f6eaf5;color:#2a1633}.dpb-btn.pink{background:linear-gradient(135deg,#ff6fbf,#c03ad0);box-shadow:0 10px 24px -10px #c03ad0}
.dpb-btn:focus-visible,.dpb button:focus-visible,.dpb input:focus-visible,.dpb select:focus-visible,.dpb textarea:focus-visible{outline:3px solid #3fd3dc;outline-offset:2px}
.dpb-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.dpb-c{display:flex;gap:12px;align-items:center;text-align:left;padding:10px;border-radius:20px;border:2px solid #f1e3ef;background:#fff;cursor:pointer;font:inherit;color:inherit;transition:border-color .2s,transform .2s}
.dpb-c:hover{transform:translateY(-2px)}.dpb-c.on{border-color:#ff6fbf;box-shadow:0 0 0 4px #ffe1f2}
.dpb-c img{width:72px;height:72px;border-radius:14px;object-fit:cover;flex:none;background:#f6eaf5}
.dpb-c b{display:block;font:600 16px/1.2 Fredoka,sans-serif}.dpb-c span{font-size:13px;color:#8a6b90}
.dpb-cal{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:20px}
.dpb-mh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font:600 17px Fredoka,sans-serif}
.dpb-mh button{width:40px;height:40px;border-radius:50%;border:0;background:#f6eaf5;cursor:pointer;font-size:18px;color:#2a1633}
.dpb-dg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
.dpb-dg small{font-size:12px;color:#a58aab;padding:4px 0}
.dpb-d{aspect-ratio:1;border-radius:12px;border:0;background:transparent;font:500 15px 'DM Sans',sans-serif;color:#cdb9cf;position:relative}
.dpb-d.ok{background:#f2fbfc;color:#2a1633;cursor:pointer}.dpb-d.ok:hover{background:#dff7f9}.dpb-d.on{background:#2a1633;color:#fff}
.dpb-d.ok::after{content:'';position:absolute;left:50%;bottom:6px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--dot,#3fd3dc)}
.dpb-sl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start}
.dpb-t{min-height:52px;border-radius:14px;border:2px solid #f1e3ef;background:#fff;font:600 15px 'DM Sans',sans-serif;cursor:pointer;color:#2a1633;line-height:1.2}
.dpb-t small{display:block;font-weight:400;font-size:12px;color:#8a6b90}.dpb-t.on{border-color:#ff6fbf;background:#fff0f8}.dpb-t:disabled{opacity:.4;cursor:not-allowed;text-decoration:line-through}
.dpb-row{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr) 44px;gap:8px;align-items:end;padding:12px;border-radius:18px;background:#fbf4fa;margin-bottom:10px}
.dpb-row.dpb-nb{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 44px}
.dpb label{display:block;font-size:13px;color:#8a6b90;margin-bottom:4px}
.dpb input,.dpb select,.dpb textarea{width:100%;min-height:46px;padding:10px 12px;border-radius:12px;border:1.5px solid #ecd9ea;background:#fff;font:16px 'DM Sans',sans-serif;color:#2a1633}
.dpb textarea{min-height:80px;resize:vertical}
.dpb-rm{width:44px;height:46px;border-radius:12px;border:0;background:#fff;cursor:pointer;font-size:20px;color:#b44}
.dpb-add{width:100%;min-height:48px;border-radius:14px;border:2px dashed #e7cfe4;background:transparent;font:600 15px 'DM Sans',sans-serif;color:#9b3fb0;cursor:pointer}
.dpb-f2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dpb-f2 .w{grid-column:1/-1}
.dpb-ck{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:#5d4463;margin-top:12px}.dpb-ck input{width:22px;min-height:22px;height:22px;flex:none;accent-color:#ff6fbf}
.dpb-err{margin:10px 0 0;padding:10px 14px;border-radius:12px;background:#fff1f1;color:#a2213b;font-size:14px}
.dpb-sum{display:grid;gap:8px;padding:16px;border-radius:20px;background:#fbf4fa}
.dpb-sum div{display:flex;justify-content:space-between;gap:12px}.dpb-sum span{color:#8a6b90}
.dpb-ok{text-align:center;padding:8px 0}
.dpb-ok .big{width:84px;height:84px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#3fd3dc,#ff6fbf);color:#fff;font-size:40px;animation:dpbpop .7s cubic-bezier(.2,1.6,.4,1)}
@keyframes dpbpop{from{transform:scale(0)}}
.dpb-wa{max-width:420px;margin:14px auto;padding:12px 14px;border-radius:16px 16px 16px 4px;background:#e7fbe9;text-align:left;font-size:14px;box-shadow:0 6px 18px -10px rgba(0,80,0,.4)}
.dpb-wa small{display:block;color:#5c8a60;font-size:12px;margin-bottom:4px}
.dpb-tl{display:grid;gap:6px;max-width:420px;margin:10px auto 0;text-align:left;font-size:14px}
.dpb-tl div{display:flex;gap:10px}.dpb-tl b{flex:none;width:9px;height:9px;margin-top:7px;border-radius:50%;background:#ff6fbf}
.dpb-links{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:14px}
.dpb-links a{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:99px;background:#f6eaf5;color:#2a1633;text-decoration:none;font-weight:600;font-size:15px}
.dpb-note{font-size:13px;color:#8a6b90;margin-top:10px}
.dpb-fab{position:fixed;left:20px;bottom:20px;z-index:9000;min-height:54px;padding:0 24px;border-radius:99px;border:0;cursor:pointer;font:600 16px 'DM Sans',sans-serif;color:#fff;background:linear-gradient(135deg,#ff6fbf,#c03ad0);box-shadow:0 14px 30px -12px #c03ad0}
@media(max-width:640px){.dpb{padding:0;place-items:end stretch}.dpb-s{border-radius:26px 26px 0 0;max-height:94vh;width:100%}.dpb-g,.dpb-cal,.dpb-f2{grid-template-columns:minmax(0,1fr)}.dpb-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.dpb-row .n{grid-column:1/-1}.dpb-row.dpb-nb{grid-template-columns:minmax(0,1fr) 44px}.dpb-h,.dpb-b,.dpb-f{padding-left:16px;padding-right:16px}.dpb-pr,.dpb-st{margin-left:16px;margin-right:16px}.dpb-f .dpb-btn{padding:0 16px}}
@media(prefers-reduced-motion:reduce){.dpb,.dpb-s,.dpb-pr i,.dpb-ok .big{transition:none;animation:none}}`;
  function ensureStyle() {
    if (document.getElementById('dpb-css')) return;
    const st = document.createElement('style'); st.id = 'dpb-css'; st.textContent = CSS; document.head.appendChild(st);
    if (!document.querySelector('link[href*="Fredoka"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap'; document.head.appendChild(l); }
  }

  /* ---------- pop-up ---------- */
  const STEPS = ['Choose an experience', 'Pick a day and time', 'Who is coming?', 'Your details', 'Check and confirm'];
  let S = null, el = null, lastFocus = null;
  function open(o) {
    o = o || {}; ensureStyle(); load(); lastFocus = document.activeElement;
    const t = today();
    S = { step: o.exp ? 1 : 0, exp: o.exp || null, date: null, time: null, guests: [{ name: '', opt: o.opt || 0, base: o.base || 'Cloud' }], parent: '', phone: '', email: '', notes: o.notes || '', consent: true, month: new Date(t.getFullYear(), t.getMonth(), 1), err: '', done: null, edit: o.edit || null };
    if (o.edit) { const b = o.edit; Object.assign(S, { step: 1, exp: b.exp, guests: JSON.parse(JSON.stringify(b.guests)), parent: b.parent, phone: b.phone, email: b.email, notes: b.notes, consent: b.consent }); }
    if (S.exp) { fitGuests(); firstDate(); }
    el = document.createElement('div'); el.className = 'dpb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Book at Dipity Slimes'); el.setAttribute('data-lenis-prevent', '');
    el.innerHTML = '<div class="dpb-s"></div>'; document.body.appendChild(el);
    el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', onInput);
    document.addEventListener('keydown', onKey);
    render(); requestAnimationFrame(() => el.classList.add('on'));
    document.documentElement.style.overflow = 'hidden';
  }
  function close() {
    if (!el) return; const e = el; el = null; e.classList.remove('on'); document.removeEventListener('keydown', onKey);
    setTimeout(() => e.remove(), 250); document.documentElement.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function firstDate() { const e = X(S.exp); const d = today(); for (let i = 0; i < 75; i++) { if (isOpen(d) && slots(e).some(t => free(e, dkey(d), t, S.edit && S.edit.id) > 0 && slotOK(e, dkey(d), t))) { S.date = dkey(d); S.month = new Date(d.getFullYear(), d.getMonth(), 1); return; } d.setDate(d.getDate() + 1); } }
  function fitGuests() { const e = X(S.exp); if (e.one) S.guests = S.guests.slice(0, 1); S.guests.forEach(g => { if (g.opt >= e.opts.length) g.opt = 0; }); }

  function render() {
    const e = S.exp ? X(S.exp) : null; const sh = el.querySelector('.dpb-s'); let body = '';
    if (S.done) return renderDone(sh);
    if (S.step === 0) body = '<div class="dpb-g">' + EXP.map(x => `<button class="dpb-c ${S.exp === x.id ? 'on' : ''}" data-act="exp" data-v="${x.id}"><img src="${ROOT + x.img}" alt=""><div><b>${x.name}</b><span>${x.who} · ${x.id === 'sensory' || x.id === 'combo' ? '15 or 30 min' : x.mins + ' min'} · from ${R(Math.min(...x.opts.map(o => o[1])))}</span></div></button>`).join('') + '</div>';
    if (S.step === 1) body = calHTML(e);
    if (S.step === 2) body = guestsHTML(e);
    if (S.step === 3) body = `<div class="dpb-f2">
      <div><label for="dpb-p">Your name</label><input id="dpb-p" data-f="parent" autocomplete="name" value="${esc(S.parent)}"></div>
      <div><label for="dpb-ph">WhatsApp number</label><input id="dpb-ph" data-f="phone" inputmode="tel" autocomplete="tel" placeholder="071 234 5678" value="${esc(S.phone)}"></div>
      <div class="w"><label for="dpb-em">Email (optional, for your receipt)</label><input id="dpb-em" data-f="email" type="email" autocomplete="email" value="${esc(S.email)}"></div>
      <div class="w"><label for="dpb-n">${e.res ? 'Triggers you love or want us to avoid' : 'Allergies, birthdays or anything we should know'}</label><textarea id="dpb-n" data-f="notes">${esc(S.notes)}</textarea></div></div>
      <label class="dpb-ck"><input type="checkbox" data-f="consent" ${S.consent ? 'checked' : ''}> <span>Send me reminders, care tips and the odd new-slime update on WhatsApp. You can reply STOP at any time.</span></label>`;
    if (S.step === 4) body = `<div class="dpb-sum">
      <div><span>Experience</span><b>${e.name}</b></div><div><span>When</span><b>${longDay(S.date)}, ${S.time}</b></div>
      ${S.guests.map(g => `<div><span>${esc(g.name)}</span><b>${e.opts[g.opt][0]}${e.base ? ' · ' + g.base : ''} · ${R(e.opts[g.opt][1])}</b></div>`).join('')}
      <div><span>Contact</span><b>${esc(S.parent)} · ${esc(S.phone)}</b></div>${S.notes ? `<div><span>Notes</span><b style="text-align:right">${esc(S.notes)}</b></div>` : ''}</div>
      <p class="dpb-note">${S.edit ? 'Your old slot is released as soon as you confirm.' : 'Payment opens in a secure checkout after you confirm. Slimes are made fresh on the day.'}</p>`;
    const tot = e ? S.guests.reduce((a, g) => a + e.opts[g.opt][1], 0) : 0;
    sh.innerHTML = `<div class="dpb-h"><h3>${S.edit ? 'Move booking ' + S.edit.id : STEPS[S.step]}</h3><button class="dpb-x" data-act="close" aria-label="Close">×</button></div>
      <div class="dpb-pr"><i style="width:${(S.step + 1) / STEPS.length * 100}%"></i></div><div class="dpb-st">Step ${S.step + 1} of ${STEPS.length}${e && S.step ? ' · ' + e.name : ''}</div>
      <div class="dpb-b">${body}${S.err ? `<p class="dpb-err" role="alert">${S.err}</p>` : ''}</div>
      <div class="dpb-f"><div class="dpb-tot">${e && S.step >= 2 ? R(tot) + `<small>${S.guests.length} ${e.res ? 'booking' : S.guests.length > 1 ? 'guests' : 'guest'}</small>` : ''}</div>
      ${S.step > 0 ? '<button class="dpb-btn ghost" data-act="back">Back</button>' : ''}<button class="dpb-btn ${S.step === 4 ? 'pink' : ''}" data-act="next">${S.step === 4 ? (S.edit ? 'Move my booking' : 'Confirm booking') : 'Continue'}</button></div>`;
  }
  function calHTML(e) {
    const m = S.month; const first = new Date(m.getFullYear(), m.getMonth(), 1); const lead = (first.getDay() + 6) % 7; const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<small>${x}</small>`).join('') + '<span></span>'.repeat(lead);
    for (let d = 1; d <= dim; d++) {
      const dt = new Date(m.getFullYear(), m.getMonth(), d); const k = dkey(dt); let cls = '', dot = '';
      if (isOpen(dt)) { const sl = slots(e).filter(t => slotOK(e, k, t)); const f = sl.reduce((a, t) => a + free(e, k, t, S.edit && S.edit.id), 0); const all = sl.length * cap(e); if (f > 0) { cls = 'ok'; dot = f / all < .35 ? '#ff6fbf' : '#3fd3dc'; } }
      cells += `<button class="dpb-d ${cls} ${S.date === k ? 'on' : ''}" ${cls ? `data-act="day" data-v="${k}"` : 'disabled'} style="--dot:${dot}" aria-label="${d} ${MON[m.getMonth()]}">${d}</button>`;
    }
    const sl = S.date ? slots(e).map(t => { const f = free(e, S.date, t, S.edit && S.edit.id); const ok = f > 0 && slotOK(e, S.date, t); return `<button class="dpb-t ${S.time === t ? 'on' : ''}" data-act="time" data-v="${t}" ${ok ? '' : 'disabled'}>${t}<small>${!ok ? 'Full' : e.res ? 'Available' : f + (f === 1 ? ' spot' : ' spots') + ' left'}</small></button>`; }).join('') : '<p class="dpb-note">Pick a day to see times.</p>';
    const prevOK = m > new Date(today().getFullYear(), today().getMonth(), 1);
    return `<div class="dpb-cal"><div><div class="dpb-mh"><button data-act="mon" data-v="-1" ${prevOK ? '' : 'disabled'} aria-label="Previous month">‹</button>${MON[m.getMonth()]} ${m.getFullYear()}<button data-act="mon" data-v="1" aria-label="Next month">›</button></div><div class="dpb-dg">${cells}</div>
      <p class="dpb-note">Blue dot: plenty of space. Pink dot: filling up.</p></div><div><div class="dpb-mh">${S.date ? longDay(S.date) : 'Times'}</div><div class="dpb-sl">${sl}</div></div></div>`;
  }
  function guestsHTML(e) {
    const f = S.date && S.time ? free(e, S.date, S.time, S.edit && S.edit.id) : 1;
    const rows = S.guests.map((g, i) => `<div class="dpb-row ${e.base ? '' : 'dpb-nb'}"><div class="n"><label for="dpb-g${i}">${e.id === 'sensory' ? 'Your name' : e.id === 'combo' ? "Child's name" : 'Name'}</label><input id="dpb-g${i}" data-g="${i}" data-k="name" value="${esc(g.name)}" autocomplete="off"></div>
      <div><label for="dpb-o${i}">${e.label}</label><select id="dpb-o${i}" data-g="${i}" data-k="opt">${e.opts.map((o, j) => `<option value="${j}" ${g.opt === j ? 'selected' : ''}>${o[0]} · ${R(o[1])}</option>`).join('')}</select></div>
      ${e.base ? `<div><label for="dpb-b${i}">Slime base</label><select id="dpb-b${i}" data-g="${i}" data-k="base">${BASES.map(b => `<option ${g.base === b ? 'selected' : ''}>${b}</option>`).join('')}</select></div>` : ''}
      <button class="dpb-rm" data-act="rm" data-v="${i}" aria-label="Remove" ${S.guests.length < 2 ? 'disabled style="opacity:.3"' : ''}>×</button></div>`).join('');
    return rows + (!e.one && S.guests.length < f ? `<button class="dpb-add" data-act="addg">+ Add another ${e.who === 'Kids' ? 'child' : 'guest'} (${f - S.guests.length} left at ${S.time})</button>` : `<p class="dpb-note">${e.one ? 'One session per booking. Book again for a second person.' : 'That fills this time slot.'}</p>`);
  }
  function renderDone(sh) {
    const b = S.done; const e = X(b.exp); const conf = fill(load().settings.auto.conf.t, b);
    sh.innerHTML = `<div class="dpb-h"><h3>${S.edit ? 'Booking moved' : 'You are booked!'}</h3><button class="dpb-x" data-act="close" aria-label="Close">×</button></div>
      <div class="dpb-b"><div class="dpb-ok"><div class="big">✓</div><b style="font:600 22px Fredoka,sans-serif">${b.id}</b><p style="margin:4px 0 0">${e.name} · ${longDay(b.date)}, ${b.time} · ${R(b.total)}</p>
      <div class="dpb-wa"><small>WhatsApp from Dipity Slimes, sent now</small>${esc(conf)}</div>
      <div class="dpb-tl">${b.consent ? `<div><b></b>Reminder the day before, with a one-tap reschedule link</div><div><b></b>A see-you-soon message 2 hours before</div><div><b></b>Slime care tips after your visit</div>` : '<div><b></b>Reminders the day before and on the day</div>'}</div>
      <div class="dpb-links"><a href="${gcal(b)}" target="_blank" rel="noopener">Add to Google Calendar</a><a href="#" data-act="manage">Manage booking</a></div></div></div>`;
  }
  function next() {
    const e = S.exp ? X(S.exp) : null; S.err = '';
    if (S.step === 0 && !S.exp) S.err = 'Choose an experience to continue.';
    if (S.step === 1 && !(S.date && S.time)) S.err = S.date ? 'Pick a time.' : 'Pick a day and a time.';
    if (S.step === 2) { if (S.guests.some(g => !g.name.trim())) S.err = 'Add a name for everyone so we can label their slime.'; else if (!e.res && S.guests.length > free(e, S.date, S.time, S.edit && S.edit.id)) S.err = 'Only ' + free(e, S.date, S.time) + ' spots left at ' + S.time + '. Remove a guest or choose another time.'; }
    if (S.step === 3) { if (!S.parent.trim()) S.err = 'Add your name.'; else if (!normPhone(S.phone)) S.err = 'Add a South African cellphone number, like 071 234 5678.'; else if (S.email && !/^\S+@\S+\.\S+$/.test(S.email)) S.err = 'That email address looks incomplete.'; }
    if (S.err) return render();
    if (S.edit && S.step === 1) { S.step = 4; return render(); }
    if (S.step < 4) { S.step++; return render(); }
    if (!e.res && S.guests.length > free(e, S.date, S.time, S.edit && S.edit.id)) { S.err = 'Someone just booked that slot. Please pick another time.'; S.step = 1; S.time = null; return render(); }
    const s = load();
    if (S.edit) { const b = s.bookings.find(x => x.id === S.edit.id); Object.assign(b, { date: S.date, time: S.time, guests: S.guests, sent: { conf: new Date().toISOString() }, moved: (b.moved || 0) + 1 }); b.total = total(b); S.done = b; }
    else {
      const b = { id: ref(), exp: S.exp, date: S.date, time: S.time, guests: S.guests.map(g => ({ name: g.name.trim(), opt: +g.opt, base: g.base })), parent: S.parent.trim(), phone: normPhone(S.phone), email: S.email.trim(), notes: S.notes.trim(), consent: S.consent, status: 'confirmed', source: (SCRIPT && SCRIPT.dataset.source) || 'website', created: new Date().toISOString(), sent: {} };
      b.total = total(b); b.sent.conf = b.created; s.bookings.push(b); S.done = b;
    }
    save(); render();
    window.dispatchEvent(new CustomEvent('dipity:booked', { detail: S.done }));
  }
  function onClick(ev) {
    if (ev.target === el) return close();
    const t = ev.target.closest('[data-act]'); if (!t) return; const a = t.dataset.act, v = t.dataset.v;
    if (a === 'close') close();
    if (a === 'exp') { if (S.exp !== v) { S.exp = v; S.date = S.time = null; fitGuests(); firstDate(); } S.step = 1; S.err = ''; render(); }
    if (a === 'back') { S.err = ''; S.step = S.edit && S.step === 4 ? 1 : Math.max(0, S.step - 1); render(); }
    if (a === 'next') next();
    if (a === 'mon') { S.month = new Date(S.month.getFullYear(), S.month.getMonth() + +v, 1); render(); }
    if (a === 'day') { S.date = v; S.time = null; S.err = ''; render(); }
    if (a === 'time') { S.time = v; S.err = ''; render(); const btn = el.querySelector('[data-act=next]'); if (btn) btn.focus(); }
    if (a === 'addg') { const l = S.guests[S.guests.length - 1]; S.guests.push({ name: '', opt: l.opt, base: l.base }); render(); const ins = el.querySelectorAll('[data-k=name]'); ins[ins.length - 1].focus(); }
    if (a === 'rm' && S.guests.length > 1) { S.guests.splice(+v, 1); render(); }
    if (a === 'manage') { ev.preventDefault(); const id = S.done.id, ph = S.done.phone; close(); setTimeout(() => manage(id, ph), 280); }
  }
  function onInput(ev) {
    const t = ev.target;
    if (t.dataset.g != null) { const g = S.guests[+t.dataset.g]; g[t.dataset.k] = t.dataset.k === 'opt' ? +t.value : t.value; if (t.dataset.k !== 'name' && ev.type === 'change') render(); }
    if (t.dataset.f) S[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value;
  }

  /* ---------- manage my booking (customer self-service) ---------- */
  function manage(id, phone) {
    ensureStyle(); load(); lastFocus = document.activeElement;
    el = document.createElement('div'); el.className = 'dpb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="dpb-s" style="width:min(520px,100%)"></div>'; document.body.appendChild(el);
    const sh = el.querySelector('.dpb-s'); let found = null, msg = '', sure = false;
    const draw = () => {
      const e = found && X(found.exp);
      sh.innerHTML = `<div class="dpb-h"><h3>Manage my booking</h3><button class="dpb-x" data-m="close" aria-label="Close">×</button></div><div class="dpb-b">
      ${found ? `<div class="dpb-sum"><div><span>Booking</span><b>${found.id}</b></div><div><span>Experience</span><b>${e.name}</b></div><div><span>When</span><b>${longDay(found.date)}, ${found.time}</b></div><div><span>Guests</span><b>${found.guests.map(g => esc(g.name)).join(', ')}</b></div><div><span>Status</span><b>${found.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}</b></div></div>
        ${found.status === 'cancelled' ? '' : `<div class="dpb-links"><button class="dpb-btn" data-m="move">Move to another time</button><button class="dpb-btn ghost" data-m="cancel">${sure ? 'Tap again to cancel' : 'Cancel booking'}</button></div>`}`
        : `<div class="dpb-f2"><div><label for="dpb-mr">Booking ref</label><input id="dpb-mr" placeholder="DS-AB12" value="${esc(id || '')}"></div><div><label for="dpb-mp">WhatsApp number</label><input id="dpb-mp" inputmode="tel" value="${esc(phone ? '0' + phone.slice(2) : '')}"></div></div><div class="dpb-links"><button class="dpb-btn" data-m="find">Find my booking</button></div>`}
      ${msg ? `<p class="dpb-err" role="alert">${msg}</p>` : ''}</div>`;
    };
    draw(); requestAnimationFrame(() => el.classList.add('on')); document.addEventListener('keydown', onKey);
    el.addEventListener('click', ev => {
      if (ev.target === el) return close(); const t = ev.target.closest('[data-m]'); if (!t) return; const a = t.dataset.m; msg = '';
      if (a === 'close') return close();
      if (a === 'find') { const r = el.querySelector('#dpb-mr').value.trim().toUpperCase(); const p = normPhone(el.querySelector('#dpb-mp').value); found = load().bookings.find(b => b.id === r && b.phone === p) || null; if (!found) msg = 'We could not find that booking. Check the ref in your WhatsApp confirmation.'; }
      if (a === 'cancel') { if (!sure) { sure = true; } else { found.status = 'cancelled'; found.cancelled = new Date().toISOString(); save(); msg = 'Booking cancelled. Your spot has been released.'; } }
      if (a === 'move') { const b = found; close(); return setTimeout(() => open({ edit: b }), 280); }
      draw();
    });
  }

  /* ---------- auto-wire ---------- */
  function wire() {
    document.addEventListener('click', ev => { const t = ev.target.closest('[data-dipity-book]'); if (!t) return; ev.preventDefault(); const v = t.dataset.dipityBook; v === 'manage' ? manage() : open({ exp: v || null, opt: +(t.dataset.opt || 0), base: t.dataset.base }); });
    if (SCRIPT && SCRIPT.dataset.floating) { ensureStyle(); const b = document.createElement('button'); b.className = 'dpb-fab'; b.textContent = SCRIPT.dataset.floating; b.onclick = () => open(); document.body.appendChild(b); }
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', wire) : wire();

  window.DipityBook = { open, manage, close, load, save, reset, EXP, BASES, AUTO, X, slots, used, free, cap, isOpen, queue, autoSend, fill, wa, R, esc, dkey, pd, longDay, slotDate, today, total, ROOT, MON, DAYS };
})();
