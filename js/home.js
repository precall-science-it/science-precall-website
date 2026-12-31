/* Home page: drives the particle cloud from the scroll position, and the question card */
(function () {
  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stages = $$('.stage'), last = $('.stage.last'), cv = $('#matter');

  // Days left to the exam, counted in Indian time
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const days = Math.round((Date.parse(last.dataset.exam) - Date.parse(today)) / 864e5);
  if (days > 0) { last.dataset.shapes = '=' + days; $('#daysLeft').textContent = days === 1 ? 'One day left. एक दिवस बाकी.' : `${days} days left. ${days} दिवस बाकी.`; }
  else if (days < 0) { $('h2', last).textContent = 'Your next MPSC exam starts with today’s study'; $('#daysLeft').remove(); }
  else $('#daysLeft').textContent = 'The exam is today. All the best!';

  let m = null, cur = null, idx = 0, timer = 0;
  const wide = () => innerWidth > 860;
  function show(i, hold) {
    const list = cur.dataset.shapes.split(' ');
    idx = i % list.length; m.to(list[idx]);
    $$('li', cur).forEach((li, n) => li.classList.toggle('on', n === idx));
    clearTimeout(timer);
    if (list.length > 1 && !hold && !calm) timer = setTimeout(show, 4600, idx + 1);
  }
  function place() {
    const asp = cv.clientWidth / cv.clientHeight, small = cur.classList.contains('hero') ? 1.06 : 1;
    if (wide()) m.place(cur.dataset.side === 'left' ? -.46 : .48, 0, Math.min(.76, asp * .42) * small);
    else { const h = (cur.classList.contains('hero') ? .38 : .46) * innerHeight / cv.clientHeight; m.place(0, 1 - h, Math.min(h * .84, asp * .8)); }
  }
  function look() {
    const y = innerHeight * (wide() ? .5 : .4);
    const s = stages.find(e => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    const any = stages.some(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    m.active(any);
    if (s && s !== cur) { if (cur) $$('li', cur).forEach(li => li.classList.remove('on')); cur = s; place(); show(0); }
  }
  function start() {
    m = window.Matter && Matter(cv, { shape: calm ? 'atom' : '=विज्ञान', x: wide() ? .48 : 0, y: wide() ? 0 : .45, s: wide() ? .62 : .4 });
    if (!m) { cv.remove(); return; }
    let tick = 0;
    const onScroll = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; look(); }); };
    // the word विज्ञान is written first, then breaks up into the atom
    setTimeout(() => { look(); if (!cur) { cur = stages[0]; place(); } addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { if (cur) place(); onScroll(); }); }, calm || scrollY > 200 ? 0 : 1500);
    stages.forEach(s => $$('li', s).forEach((li, i) => {
      const f = () => { if (s === cur) show(i, true); };
      li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') f(); }); li.addEventListener('focusin', f);
      li.addEventListener('pointerleave', () => { if (s === cur && !calm) { clearTimeout(timer); timer = setTimeout(show, 2500, i + 1); } });
    }));
  }
  const font = document.fonts ? Promise.race([document.fonts.load('800 60px "Anek Devanagari"', 'विज्ञान'), new Promise(r => setTimeout(r, 1800))]) : Promise.resolve();
  font.then(start, start);

  // Question card: one at a time
  const live = $('#live'), qs = $$('.q', live); let n = 0;
  if (qs.length) {
    qs[0].classList.add('cur');
    const bar = document.createElement('div'); bar.className = 'try-n';
    bar.innerHTML = '<span></span><button type="button" class="btn btn-primary">Next question</button>'; live.append(bar);
    const label = () => { bar.firstChild.textContent = `${n + 1} of ${qs.length}`; }; label();
    bar.lastChild.addEventListener('click', () => { qs[n].classList.remove('cur'); n = (n + 1) % qs.length; qs[n].classList.add('cur'); label(); });
  }
})();
