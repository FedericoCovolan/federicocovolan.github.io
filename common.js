/* Shared by every page: the string in the footer */
(function () {
  const { animate, motionValue } = Motion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  /* ---------- End: a string you can pluck ---------- */
  const str = $('#string'), sp = $('path', str), bend = motionValue(0), at = motionValue(.5);
  let held = false;
  function shape() {
    const W = str.clientWidth, h = str.clientHeight * .5, x = W * at.get();
    sp.setAttribute('d', `M0 ${h}Q${x} ${h + bend.get() * 2} ${W} ${h}`);
  }
  shape(); bend.on('change', shape); at.on('change', shape);
  /* it only moves when you take hold of it and pull */
  const grip = $('#grip');
  const pullTo = e => {
    const r = str.getBoundingClientRect(), y = e.clientY - r.top - r.height * .5;
    at.set(Math.max(.08, Math.min(.92, (e.clientX - r.left) / r.width)));
    bend.set(Math.max(-r.height * .45, Math.min(r.height * .45, y)));
  };
  grip.addEventListener('pointerdown', e => { if (e.button) return; held = true; grip.setPointerCapture(e.pointerId); bend.stop(); });
  grip.addEventListener('pointermove', e => { if (held) pullTo(e); });
  const release = () => { if (!held) return; held = false; reduce ? bend.jump(0) : animate(bend, 0, { type: 'spring', stiffness: 520, damping: 5, mass: .7 }); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => grip.addEventListener(n, release));
  new ResizeObserver(shape).observe(str);
})();
