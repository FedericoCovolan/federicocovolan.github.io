/* The five fields start apart and slide until they overlap, following the scroll */
(function () {
  const list = document.getElementById('fields'), items = [...list.children];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const spring = Motion.springValue(1, { stiffness: 70, damping: 18 });
  spring.on('change', v => items.forEach((el, i) => {
    const wide = innerWidth > 899, off = (i - 2) * v * el.offsetWidth * .2;
    el.style.transform = wide ? `translateX(${off}px) scale(${1 - v * .14})` : `scale(${1 - v * .3})`;
  }));
  Motion.scroll(p => spring.set(1 - p), { target: list, offset: ['start 0.95', 'center 0.6'] });
})();
