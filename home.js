(function () {
  const { animate, inView, scroll, hover, drag, stagger, springValue, motionValue, styleEffect, svgEffect, frame, cancelFrame } = Motion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 900px)'), fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const svg = n => document.createElementNS('http://www.w3.org/2000/svg', n);
  const SPRING = { type: 'spring', stiffness: 170, damping: 19 };

  /* ---------- Hero: each word is tied to its projects ---------- */
  const hero = $('#hero'), lines = $('#lines'), words = $$('.word');
  const cards = $$('.card').map(el => {
    const x = motionValue(0), y = motionValue(0);
    styleEffect(el, { x, y });
    return { el, x, y, inner: $('.in', el), word: el.dataset.word };
  });
  const threads = [0, 1, 2].map(() => {
    const path = svg('path'), dot = svg('circle');
    dot.setAttribute('r', 5); lines.append(path, dot);
    /* the belly of each thread lags behind on a spring, so it behaves like elastic */
    return { path, dot, mx: springValue(0, { stiffness: 140, damping: 9 }), my: springValue(0, { stiffness: 140, damping: 9 }), tx: NaN, ty: NaN, go: motionValue(1) };
  });
  let active = null, fresh = true;   /* at rest nothing is shown: only the sentence */

  function anchor() {
    const h = hero.getBoundingClientRect(), el = $(`.word[data-word=${active}]`), w = el.getBoundingClientRect();
    const u = getComputedStyle(el, '::after'), line = el.closest('.l'), up = line.previousElementSibling;
    /* right edge of the text on a line, not of its full-width box */
    const edge = l => { const g = document.createRange(); g.selectNodeContents(l); return g.getBoundingClientRect().right - h.left; };
    return { x: w.right - h.left, y: w.bottom - h.top - parseFloat(u.bottom) - parseFloat(u.height) / 2, end: edge(line), above: edge(up), ox: h.left, oy: h.top, w: h.width, foot: $('h1').getBoundingClientRect().bottom - h.top };
  }
  /* The rail: it carries on from the underline to the right, clears the sentence, then bends towards the image */
  function rail(a, r, t) {
    const x = r.left - a.ox, y = r.top - a.oy, side = { x, y: y + r.height / 2 }, top = { x: x + r.width / 2, y };
    const out = side.y < a.y ? Math.max(a.end + 8, a.above - 16) : a.end + 8;
    const beside = wide.matches && x > out + 24, b = beside ? side : top;
    /* the last handle lags behind on a spring, so a dragged card bends its rail */
    if (fresh || reduce) { t.mx.jump(b.x); t.my.jump(b.y); } else if (Math.abs(b.x - t.tx) > .3 || Math.abs(b.y - t.ty) > .3) { t.mx.set(b.x); t.my.set(b.y); }
    t.tx = b.x; t.ty = b.y;
    const lx = (t.mx.get() - b.x) * .9, ly = (t.my.get() - b.y) * .9;
    let d = `M${a.x} ${a.y}L${out} ${a.y}`;
    if (beside) { const k = (b.x - out) * .6; d += `C${out + k} ${a.y} ${b.x - k + lx} ${b.y + ly} ${b.x} ${b.y}`; }
    else if (b.x > out + 24 && b.y > a.y) d += `C${out + (b.x - out) * .7} ${a.y} ${b.x + lx} ${b.y - (b.y - a.y) * .7 + ly} ${b.x} ${b.y}`;
    else {
      /* the image is below or behind: round the bend, then down to it */
      const R = Math.max(10, Math.min(26, a.w - out - 8)), v = Math.max(a.y + R, Math.min(a.foot - 24, b.y - 60)), k = (b.y - v) * .7;
      d += `C${out + R * .6} ${a.y} ${out + R} ${a.y + R * .4} ${out + R} ${a.y + R}L${out + R} ${v}C${out + R} ${v + k} ${b.x + lx} ${b.y - k + ly} ${b.x} ${b.y}`;
    }
    return { d, b };
  }
  /* the image at full size, even while it is still scaling in */
  const box = c => { const r = c.el.getBoundingClientRect(), i = $('img', c.el); return { left: r.left, top: r.top, width: i.offsetWidth, height: i.offsetHeight }; };
  function tie() {
    if (!active) return;
    const a = anchor();
    cards.filter(c => c.word === active).forEach((c, i) => {
      const t = threads[i], { d, b } = rail(a, box(c), t), p = t.go.get();
      t.path.setAttribute('d', d);
      let head = b;
      if (p < 1) {
        const L = t.path.getTotalLength();
        t.path.setAttribute('stroke-dasharray', `${L * p} ${L * 2}`);
        head = t.path.getPointAtLength(L * p);
      } else t.path.removeAttribute('stroke-dasharray');
      const on = p > 0 ? 1 : 0;
      t.path.setAttribute('opacity', on); t.dot.setAttribute('opacity', on);
      t.dot.setAttribute('cx', head.x); t.dot.setAttribute('cy', head.y);
    });
    fresh = false;
  }

  /* On touch screens the sentence rests lower and rises to make room for its projects */
  const h1 = $('h1'), lift = motionValue(0);
  styleEffect(h1, { y: lift });
  /* so does the line under it: at rest it stays clear of the browser bar, then goes below the images */
  const role = $('.role'), drop = motionValue(0);
  styleEffect(role, { y: drop });
  const low = () => wide.matches || fine ? 0 : $('#cards').offsetHeight * .42;
  const high = () => {
    if (wide.matches || fine) return 0;
    const screen = parseFloat(getComputedStyle(hero).minHeight) || innerHeight - hero.offsetTop;
    return Math.min(0, Math.max(h1.offsetTop + h1.offsetHeight + low(), screen - 96 - role.offsetHeight) - role.offsetTop);
  };
  const settle = () => [[lift, low], [drop, high]].forEach(([v, rest]) => { const y = active ? 0 : rest(); reduce ? v.jump(y) : animate(v, y, { type: 'spring', stiffness: 190, damping: 24 }); });
  const sit = () => { lift.jump(low()); drop.jump(high()); };
  sit();
  const show = v => reduce ? lines.style.opacity = v : animate(lines, { opacity: v }, { duration: v ? .01 : .12 });
  lines.style.opacity = 0;

  function pull(word) {
    if (word === active) return;
    const leaving = active; active = word; fresh = true;
    words.forEach(w => w.setAttribute('aria-pressed', w.dataset.word === word));
    if (!word !== !leaving) { show(word ? 1 : 0); settle(); }
    if (reduce) { cards.forEach(c => c.el.classList.toggle('on', c.word === word)); tie(); return; }
    cards.filter(c => c.word === leaving && leaving !== word).forEach(c =>
      animate(c.inner, { opacity: 0, scale: .85 }, { duration: .16 }).then(() => { if (c.word !== active) c.el.classList.remove('on'); }));
    if (!word) return;
    /* the line leaves the word like a train; each image appears when its line pulls in */
    cards.filter(c => c.word === word).forEach((c, i) => {
      const t = threads[i], delay = .1 + i * .09, run = .62;
      c.el.classList.add('on');
      c.x.jump(0); c.y.jump(0);
      t.go.jump(0);
      animate(t.go, 1, { duration: run, delay, ease: [.45, .05, .35, 1] });
      animate(c.inner, { scale: [.9, 1], opacity: [0, 1] }, { scale: { ...SPRING, delay: delay + run * .82 }, opacity: { duration: .18, delay: delay + run * .82 } });
    });
  }
  const close = () => pull(null);
  const near = e => Math.min(...cards.filter(c => c.word === active).map(c => {
    const r = c.el.getBoundingClientRect();
    return Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
  }));
  let timer = 0, next = null, best = Infinity;
  const wait = (fn, ms) => { clearTimeout(timer); timer = setTimeout(() => { timer = 0; next = null; fn(); }, ms); };
  const stay = () => { clearTimeout(timer); timer = 0; next = null; best = Infinity; };

  /* Mouse: projects appear on a word and go when you leave it, unless you are heading for one of them */
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const w = e.target.closest('.word'), c = e.target.closest('.card');
    if (c && c.dataset.word === active || w && w.dataset.word === active) return stay();
    if (w) { if (next !== w) { wait(() => pull(w.dataset.word), active ? 130 : 0); next = w; } return; }
    if (!active) return stay();
    const d = near(e);
    if (next || !timer || d < best - 2) { next = null; best = d; wait(close, 350); }
  });
  hero.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !e.buttons) wait(close, 350); });
  hero.addEventListener('pointerdown', e => { if (e.target.closest('.card')) stay(); });
  /* Touch: tap a word to open it, tap it again or anywhere else to close */
  let touch = false;
  addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
  document.addEventListener('click', e => {
    const w = e.target.closest('.word');
    if (w) { stay(); pull(touch && e.detail && active === w.dataset.word ? null : w.dataset.word); }
    else if (!e.target.closest('.card')) close();
  });
  /* Keyboard */
  words.forEach(w => w.addEventListener('focus', () => w.matches(':focus-visible') && pull(w.dataset.word)));
  hero.addEventListener('focusout', e => { const t = e.relatedTarget; if (t && !t.closest('.word, .card')) close(); });

  if (reduce) { tie(); addEventListener('resize', tie); document.fonts.ready.then(tie); }
  else {
    inView(hero, () => { frame.render(tie, true); return () => cancelFrame(tie); });
    animate('h1 .l', { y: [50, 0], opacity: [0, 1] }, { ...SPRING, delay: stagger(.06) });
  }

  /* Cards can be grabbed: the threads stretch, then snap back */
  if (fine && !reduce) {
    document.body.classList.add('can-drag');
    cards.forEach(c => {
      let down = null;
      c.el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
      /* a drag that ends on the card is not a click; detail is 0 for the keyboard */
      c.el.addEventListener('click', e => { if (e.detail && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) e.preventDefault(); });
      drag(c.el, { snapToOrigin: true, transition: { bounceStiffness: 260, bounceDamping: 20 } });
    });
  }

  /* ---------- Selected work: one thread from project to project ---------- */
  const works = $('#work'), thread = $('#thread path'), drawn = springValue(0, { stiffness: 120, damping: 26 });
  let table = [];
  svgEffect(thread, { pathLength: drawn });
  function route() {
    if (!wide.matches) return;
    const o = works.getBoundingClientRect();
    const b = $$('.pic').map(p => { const r = p.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, w: r.width, h: r.height }; });
    let d = '';
    b.forEach((c, i) => {
      const n = b[i + 1]; if (!n) return;
      const side = n.l > c.r && n.t < c.b;
      if (side) {
        /* neighbours: a soft S inside the height they share */
        const top = Math.max(c.t, n.t), low = Math.min(c.b, n.b), p = { x: c.r - 4, y: top + (low - top) * .25 }, q = { x: n.l + 4, y: top + (low - top) * .75 }, k = (q.x - p.x) * .65;
        d += (i ? 'L' : 'M') + `${p.x} ${p.y}C${p.x + k} ${p.y} ${q.x - k} ${q.y} ${q.x} ${q.y}`;
      } else {
        /* next row: round the corner into the gutter, then one long wave down to the next image */
        const prev = b[i - 1], p = { x: c.l + 30, y: c.b - c.h * .2 }, g = (prev.r + c.l) / 2, v = p.y + 130, q = { x: n.l + n.w * .3, y: n.t + 30 }, k = (q.y - v) * .7;
        d += (i ? 'L' : 'M') + `${p.x} ${p.y}C${g + 14} ${p.y} ${g} ${p.y + 44} ${g} ${v}C${g} ${v + k} ${q.x} ${q.y - k} ${q.x} ${q.y}`;
      }
    });
    thread.setAttribute('d', d);
    const L = thread.getTotalLength(); table = [];
    for (let i = 0, y = -1; i <= 160; i++) { const pt = thread.getPointAtLength(L * i / 160); y = Math.max(y, pt.y); table.push(y); }
    follow();
  }
  function follow() {
    if (!table.length) return;
    if (reduce) { drawn.jump(1); return; }
    const y = innerHeight * .78 - works.getBoundingClientRect().top;
    let i = table.findIndex(v => v > y); if (i < 0) i = 160;
    drawn.set(i / 160);
  }
  route();
  scroll(follow);
  if (!reduce) {
    $$('.pic').forEach(p => { const z = getComputedStyle(p).getPropertyValue('--zoom').trim() || 1.08; scroll(animate($('img', p), { transform: [`scale(${z}) translateY(-3%)`, `scale(${z}) translateY(3%)`] }, { ease: 'linear' }), { target: p, offset: ['start end', 'end start'] }); });
    $$('.work').forEach(w => { w.style.opacity = 0; inView(w, () => { animate(w, { opacity: [0, 1], y: [70, 0] }, { type: 'spring', stiffness: 110, damping: 20 }); }, { amount: .12 }); });
  }

  /* ---------- Index: a row shows what it is connected to ---------- */
  const rows = $$('#rows li'), arcs = $('#arcs'), filters = $$('.filters button');
  let filter = null;
  const has = (li, w) => li.dataset.words.split(' ').includes(w);
  function light(hit, from) {
    rows.forEach(r => { r.classList.toggle('hit', hit.includes(r)); r.classList.toggle('kin', !!from && r !== from && hit.includes(r)); r.classList.toggle('miss', hit.length > 0 && !hit.includes(r)); });
    arcs.replaceChildren();
    if (!hit.length) return;
    const mid = r => r.offsetTop + r.offsetHeight / 2, W = arcs.clientWidth, span = $('#rows').offsetHeight;
    hit.forEach(r => { const c = svg('circle'); c.setAttribute('cx', 10); c.setAttribute('cy', mid(r)); c.setAttribute('r', 4.5); if (from && r !== from) c.classList.add('kin'); arcs.append(c); });
    const pairs = from ? hit.filter(r => r !== from).map(r => [from, r]) : hit.slice(1).map((r, i) => [hit[i], r]);
    /* one arc per shared theme, in the colour of that theme */
    pairs.forEach(([a, b]) => {
      const shared = a.dataset.words.split(' ').filter(w => has(b, w) && (from || w === filter));
      shared.forEach((w, n) => {
        const p = svg('path'), y1 = mid(a), y2 = mid(b), k = (10 + (W - 14) * 1.3 * Math.sqrt(Math.abs(y2 - y1) / span)) * (1 - n * .3);
        p.dataset.theme = w;
        p.setAttribute('d', `M10 ${y1}C${k} ${y1} ${k} ${y2} 10 ${y2}`); arcs.prepend(p);
        if (!reduce) animate(p, { pathLength: [0, 1] }, { duration: .4, ease: [0.22, 1, 0.36, 1] });
      });
    });
  }
  const rest = () => light(filter ? rows.filter(r => has(r, filter)) : [], null);
  const related = li => rows.filter(r => r === li || r.dataset.words.split(' ').some(w => has(li, w)));
  function setFilter(w) { filter = w; filters.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === w)); rest(); }
  filters.forEach(b => b.addEventListener('click', () => setFilter(filter === b.dataset.filter ? null : b.dataset.filter)));
  $$('.tags button').forEach(b => b.addEventListener('click', () => { setFilter(b.dataset.filter); $('#index').scrollIntoView(); }));
  rows.forEach(li => { const a = $('a', li); a.addEventListener('focus', () => a.matches(':focus-visible') && light(related(li), li)); a.addEventListener('blur', rest); });

  /* arriving from a project page with a theme chosen: index.html#theme-systems */
  const asked = location.hash.match(/^#theme-(\w+)$/);
  if (asked && filters.some(b => b.dataset.filter === asked[1])) { setFilter(asked[1]); $('#index').scrollIntoView({ behavior: 'instant' }); }

  const peek = $('#peek'), peekImg = $('img', peek);
  const px = springValue(0, { stiffness: 300, damping: 28 }), py = springValue(0, { stiffness: 300, damping: 28 });
  styleEffect(peek, { x: px, y: py });
  /* stays in the gap between names and types, leaning towards the pointer */
  const place = e => [innerWidth * .338 + (e.clientX / innerWidth - .5) * 24, Math.max(80, Math.min(e.clientY - 105, innerHeight - 225))];
  let shown = false;
  hover('#rows li', (li, e) => {
    light(related(li), li);
    peekImg.src = li.dataset.img;
    if (!shown) { const [x, y] = place(e); px.jump(x); py.jump(y); }
    shown = true; peek.style.visibility = 'visible';
    if (!reduce) animate(peekImg, { scale: [.9, 1] }, { type: 'spring', stiffness: 300, damping: 20 });
    return () => { shown = false; peek.style.visibility = 'hidden'; rest(); };
  });
  $('#rows').addEventListener('pointermove', e => { if (!shown) return; const [x, y] = place(e); if (reduce) { px.jump(x); py.jump(y); } else { px.set(x); py.set(y); } });

  /* ---------- Navbar: Projects lights up while the projects are on screen ---------- */
  const tab = $('.nav a[href="#work"]'), seen = new Set();
  const spy = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
    seen.size ? tab.setAttribute('aria-current', 'true') : tab.removeAttribute('aria-current');
  }, { rootMargin: '-45% 0px -55% 0px' });
  ['#work', '#index'].forEach(id => spy.observe($(id)));

  /* ---------- Layout changes ---------- */
  new ResizeObserver(() => { if (!active) sit(); route(); rest(); }).observe(document.body);
})();
