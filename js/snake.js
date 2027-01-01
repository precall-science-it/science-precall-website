/* Science snake: eat the number of the right option. Questions are in data/snake.json, written by tools/build_pyqs.py */
(function () {
  const N = 15, LIVES = 3, COL = ['#7f9bff', '#ff7fa6', '#35d6c6', '#ffa04d'], NIGHT = '#0b1536';
  const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const $ = (s, r = document) => r.querySelector(s);
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } } };
  const mod = n => (n + N) % N, same = (a, b) => a[0] === b[0] && a[1] === b[1], any = a => a[Math.floor(Math.random() * a.length)];
  const near = (a, b) => { const d = i => { const k = Math.abs(a[i] - b[i]); return Math.min(k, N - k); }; return Math.max(d(0), d(1)); };

  let data = null, loading = null, subj = 'all', lang = store.get('sp-pyq-lang2') === 'en' ? 'en' : 'mr';
  let mode, state = 'off', before, body, gone, dir, queue, food, q, deck, score, lives, missed, step, acc, last, raf = 0, timer = 0, scroll = 0, pushed = false;

  const load = () => loading || (loading = fetch('data/snake.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { data = d; }).catch(e => { loading = null; throw e; }));

  /* ---- The screen ---- */
  const game = document.createElement('div');
  game.className = 's-game'; game.hidden = true; game.setAttribute('role', 'dialog'); game.setAttribute('aria-modal', 'true'); game.setAttribute('aria-label', 'Snake game');
  game.innerHTML = `<div class="s-bar"><span class="s-score"><span id="sScore">0</span> <small></small></span><span class="s-lives" role="img"></span><span class="sp"></span>
      <button type="button" class="s-lang"></button><button type="button" class="s-pause">Pause</button><button type="button" class="s-close">Exit</button></div>
    <div class="s-ask"><p class="ex"></p><div class="s-q" aria-live="polite"></div><ul class="s-opts"></ul></div>
    <div class="s-field"><div class="s-board"><canvas role="img" aria-label="Game board"></canvas><div class="s-hint" hidden></div></div></div>
    <div class="s-pad">${Object.keys(DIR).map(d => `<button type="button" data-d="${d}" aria-label="${d}"></button>`).join('')}</div>
    <div class="s-shade" hidden></div><div class="s-panel" hidden tabindex="-1"></div>`;
  const cv = $('canvas', game), c = cv.getContext('2d'), field = $('.s-field', game), board = $('.s-board', game), hint = $('.s-hint', game), panel = $('.s-panel', game), shade = $('.s-shade', game);

  function fit() {
    const s = Math.floor(Math.min(field.clientWidth, field.clientHeight)), r = Math.min(devicePixelRatio || 1, 2);
    if (s < 1) return;
    board.style.width = board.style.height = s + 'px'; cv.width = cv.height = Math.round(s * r); draw(1);
  }
  new ResizeObserver(() => { if (state !== 'off') fit(); }).observe(field);

  const say = (t, good) => { hint.hidden = !t; hint.textContent = t || ''; hint.classList.toggle('good', !!good); };
  function show(html) { panel.innerHTML = html; panel.hidden = shade.hidden = false; panel.scrollTop = 0; const b = $('button', panel); if (b) b.focus({ preventScroll: true }); }
  function hide() { panel.hidden = shade.hidden = true; }
  const pick = (en, mr) => lang === 'en' ? en : mr;
  const opt = i => pick(q[6], q[7] || q[6])[i - 1];
  const touch = matchMedia('(pointer: coarse)').matches;

  function head() {
    $('#sScore', game).textContent = score; $('.s-score small', game).textContent = mode === 'classic' ? 'eaten' : 'right';
    const l = $('.s-lives', game); l.innerHTML = Array.from({ length: LIVES }, (_, i) => `<i${i < lives ? '' : ' class="gone"'}></i>`).join(''); l.setAttribute('aria-label', `${lives} lives left`);
    $('.s-lang', game).textContent = pick('मराठी', 'English');
  }
  function ask() {
    if (!q) return;
    $('.ex', game).textContent = q[1]; const t = $('.s-q', game); t.innerHTML = pick(q[4], q[5]); t.lang = lang;
    $('.s-opts', game).innerHTML = [1, 2, 3, 4].map(i => `<li><b>${i}</b><span lang="${lang}">${opt(i)}</span></li>`).join('');
  }

  /* ---- Rules ---- */
  const birth = () => { const y = N >> 1; body = [[5, y], [4, y], [3, y]]; gone = null; dir = 'right'; queue = []; };
  // Numbers stay off the edges and out of the strip where the hint is written
  function free(far, apart) {
    const out = [], e = mode === 'classic' ? 0 : 1, low = body[0][1] < N / 2, y0 = e && !low ? 3 : e, y1 = e && low ? N - 3 : N - e;
    for (let x = e; x < N - e; x++) for (let y = y0; y < y1; y++) { const p = [x, y]; if (near(p, body[0]) >= far && !body.some(b => same(b, p)) && food.every(f => near(f.p, p) >= apart)) out.push(p); }
    return out;
  }
  // Four numbers well apart from each other and from the head; closer together only when the snake leaves no room
  function place() {
    food = [];
    for (let n = 1; n <= (mode === 'classic' ? 1 : 4); n++) { let f = []; for (const k of [4, 3, 2, 1]) { f = free(Math.min(k, 3), k); if (f.length) break; } if (!f.length) return false; food.push({ p: any(f), n }); }
    return true;
  }
  function wait() { state = 'ready'; hint.classList.toggle('up', body[0][1] >= N / 2); acc = 0; gone = null; queue = []; say(touch ? 'वाचा, मग स्वाइप करा · Read, then swipe' : 'वाचा, मग बाण दाबा · Read, then press an arrow key'); if (mode === 'classic') say(touch ? 'Swipe to start' : 'Press an arrow key to start'); }
  function next() {
    if (!deck.length) deck = shuffle(data.q.filter(x => subj === 'all' || data.t[x[2]][2] === subj));
    q = deck.pop(); ask(); if (!place()) return end(); wait();
  }
  function turn(d) {
    if (state === 'ready') { // the first move may go anywhere, even straight back
      const v = DIR[d], to = [mod(body[0][0] + v[0]), mod(body[0][1] + v[1])];
      if (same(to, body[1])) { body.reverse(); const a = body[0], b = body[1]; d = Object.keys(DIR).find(k => same([mod(b[0] + DIR[k][0]), mod(b[1] + DIR[k][1])], a)); }
      dir = d; gone = null; state = 'run'; acc = step; say(''); return;
    }
    if (state !== 'run' || queue.length > 1) return;
    const from = DIR[queue.length ? queue[queue.length - 1] : dir], v = DIR[d];
    if (from[0] * v[0] + from[1] * v[1] === 0) queue.push(d);
  }
  let grow = 0;
  function move() {
    if (queue.length) dir = queue.shift();
    const v = DIR[dir], h = [mod(body[0][0] + v[0]), mod(body[0][1] + v[1])], f = food.find(x => same(x.p, h)), g = grow > 0;
    if (body.some((b, i) => same(b, h) && (g || i < body.length - 1))) return bite();
    body.unshift(h); if (g) { grow--; gone = null; } else gone = body.pop();
    if (f) eat(f);
  }
  function eat(f) {
    if (mode === 'classic') { score++; grow++; step = Math.max(85, step - 2.5); head(); if (!place()) end(); return; }
    if (f.n === q[3]) {
      score++; grow += 2; step = Math.max(110, step - 2.5); head(); state = 'show'; food = [];
      $('.s-opts', game).children[f.n - 1].classList.add('ok'); say('बरोबर! Right', true); if (window.sparks) sparks(hint);
      timer = setTimeout(next, 900);
    } else {
      lives--; missed.push(q); head(); state = 'show'; if (navigator.vibrate) navigator.vibrate(60);
      const o = $('.s-opts', game).children; o[f.n - 1].classList.add('no'); o[q[3] - 1].classList.add('ok'); food = food.filter(x => x.n === q[3]);
      show(`<h2>${pick('Not this one', 'हे उत्तर चूक')}</h2><p><strong>✅ (${q[3]}) ${opt(q[3])}</strong></p><p lang="${lang}">${pick(q[8], q[9])}</p><div class="acts"><button type="button" class="btn btn-primary" data-do="${lives ? 'next' : 'end'}">${lives ? pick('Next question', 'पुढचा प्रश्न') : pick('See your result', 'निकाल पहा')}</button></div>`);
    }
  }
  function bite() {
    if (mode === 'classic') return end();
    lives--; head(); if (navigator.vibrate) navigator.vibrate(60);
    if (!lives) return end();
    birth(); grow = 0; place(); wait(); say(pick('The snake bit itself. Same question, try again', 'सापाने स्वतःला चावले. पुन्हा प्रयत्न करा'));
  }
  function end() {
    state = 'over'; say('');
    const k = mode === 'classic' ? 'sp-snake-classic' : 'sp-snake-best', old = +store.get(k) || 0, best = Math.max(old, score); store.set(k, best); bests();
    const rec = score > old ? '<strong>New best!</strong>' : `Your best is ${best}.`;
    show(`<p class="big">${score}</p><p>${mode === 'classic' ? 'eaten.' : score === 1 ? 'right answer.' : 'right answers.'} ${rec}</p>
      ${missed.length ? `<h3>${pick('Revise these', 'हे पुन्हा वाचा')}</h3><div class="s-miss">${missed.map(m => `<a target="_blank" href="pyq/${data.t[m[2]][1]}.html#${m[0]}">${pick(m[4], m[5])}<span>${pick(m[6], m[7] || m[6])[m[3] - 1]}</span></a>`).join('')}</div>` : ''}
      <div class="acts"><button type="button" class="btn btn-primary" data-do="again">Play again</button><button type="button" class="btn btn-outline-primary" data-do="exit">Exit</button></div>`);
  }
  function bests() {
    const a = +store.get('sp-snake-best'), b = +store.get('sp-snake-classic'), p = $('#sBest');
    p.hidden = !(a || b); p.textContent = [a && `Your best: ${a} right`, b && `Classic: ${b} eaten`].filter(Boolean).join(' · ');
  }

  /* ---- Picture ---- */
  function draw(f) {
    const S = cv.width, u = S / N; if (!S || !body) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#06301a'; c.fillRect(0, 0, S, S);
    c.fillStyle = '#083a20'; for (let x = 0; x < N; x++) for (let y = x % 2; y < N; y += 2) c.fillRect(x * u, y * u, u, u);
    const XY = p => [(p[0] + .5) * u, (p[1] + .5) * u];
    food.forEach(o => {
      const [x, y] = XY(o.p), r = u * (mode === 'classic' ? .42 : .68);
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = mode === 'classic' ? '#ff4d5e' : COL[o.n - 1]; c.fill();
      c.beginPath(); c.arc(x - r * .35, y - r * .4, r * .2, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      if (mode === 'classic') return;
      c.fillStyle = NIGHT; c.font = `800 ${r * 1.35}px "Anek Devanagari", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const m = c.measureText(o.n); c.fillText(o.n, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    });
    // The body as one line without jumps: each cell sits beside the one before it, even across an edge
    const d = (a, b) => [0, 1].map(i => { const k = b[i] - a[i]; return k > 1 ? k - N : k < -1 ? k + N : k; });
    const go = state === 'run' ? f : 1, pts = [];
    let at = body[0].slice(); const to1 = d(body[0], body[1]);
    pts.push([at[0] + to1[0] * (1 - go), at[1] + to1[1] * (1 - go)]);
    for (let i = 1; i < body.length; i++) { const k = d(body[i - 1], body[i]); at = [at[0] + k[0], at[1] + k[1]]; if (i > 1 || go > .02) pts.push(at); }
    if (gone && go < 1) { const k = d(body[body.length - 1], gone); pts.push([at[0] + k[0] * (1 - go), at[1] + k[1] * (1 - go)]); }
    const lo = i => Math.floor(Math.min(...pts.map(p => p[i])) / N), hi = i => Math.floor(Math.max(...pts.map(p => p[i]), 0) / N);
    for (let ox = lo(0) - 1; ox <= hi(0) + 1; ox++) for (let oy = lo(1) - 1; oy <= hi(1) + 1; oy++) {
      c.setTransform(1, 0, 0, 1, -ox * S, -oy * S); snake(pts.map(XY), u);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  function snake(p, u) {
    c.lineCap = c.lineJoin = 'round';
    const line = (w, s, dash, dx = 0, dy = 0) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy)); c.lineWidth = w; c.strokeStyle = s; c.setLineDash(dash || []); c.stroke(); };
    line(u * .8, 'rgba(0,0,0,.3)', null, 0, u * .1); line(u * .76, '#ffd21f');
    c.lineCap = 'butt'; line(u * .76, '#1f49ff', [u * .26, u * .94]); c.lineCap = 'round'; line(u * .14, 'rgba(255,255,255,.4)', null, -u * .12, -u * .14); c.setLineDash([]);
    const [hx, hy] = p[0], v = DIR[dir], side = [-v[1], v[0]];
    c.beginPath(); c.ellipse(hx + v[0] * u * .08, hy + v[1] * u * .08, u * .58, u * .5, Math.atan2(v[1], v[0]), 0, 7); c.fillStyle = '#ffd21f'; c.fill();
    for (const k of [-1, 1]) {
      const x = hx + v[0] * u * .16 + side[0] * u * .25 * k, y = hy + v[1] * u * .16 + side[1] * u * .25 * k;
      c.beginPath(); c.arc(x, y, u * .17, 0, 7); c.fillStyle = '#fff'; c.fill();
      c.beginPath(); c.arc(x + v[0] * u * .05, y + v[1] * u * .05, u * .095, 0, 7); c.fillStyle = NIGHT; c.fill();
    }
  }
  function frame(t) {
    raf = state === 'off' ? 0 : requestAnimationFrame(frame);
    const dt = Math.min(100, t - (last || t)); last = t;
    if (state === 'run') { acc += dt; while (acc >= step && state === 'run') { acc -= step; move(); } }
    draw(state === 'run' ? acc / step : 1);
  }

  /* ---- Start, pause, leave ---- */
  function begin() {
    clearTimeout(timer); hide(); score = 0; lives = LIVES; missed = []; deck = []; grow = 0; q = null; food = []; step = mode === 'classic' ? 165 : 190; birth();
    game.classList.toggle('classic', mode === 'classic'); head();
    if (mode === 'classic') { place(); wait(); } else next();
    fit();
  }
  function open(m) {
    mode = m; scroll = scrollY; document.body.append(game); game.hidden = false; document.body.classList.add('playing');
    try { history.pushState({ snake: 1 }, ''); pushed = true; } catch (e) { pushed = false; } begin(); $('.s-pause', game).focus({ preventScroll: true }); last = 0; if (!raf) raf = requestAnimationFrame(frame);
  }
  function close() {
    if (state === 'off') return;
    clearTimeout(timer); state = 'off'; game.hidden = true; document.body.classList.remove('playing'); scrollTo({ top: scroll, behavior: 'instant' }); dispatchEvent(new Event('scroll')); // wakes the 3D object
    $(`[data-play="${mode}"]`).focus({ preventScroll: true });
  }
  const leave = () => pushed ? history.back() : close(); // the phone's back button and Exit do the same thing
  addEventListener('popstate', close);
  function pause() {
    if (state !== 'run' && state !== 'ready') return;
    before = state; state = 'pause';
    show('<h2><span lang="mr">थांबले</span> · Paused</h2><div class="acts"><button type="button" class="btn btn-primary" data-do="resume">Continue</button><button type="button" class="btn btn-outline-primary" data-do="exit">Exit</button></div>');
  }
  const act = { next() { hide(); next(); }, end, again: begin, exit: leave, resume() { hide(); state = before; if (state === 'run') wait(); } };
  panel.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) act[b.dataset.do](); });
  $('.s-pause', game).addEventListener('click', pause); $('.s-close', game).addEventListener('click', leave);
  $('.s-lang', game).addEventListener('click', () => { lang = pick('mr', 'en'); head(); if (state !== 'show') ask(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('keydown', e => {
    if (state === 'off' || e.ctrlKey || e.metaKey || e.altKey) return;
    const d = KEYS[e.key] || KEYS[e.key.toLowerCase()];
    if (d && panel.hidden) { e.preventDefault(); if (!e.repeat) turn(d); }
    else if (e.key === 'Escape') leave();
    else if (e.key === ' ' && state === 'run') { e.preventDefault(); pause(); }
    else if (e.key === 'Tab') { // keep the keyboard inside the game
      const b = [...(panel.hidden ? game : panel).querySelectorAll('button, a')].filter(x => x.offsetParent), i = b.indexOf(document.activeElement); e.preventDefault(); if (b.length) b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus();
    }
  });
  $('.s-pad', game).addEventListener('pointerdown', e => { const b = e.target.closest('[data-d]'); if (b) turn(b.dataset.d); });
  // Swipe anywhere. One long swipe can turn more than once.
  let from = null;
  game.addEventListener('pointerdown', e => { from = e.target.closest('button, a, .s-panel') ? null : [e.clientX, e.clientY]; });
  game.addEventListener('pointermove', e => {
    if (!from) return;
    const x = e.clientX - from[0], y = e.clientY - from[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return;
    turn(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'); from = [e.clientX, e.clientY];
  });
  for (const t of ['pointerup', 'pointercancel']) game.addEventListener(t, () => { from = null; });

  $('#sSubj').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return; subj = b.dataset.s;
    document.querySelectorAll('#sSubj button').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
  });
  document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.play === 'classic') return open('classic');
    const t = b.textContent; b.disabled = true; b.textContent = 'Loading…';
    load().then(() => { b.textContent = t; b.disabled = false; open('science'); }, () => { b.disabled = false; b.textContent = 'Could not load. Tap to try again'; });
  }));
  bests(); load().catch(() => {});
})();
