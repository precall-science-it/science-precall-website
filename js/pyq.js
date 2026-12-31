/* Topic-wise PYQ pages: language switch, tap-to-check, exam filter and search */
(function () {
  const body = document.body;
  const $ = s => document.querySelector(s);
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };

  function setLang(l) {
    if (!['mr', 'en', 'both'].includes(l)) l = 'both';
    body.classList.remove('lang-mr', 'lang-en', 'lang-both');
    body.classList.add('lang-' + l);
    document.querySelectorAll('.lang-switch button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
    }
  setLang(store.get('sp-pyq-lang2') || 'both');
  document.querySelectorAll('.lang-switch button').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); store.set('sp-pyq-lang2', b.dataset.lang); }));

  // Progress of each question page, kept in this browser only: { 'pyq/02-sound': { 'R26-52': 1 (right) or 0 } }
  let prog = {}; try { prog = JSON.parse(store.get('sp-progress')) || {}; } catch (e) { /* start fresh */ }
  const here = (location.pathname.match(/(pyq|practice)\/[\w-]+(?=\.html)/) || [''])[0];
  document.querySelectorAll('.t-card a[href], a.t-card').forEach(a => {
    const k = a.getAttribute('href').replace('.html', ''), n = +(a.textContent.match(/(\d+)\)?\s*$/) || [])[1], got = Object.keys(prog[k] || {}).length;
    if (!got || !n) return;
    a.style.setProperty('--p', Math.min(100, got / n * 100) + '%'); a.classList.add('has-p'); a.title = `${got} of ${n} answered`;
  });

  // Topic tiles come alive: one shared particle canvas moves to the tile under the pointer, or the one in the middle of a phone screen
  const tiles = [...document.querySelectorAll('.t-topic[data-shape]')];
  if (tiles.length && window.Matter && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let m = null, cv = null, at = null;
    const wake = t => {
      if (at === t) return;
      if (at) at.classList.remove('live');
      at = t; if (!t) return;
      if (!cv) { cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); }
      t.querySelector('.t-pic').append(cv); t.classList.add('live');
      if (!m) m = Matter(cv, { shape: t.dataset.shape, s: .8, n: 6500, dot: 1.7 }); else m.to(t.dataset.shape);
    };
    if (matchMedia('(hover: hover)').matches) tiles.forEach(t => { t.addEventListener('pointerenter', () => wake(t)); t.addEventListener('focusin', () => wake(t)); });
    else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) wake(e.target); }), { rootMargin: '-40% 0px -45% 0px' }); tiles.forEach(t => io.observe(t)); }
  }

  let done = 0, right = 0;
  const reveal = q => { const o = q.querySelector(`.opt[data-i="${q.dataset.a}"]`); if (o) o.classList.add('ok'); };
  document.addEventListener('click', e => {
    const opt = e.target.closest('.opt');
    if (!opt) return;
    const q = opt.closest('.q');
    if (q.dataset.done) return;
    q.dataset.done = 1;
    const good = opt.dataset.i === q.dataset.a;
    if (!good) opt.classList.add('no');
    reveal(q);
    const d = q.querySelector('details');
    if (d && (d.querySelector('.expl') || q.closest('#live'))) d.open = true;
    done++; if (good) { right++; if (window.sparks) sparks(opt); }
    if (here && q.id) { (prog[here] = prog[here] || {})[q.id] = good ? 1 : 0; store.set('sp-progress', JSON.stringify(prog)); }
    const s = $('#score');
    if (s) s.textContent = `${right} right out of ${done} answered`;
  });
  document.addEventListener('toggle', e => {
    const q = e.target.closest && e.target.closest('.q');
    if (q && e.target.open) { q.dataset.done = 1; reveal(q); }
  }, true);

  const filters = $('#filters');
  if (filters) filters.addEventListener('click', e => {
    const b = e.target.closest('.filter-btn');
    if (!b) return;
    filters.querySelectorAll('.filter-btn').forEach(x => x.classList.toggle('active', x === b));
    document.querySelectorAll('#list .q').forEach(q => { q.hidden = b.dataset.g !== 'all' && q.dataset.g !== b.dataset.g; });
  });

  // Topics page: search by name and filter by subject
  const tl = $('#topicList');
  if (tl) {
    let subj = 'all';
    const run = () => {
      const w = $('#tSearch').value.trim().toLowerCase();
      let n = 0;
      tl.querySelectorAll('.subj').forEach(s => {
        let k = 0;
        s.querySelectorAll('.t-card').forEach(c => { const ok = c.querySelector('.t-name').textContent.toLowerCase().includes(w); c.hidden = !ok; if (ok) k++; });
        s.hidden = !k || (subj !== 'all' && s.dataset.s !== subj);
        if (!s.hidden) n++;
      });
      $('#tNone').hidden = n > 0;
    };
    $('#tSearch').addEventListener('input', run);
    $('#tFilters').addEventListener('click', e => {
      const b = e.target.closest('.filter-btn');
      if (!b) return;
      subj = b.dataset.s;
      tl.querySelectorAll('.filter-btn').forEach(x => x.classList.toggle('active', x === b));
      run();
    });
  }

  const input = $('#search');
  if (!input) return;
  const results = $('#results'), topics = $('#topics');
  const MAX = 40;
  let data = null, loading = null, timer;
  const plain = s => s.replace(/<[^>]*>/g, ' ').toLowerCase();
  const load = () => loading || (loading = fetch(body.dataset.up + 'data/pyqs.json').then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(d => {
    d.q.forEach(q => { q.s = plain([q[4], q[5], q[6].join(' '), q[7] ? q[7].join(' ') : '', q[1]].join(' ')); });
    data = d;
  }).catch(err => { loading = null; throw err; }));
  const both = (en, mr, tag) => en === mr ? en : `<${tag} class="en">${en}</${tag}><${tag} class="mr" lang="mr">${mr}</${tag}>`;

  function show() {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.join('').length < 2) { results.hidden = true; topics.hidden = false; return; }
    topics.hidden = true; results.hidden = false;
    if (!data) {
      results.innerHTML = '<p class="res-h">Loading questions…</p>';
      load().then(show, () => { results.innerHTML = '<p class="res-h">The questions could not be loaded. Check your connection and type again.</p>'; });
      return;
    }
    const hit = data.q.filter(q => words.every(w => q.s.includes(w)));
    const head = !hit.length ? 'No question found. Try another word, in Marathi or English.'
      : `${hit.length} question${hit.length > 1 ? 's' : ''} found${hit.length > MAX ? `, showing the newest ${MAX}` : ''}`;
    results.innerHTML = `<p class="res-h">${head}</p>` + hit.slice(0, MAX).map(q => {
      const om = q[7] || q[6], t = data.t[q[2]];
      return `<article class="q" data-a="${q[3]}"><div class="q-meta"><span class="badge badge-blue">${q[1].replace('&', '&amp;')}</span><span class="q-src">Q. ${q[0].split('-')[1]} · <a href="pyq/${t[2]}.html#${q[0]}">${t[0]}</a></span></div>
        <div class="q-text">${both(q[4], q[5], 'div')}</div>
        <div class="opts">${q[6].map((o, i) => `<button type="button" class="opt" data-i="${i + 1}"><b>${i + 1}</b><span>${both(o, om[i], 'span')}</span></button>`).join('')}</div>
        <details><summary>उत्तर पहा / Show answer</summary><p class="ans"><strong>✅ Answer: (${q[3]})</strong> ${both(q[6][q[3] - 1], om[q[3] - 1], 'span')}</p><p><a href="pyq/${t[2]}.html#${q[0]}">विषयाच्या पानावर पहा / Open on the topic page</a></p></details></article>`;
    }).join('');
  }
  input.addEventListener('focus', () => load().catch(() => {}), { once: true });
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(show, 200); });
  const asked = new URLSearchParams(location.search).get('q');
  if (asked) input.value = asked;
  if (input.value) show();
})();
