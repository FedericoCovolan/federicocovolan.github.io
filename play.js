/* Prato fiorito: Minesweeper with flowers. When the field is cleared, one line connects them all */
(function () {
  const { animate } = Motion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s), box = $('#cells'), game = $('.game'), say = $('#say'), path = $('#bond path');
  const LEVELS = { wide: [[9, 9, 10], [14, 12, 26], [20, 16, 56]], small: [[8, 10, 11], [9, 14, 20], [9, 20, 32]] };
  let level = 0, cols, rows, total, cells, state, started, over, t0, timer, here;

  const around = i => {
    const x = i % cols, y = (i - x) / cols, out = [];
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && x + a < cols && y + b >= 0 && y + b < rows) out.push(i + b * cols + a);
    return out;
  };
  const far = (a, b) => Math.hypot(a % cols - b % cols, Math.floor(a / cols) - Math.floor(b / cols));

  function name(i) {
    const s = state[i], where = `Row ${Math.floor(i / cols) + 1}, column ${i % cols + 1}`;
    cells[i].setAttribute('aria-label', `${where}, ${s.open ? (s.flower ? 'flower' : s.n ? s.n + ' connected' : 'empty') : s.mark ? 'marked' : 'closed'}`);
  }
  function left() { const n = total - state.filter(s => s.mark).length; $('#left').textContent = `${n} flower${n === 1 ? '' : 's'} to find`; }
  function clock() { const s = started ? Math.floor((Date.now() - t0) / 1000) : 0; $('#time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

  function setup() {
    [cols, rows, total] = LEVELS[innerWidth > 899 ? 'wide' : 'small'][level];
    clearInterval(timer); started = over = false; here = 0; say.textContent = ''; path.removeAttribute('d');
    game.style.setProperty('--cols', cols); game.style.setProperty('--rows', rows); game.classList.remove('over');
    state = Array.from({ length: cols * rows }, () => ({ flower: false, open: false, mark: false, n: 0 }));
    cells = state.map((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cell'; b.dataset.i = i; b.tabIndex = i ? -1 : 0; return b; });
    box.replaceChildren(...cells); cells.forEach((_, i) => name(i)); left(); clock();
  }
  /* sown after the first step, so that step is always on clear ground */
  function sow(first) {
    const safe = new Set([first, ...around(first)]), free = state.map((_, i) => i).filter(i => !safe.has(i));
    for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
    free.slice(0, total).forEach(i => { state[i].flower = true; });
    state.forEach((s, i) => { s.n = around(i).filter(j => state[j].flower).length; });
    started = true; t0 = Date.now(); timer = setInterval(clock, 1000);
  }

  const PETALS = ['#9C31F6', '#AE6BFA', '#7F78F2', '#DC78E4'];
  function bloom(i, delay, light) {
    const c = light ? '#fff' : PETALS[i % PETALS.length], el = cells[i];
    el.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true">${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-25" r="20" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="12" fill="${light ? '#9C31F6' : '#F9F9F9'}"/></svg>`;
    if (!reduce) animate(el.firstChild, { scale: [0, 1], rotate: [-90, 0] }, { type: 'spring', stiffness: 170, damping: 13, delay });
  }

  function open(i) {
    if (over || state[i].mark) return;
    if (state[i].open) {
      /* on a number whose flowers are all marked, open the rest around it */
      const near = around(i);
      if (state[i].n && near.filter(j => state[j].mark).length === state[i].n) near.filter(j => !state[j].open && !state[j].mark).forEach(j => { if (!over) open(j); });
      return;
    }
    if (!started) sow(i);
    if (state[i].flower) return lose(i);
    const queue = [i]; state[i].open = true;
    for (let q = 0; q < queue.length; q++) if (!state[queue[q]].n) around(queue[q]).forEach(j => { if (!state[j].open && !state[j].mark) { state[j].open = true; queue.push(j); } });
    queue.forEach(j => {
      const el = cells[j], s = state[j]; el.classList.add('on'); name(j);
      if (s.n) { el.textContent = s.n; el.classList.add('n' + s.n); }
      if (!reduce) animate(el, { scale: [.6, 1], opacity: [0, 1] }, { duration: .28, delay: far(i, j) * .028, ease: [.22, 1, .36, 1] });
    });
    if (state.every(s => s.open || s.flower)) win(i);
  }
  function mark(i) {
    if (over || state[i].open) return;
    state[i].mark = !state[i].mark; cells[i].classList.toggle('marked', state[i].mark); name(i); left();
    if (!reduce) animate(cells[i], { scale: [.85, 1] }, { type: 'spring', stiffness: 500, damping: 14 });
  }
  function end() { over = true; clearInterval(timer); clock(); game.classList.add('over'); }
  function lose(i) {
    end(); cells[i].classList.add('picked');
    state.forEach((s, j) => {
      if (s.flower) { s.open = true; cells[j].classList.add('on'); cells[j].classList.remove('marked'); bloom(j, far(i, j) * .045, j === i); name(j); }
      else if (s.mark) cells[j].classList.add('wrong');
    });
    say.textContent = 'You stepped on a flower. Try a new field';
  }
  function win(i) {
    end(); const all = [];
    state.forEach((s, j) => { if (!s.flower) return; s.open = true; all.push(j); cells[j].classList.add('on'); cells[j].classList.remove('marked'); bloom(j, .2 + far(i, j) * .045); name(j); });
    $('#left').textContent = 'All flowers found';
    say.textContent = `The whole field is open, and every flower is connected. Your time: ${$('#time').textContent}`;
    path.setAttribute('d', bond(all));
    if (!reduce) animate(path, { pathLength: [0, 1], opacity: [0, 1] }, { pathLength: { duration: 2.6, delay: .7, ease: [.45, 0, .2, 1] }, opacity: { duration: .01, delay: .7 } });
  }
  /* a short round through all the flowers, drawn as one soft curve */
  function bond(all) {
    const P = all.map(i => [cells[i].offsetLeft + cells[i].offsetWidth / 2, cells[i].offsetTop + cells[i].offsetHeight / 2]);
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let T = [P.shift()];
    while (P.length) { const z = T[T.length - 1]; let k = 0; P.forEach((p, j) => { if (d(p, z) < d(P[k], z)) k = j; }); T.push(P.splice(k, 1)[0]); }
    for (let again = true, n = 0; again && n < 40; n++) {
      again = false;
      for (let a = 0; a < T.length - 2; a++) for (let b = a + 2; b < T.length; b++) {
        const c = T[b + 1];
        if (d(T[a], T[b]) + (c ? d(T[a + 1], c) : 0) < d(T[a], T[a + 1]) + (c ? d(T[b], c) : 0) - .01) { T = [...T.slice(0, a + 1), ...T.slice(a + 1, b + 1).reverse(), ...T.slice(b + 1)]; again = true; }
      }
    }
    let s = `M${T[0]}`;
    for (let a = 0; a < T.length - 1; a++) {
      const p = T[a - 1] || T[a], q = T[a], r = T[a + 1], u = T[a + 2] || r;
      s += `C${q[0] + (r[0] - p[0]) / 6} ${q[1] + (r[1] - p[1]) / 6} ${r[0] - (u[0] - q[0]) / 6} ${r[1] - (u[1] - q[1]) / 6} ${r}`;
    }
    return s;
  }

  /* ---------- Mouse, touch and keys ---------- */
  const at = e => { const b = e.target.closest('.cell'); return b ? +b.dataset.i : -1; };
  let hold, held = false, finger = false, from;
  const drop = () => clearTimeout(hold);
  box.addEventListener('pointerdown', e => {
    const i = at(e); finger = e.pointerType !== 'mouse'; held = false; drop();
    if (i < 0 || !finger) return;
    from = [e.clientX, e.clientY]; hold = setTimeout(() => { held = true; mark(i); if (navigator.vibrate) navigator.vibrate(15); }, 380);
  });
  box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) drop(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => box.addEventListener(n, e => { if (e.pointerType !== 'mouse') drop(); }));
  box.addEventListener('contextmenu', e => { e.preventDefault(); const i = at(e); if (i >= 0 && !finger) mark(i); });
  box.addEventListener('click', e => { const i = at(e); if (held) { held = false; return; } if (i >= 0) { go(i, false); open(i); } });
  function go(i, focus = true) { cells[here].tabIndex = -1; here = i; cells[i].tabIndex = 0; if (focus) cells[i].focus(); }
  box.addEventListener('keydown', e => {
    const x = here % cols, y = Math.floor(here / cols);
    const to = { ArrowLeft: x > 0 && here - 1, ArrowRight: x < cols - 1 && here + 1, ArrowUp: y > 0 && here - cols, ArrowDown: y < rows - 1 && here + cols }[e.key];
    if (to !== undefined) { e.preventDefault(); if (to !== false) go(to); }
    else if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey) mark(here);
  });
  $('#again').addEventListener('click', setup);
  const levels = [...document.querySelectorAll('.levels button')];
  levels.forEach((b, i) => b.addEventListener('click', () => { level = i; levels.forEach(l => l.setAttribute('aria-pressed', l === b)); setup(); }));
  /* the line follows the field when the window changes size */
  new ResizeObserver(() => { if (over && path.hasAttribute('d')) path.setAttribute('d', bond(state.flatMap((s, i) => s.flower ? [i] : []))); }).observe(box);
  setup(); $('.play').classList.add('lit');
})();
