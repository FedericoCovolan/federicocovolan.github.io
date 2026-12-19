/* Snake: the violet line of the site, growing by one dot at a time */
(function () {
  const $ = s => document.querySelector(s), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrap = $('#snake'), yard = $('#yard'), cv = $('#board'), g = cv.getContext('2d'), say = $('#say'), START = 4;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const touch = matchMedia('(pointer: coarse)').matches;
  let cols, rows, cell, body, tail, dir, turns, food, born, score, mode, last, gone, width, raf = 0;

  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const pace = () => Math.max(78, 138 - score * 2);

  function size() {
    const W = yard.clientWidth, k = Math.min(devicePixelRatio || 1, 3);
    cell = W / cols; cv.style.height = cell * rows + 'px';
    cv.width = Math.round(W * k); cv.height = Math.round(cell * rows * k); g.setTransform(k, 0, 0, k, 0, 0); width = innerWidth;
  }
  function setup() {
    const W = yard.clientWidth, wide = innerWidth > 899;
    cols = Math.round(W / (wide ? Math.max(24, Math.min(36, W / 44)) : Math.max(21, W / 26)));
    rows = Math.max(12, Math.floor((innerHeight - 72 - (wide ? 185 : 195)) / (W / cols)));
    const x = Math.floor(cols / 2), y = Math.floor(rows * .75);
    body = Array.from({ length: START }, (_, i) => [x + 1 - i, y]); tail = body[START - 1];
    dir = 'right'; turns = []; score = 0; gone = 0; size(); sow(); show();
    mode = 'ready'; wrap.classList.remove('playing'); say.textContent = touch ? 'Swipe or press an arrow to start' : 'Press an arrow to start';
    lit(); draw(1);
  }
  function sow() {
    const free = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!body.some(b => b[0] === x && b[1] === y)) free.push([x, y]);
    food = free.length ? free[Math.floor(Math.random() * free.length)] : null; born = performance.now();
  }
  function show() { $('#score').textContent = String(score).padStart(3, '0'); }
  function lit() { document.querySelectorAll('.pad button').forEach(b => b.classList.toggle('now', mode === 'play' && b.dataset.dir === dir)); }

  function step() {
    if (turns.length) { dir = turns.shift(); lit(); }
    const n = [body[0][0] + DIRS[dir][0], body[0][1] + DIRS[dir][1]], eat = food && same(n, food);
    const hit = n[0] < 0 || n[1] < 0 || n[0] >= cols || n[1] >= rows || body.slice(0, eat ? undefined : -1).some(b => same(b, n));
    if (hit) return stop(`The line broke. You connected ${score} dot${score === 1 ? '' : 's'}`);
    body.unshift(n);
    if (eat) { tail = body[body.length - 1]; score++; show(); sow(); if (!food) stop('Every dot is connected'); }
    else tail = body.pop();
  }
  function stop(text) { mode = 'over'; gone = performance.now(); tail = body[body.length - 1]; say.textContent = text; wrap.classList.remove('playing'); lit(); }
  function pause() { if (mode !== 'play') return; mode = 'pause'; say.textContent = 'Paused. Press an arrow to go on'; wrap.classList.remove('playing'); lit(); }
  function turn(d) {
    if (mode === 'over') return;
    if (mode !== 'play') { mode = 'play'; last = performance.now(); wrap.classList.add('playing'); say.textContent = ''; if (!raf) raf = requestAnimationFrame(loop); }
    const now = turns.length ? turns[turns.length - 1] : dir, a = DIRS[now], b = DIRS[d];
    if (a[0] + b[0] || a[1] + b[1]) { if (d !== now && turns.length < 2) turns.push(d); }
    lit();
  }
  function loop(t) {
    raf = 0;
    if (mode === 'play') { if (t - last > 400) last = t - pace(); while (mode === 'play' && t - last >= pace()) { last += pace(); step(); } }
    draw(mode === 'play' ? (reduce ? 1 : Math.max(0, Math.min(1, (t - last) / pace()))) : 1, t);
    if (mode === 'play') raf = requestAnimationFrame(loop);
  }

  const mid = p => [(p[0] + .5) * cell, (p[1] + .5) * cell];
  function dot(p, r, c) { const [x, y] = mid(p); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function draw(t, now = performance.now()) {
    const W = cols * cell, H = rows * cell; g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(156,49,246,.08)'; g.lineWidth = 1; g.beginPath();
    for (let x = 1; x < cols; x++) { g.moveTo(x * cell, 0); g.lineTo(x * cell, H); }
    for (let y = 1; y < rows; y++) { g.moveTo(0, y * cell); g.lineTo(W, y * cell); }
    g.stroke();
    if (food) { const k = reduce ? 1 : Math.max(0, Math.min(1, (now - born) / 180)); dot(food, cell * .36 * k, '#9C31F6'); }
    /* the body slides between squares, with round bends */
    const n = body.length, pts = [mix(body[1], body[0], t), ...body.slice(1), mix(tail, body[n - 1], t)].map(mid);
    g.strokeStyle = mode === 'over' ? '#C486FA' : '#9C31F6'; g.lineWidth = cell * .64; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(...pts[0]);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], p = pts[i], b = pts[i + 1], r = Math.min(cell * .5, Math.hypot(p[0] - a[0], p[1] - a[1]), Math.hypot(b[0] - p[0], b[1] - p[1]));
      g.arcTo(p[0], p[1], b[0], b[1], r);
    }
    g.lineTo(...pts[pts.length - 1]); g.stroke();
    /* every dot connected so far stays visible in the line */
    for (let i = START; i < n; i++) dot(mix(body[i + 1] || tail, body[i], t), cell * .1, '#F9F9F9');
  }

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const d = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (d && mode !== 'over') { e.preventDefault(); if (!e.repeat) turn(d); }
    else if (e.key === ' ' && !e.target.closest('a,button')) { e.preventDefault(); if (mode === 'over') setup(); else if (mode === 'play') pause(); else turn(dir); }
  });
  document.querySelectorAll('.pad button').forEach(b => {
    b.addEventListener('pointerdown', () => turn(b.dataset.dir));
    b.addEventListener('click', e => { if (!e.detail) turn(b.dataset.dir); });   /* from the keyboard */
  });
  let from = null;
  yard.addEventListener('pointerdown', e => { if (!e.target.closest('a')) from = [e.clientX, e.clientY]; });
  addEventListener('pointermove', e => {
    if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1];
    if (Math.max(Math.abs(x), Math.abs(y)) < 22) return;
    turn(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up')); from = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { from = null; }));
  yard.addEventListener('click', e => { if (mode === 'over' && performance.now() - gone > 500 && !e.target.closest('a')) setup(); });
  $('#again').addEventListener('click', e => { e.currentTarget.blur(); setup(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', pause);
  addEventListener('resize', () => { if (mode === 'ready') setup(); else if (innerWidth !== width) { pause(); size(); draw(1); } });
  setup();
})();
