/* Project pages: in chapters with a .rails layer a line leaves the key word of the title and travels, with the scroll, to the images */
(function () {
  const { animate, inView, scroll, springValue } = Motion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 900px)');
  const svg = n => document.createElementNS('http://www.w3.org/2000/svg', n);
  const STEPS = 120;

  const chapters = [...document.querySelectorAll('.chap')].filter(el => el.querySelector('.rails')).map(el => {
    const box = el.querySelector('.rails'), em = el.querySelector('em'), title = em.closest('h1,h2');
    const imgs = [...el.querySelector('.media').querySelectorAll('img')];
    const path = svg('path'), dot = svg('circle'); dot.setAttribute('r', 5); box.append(path, dot);
    const line = { path, dot, len: 0, table: [], stops: [], p: springValue(0, { stiffness: 60, damping: 18 }) };
    line.p.on('change', () => draw(line));
    return { el, em, title, body: el.querySelector('.body'), box, imgs, line };
  });

  function draw({ path, dot, len, p, stops }) {
    const v = Math.max(0, Math.min(1, p.get())), at = path.getPointAtLength(len * v);
    path.setAttribute('stroke-dasharray', v > .999 ? 'none' : `${len * v} ${len * 2}`);
    path.setAttribute('opacity', v > .001 ? 1 : 0); dot.setAttribute('opacity', v > .001 ? 1 : 0);
    dot.setAttribute('cx', at.x); dot.setAttribute('cy', at.y);
    stops.forEach(s => s.dot.setAttribute('opacity', len * v >= s.at - 1 ? 1 : 0));
  }
  /* offsets instead of rects, so reveals in progress do not bend the route */
  function place(node, root) { let x = 0, y = 0, n = node; while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: node.offsetWidth, h: node.offsetHeight }; }

  function route() {
    chapters.forEach(c => {
      const o = c.el.getBoundingClientRect(), e = c.em.getBoundingClientRect(), W = o.width, u = getComputedStyle(c.em, '::before');
      const ay = e.bottom - o.top - parseFloat(u.bottom) - parseFloat(u.height) / 2, ax = e.right - o.left;
      /* where the text on that line really ends */
      const range = document.createRange(); range.selectNodeContents(c.title);
      const end = Math.max(...[...range.getClientRects()].filter(r => r.top < e.bottom - 8 && r.bottom > e.top + 8).map(r => r.right - o.left));
      const text = c.body ? place(c.body, c.el) : { x: 0, y: ay, w: 0, h: 0 };
      const l = c.line, W1 = wide.matches, boxes = c.imgs.map(i => place(i, c.el)), out = Math.min(end + 10, W - 34);
      /* one train: it lands on the last image, then hops back to the others. On a phone it only reaches the first */
      const b = W1 ? boxes[boxes.length - 1] : boxes[0], by = b.y;
      let bx = b.x + b.w * (W1 ? (boxes.length === 1 ? .78 : .5) : .84);
      if (W1) bx = Math.min(Math.max(bx, out + 170), b.x + b.w - 70);
      let d = `M${ax} ${ay}L${out} ${ay}`;
      if (W1 && bx > Math.max(out, text.x + text.w) + 40) d += `C${out + (bx - out) * .75} ${ay} ${bx} ${ay + (by - ay) * .25} ${bx} ${by}`;
      else {
        /* pass beside the text, then swing back to the image under it */
        const X = W - 9, R = Math.min(70, X - out, (by - ay) * .42), v = Math.max(ay + R, text.y + text.h - 20), k = (by - v) * .68;
        d += `L${X - R} ${ay}C${X - R * .4} ${ay} ${X} ${ay + R * .4} ${X} ${ay + R}L${X} ${v}C${X} ${v + k} ${bx} ${by - k} ${bx} ${by}`;
      }
      l.stops.forEach(s => s.dot.remove()); l.stops = [];
      l.path.setAttribute('d', d);
      const land = l.path.getTotalLength();
      if (W1) for (let i = boxes.length - 2, x = bx; i >= 0; i--) {
        const dot = svg('circle'); dot.setAttribute('r', 5); dot.setAttribute('cx', x); dot.setAttribute('cy', by); c.box.append(dot);
        l.stops.push({ dot, at: l.path.getTotalLength() });
        const n = boxes[i].x + boxes[i].w / 2, h = Math.min(96, by - text.y - text.h - 24, (x - n) * .3) / .75, s = (x - n) * .16;
        d += `C${x - s} ${by - h} ${n + s} ${by - h} ${n} ${by}`; x = n;
        l.path.setAttribute('d', d);
      }
      l.len = l.path.getTotalLength(); l.table = [];
      for (let n = 0, y = -1; n <= STEPS; n++) {
        const at = l.len * n / STEPS;
        y = at <= land ? Math.max(y, l.path.getPointAtLength(at).y) : by + (at - land) / (l.len - land) * 220;   /* the hops also follow the scroll */
        l.table.push(y);
      }
      draw(l);
    });
    follow();
  }
  /* the head of each line keeps pace with the reader */
  function follow() {
    chapters.forEach(c => {
      const y = innerHeight * .8 - c.el.getBoundingClientRect().top;
      const l = c.line; if (!l.len) return;
      if (reduce) { c.el.classList.add('lit'); l.p.jump(1); draw(l); return; }
      let n = l.table.findIndex(v => v > y); if (n < 0) n = STEPS;
      if (n > 0) c.el.classList.add('lit');
      l.p.set(n / STEPS);
    });
  }
  route(); document.fonts.ready.then(route);
  scroll(follow);
  new ResizeObserver(route).observe(document.body);

  if (!reduce) document.querySelectorAll('.media figure').forEach(f => {
    f.style.opacity = 0;
    inView(f, () => { animate(f, { opacity: [0, 1], y: [50, 0] }, { type: 'spring', stiffness: 110, damping: 20 }); }, { margin: '0px 0px -12% 0px' });
  });
})();
