/* Marks in the index the section being read */
(function () {
  const links = [...document.querySelectorAll('.toc a')], parts = links.map(a => document.querySelector(a.getAttribute('href')));
  function mark() {
    let n = parts.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .35);
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) n = parts.length - 1;
    links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark();
})();
