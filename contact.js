/* One line leaves "touch", reaches the email, then hops to the other two channels */
(function () {
  const { animate, motionValue } = Motion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = document.getElementById('contact'), box = el.querySelector('.rails'), path = box.querySelector('path');
  const em = el.querySelector('em'), lead = el.querySelector('.lead'), rows = [...el.querySelectorAll('.ways li')];
  const p = motionValue(0);
  let len = 0, stops = [];
  const dots = rows.map(row => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); box.append(c); c.setAttribute('r', 5);
    const link = row.firstElementChild, size = r => () => c.setAttribute('r', r);
    link.addEventListener('pointerenter', size(9)); link.addEventListener('focus', size(9));
    link.addEventListener('pointerleave', size(5)); link.addEventListener('blur', size(5));
    return c;
  });

  function draw() {
    const v = p.get();
    path.setAttribute('stroke-dasharray', v > .999 ? 'none' : `${len * v} ${len * 2}`);
    path.setAttribute('opacity', v > .001 ? 1 : 0);
    dots.forEach((d, i) => d.setAttribute('opacity', len * v >= stops[i] - 1 && v > 0 ? 1 : 0));
  }
  function route() {
    const o = el.getBoundingClientRect(), at = n => { const r = n.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, h: r.height }; };
    const W = o.width, wide = innerWidth > 899, e = at(em), u = getComputedStyle(em, '::before'), t = at(lead);
    const ay = e.b - parseFloat(u.bottom) - parseFloat(u.height) / 2;
    const x = at(rows[0]).r + (wide ? 34 : 14), ys = rows.map(r => { const a = at(r); return a.t + a.h / 2; });
    dots.forEach((c, i) => { c.setAttribute('cx', x); c.setAttribute('cy', ys[i]); });
    let d = `M${e.r} ${ay}`;
    if (wide) d += `C${e.r + (x - e.r) * .8} ${ay} ${x} ${ay + (ys[0] - ay) * .2} ${x} ${ys[0]}`;
    else {
      const X = W - 9, R = Math.min(70, X - e.r - 10), v = t.b - 10, k = (ys[0] - v) * .6;
      d += `L${X - R} ${ay}C${X - R * .4} ${ay} ${X} ${ay + R * .4} ${X} ${ay + R}L${X} ${v}C${X} ${v + k} ${x} ${ys[0] - k} ${x} ${ys[0]}`;
    }
    path.setAttribute('d', d); stops = [path.getTotalLength()];
    for (let i = 1; i < ys.length; i++) {
      const g = ys[i] - ys[i - 1], s = wide ? Math.min(g * .62, 80) : 24;
      d += `C${x + s} ${ys[i - 1] + g * .12} ${x + s} ${ys[i] - g * .12} ${x} ${ys[i]}`;
      path.setAttribute('d', d); stops.push(path.getTotalLength());
    }
    len = path.getTotalLength(); draw();
  }
  p.on('change', draw); route();
  new ResizeObserver(route).observe(document.body);
  document.fonts.ready.then(() => {
    route(); el.classList.add('lit');
    if (reduce) return p.jump(1);
    animate(p, 1, { duration: 2.2, delay: .35, ease: [.45, 0, .2, 1] });
  });
})();
