/* ===== Theme Toggle ===== */
(function () {
  let saved = 'light';
  try { saved = localStorage.getItem('sp-theme') || saved; } catch (e) { /* storage blocked */ }
  document.documentElement.setAttribute('data-theme', saved);
})();

function initTheme() {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('sp-theme', next); } catch (e) { /* storage blocked */ }
  });
}

/* ===== Mobile Menu ===== */
function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (!hamburger || !mobileMenu) return;
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
  });
  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileMenu.classList.remove('open');
    });
  });
  document.addEventListener('click', (e) => {
    if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
      hamburger.classList.remove('open');
      mobileMenu.classList.remove('open');
    }
  });
}

/* ===== Active Nav Link ===== */
function initActiveNav() {
  let page = location.pathname.split('/').pop() || 'index.html';
  if (!page.includes('.')) page += '.html'; // some hosts leave .html out of the address
  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === page || (page === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
}

/* ===== MCQ Engine ===== */
const MCQ_DATA = {
  all: [
    // Light
    { id: 1, topic: 'Light', year: null, q: 'Which phenomenon causes the sky to appear blue?', opts: ['Reflection', 'Refraction', 'Scattering', 'Diffraction'], ans: 2, exp: 'Rayleigh scattering causes shorter blue wavelengths to scatter more in all directions, making the sky appear blue.' },
    { id: 2, topic: 'Light', year: null, q: 'The speed of light in vacuum is approximately:', opts: ['3×10⁶ m/s', '3×10⁸ m/s', '3×10¹⁰ m/s', '3×10⁴ m/s'], ans: 1, exp: 'The speed of light in vacuum is approximately 3×10⁸ m/s (299,792,458 m/s exactly).' },
    { id: 3, topic: 'Light', year: null, q: 'Which type of lens is used to correct myopia?', opts: ['Convex lens', 'Concave lens', 'Bifocal lens', 'Cylindrical lens'], ans: 1, exp: 'A concave (diverging) lens is used to correct myopia (nearsightedness) by diverging light before it enters the eye.' },
    { id: 4, topic: 'Light', year: null, q: 'Total internal reflection occurs when light travels from:', opts: ['Rare to dense medium', 'Dense to rare medium', 'Air to water', 'Vacuum to glass'], ans: 1, exp: 'Total internal reflection occurs when light moves from a denser to a rarer medium at an angle greater than the critical angle.' },
    // Sound
    { id: 5, topic: 'Sound', year: null, q: 'Sound waves are what type of waves?', opts: ['Transverse waves', 'Longitudinal waves', 'Electromagnetic waves', 'Standing waves'], ans: 1, exp: 'Sound waves are longitudinal mechanical waves — particles vibrate parallel to the direction of wave propagation.' },
    { id: 6, topic: 'Sound', year: null, q: 'The range of human hearing is approximately:', opts: ['20 Hz – 20 kHz', '200 Hz – 200 kHz', '2 Hz – 2 kHz', '20 kHz – 200 kHz'], ans: 0, exp: 'Humans can typically hear frequencies between 20 Hz and 20,000 Hz (20 kHz).' },
    { id: 7, topic: 'Sound', year: null, q: 'Which property of sound determines its loudness?', opts: ['Frequency', 'Wavelength', 'Amplitude', 'Velocity'], ans: 2, exp: 'The amplitude of a sound wave determines its loudness — greater amplitude means louder sound.' },
    // Heat
    { id: 8, topic: 'Heat', year: null, q: 'Heat transfer through vacuum is possible by:', opts: ['Conduction', 'Convection', 'Radiation', 'All of the above'], ans: 2, exp: 'Radiation does not require a medium and can transfer heat through vacuum (e.g., solar radiation reaching Earth).' },
    { id: 9, topic: 'Heat', year: null, q: 'The SI unit of heat is:', opts: ['Calorie', 'Joule', 'Watt', 'Kelvin'], ans: 1, exp: 'The SI unit of heat energy is the joule (J). Calorie is a non-SI unit (1 cal = 4.184 J).' },
    { id: 10, topic: 'Heat', year: null, q: 'Which metal is the best conductor of heat?', opts: ['Copper', 'Iron', 'Silver', 'Aluminium'], ans: 2, exp: 'Silver has the highest thermal conductivity among metals (429 W/m·K), making it the best conductor of heat.' },
    // Electricity
    { id: 11, topic: 'Electricity', year: null, q: 'Ohm\'s Law states that current is:', opts: ['I = V/R', 'I = V×R', 'I = R/V', 'I = V+R'], ans: 0, exp: 'Ohm\'s Law: V = IR, so current I = V/R, where V is voltage (volts) and R is resistance (ohms).' },
    { id: 12, topic: 'Electricity', year: null, q: 'The SI unit of electric resistance is:', opts: ['Ampere', 'Volt', 'Ohm', 'Watt'], ans: 2, exp: 'The SI unit of electrical resistance is the ohm (Ω), named after Georg Ohm.' },
    { id: 13, topic: 'Electricity', year: null, q: 'In a parallel circuit, the voltage across each component is:', opts: ['Different', 'Same', 'Zero', 'Additive'], ans: 1, exp: 'In a parallel circuit, all components share the same voltage across their terminals.' },
    // Plant Classification
    { id: 14, topic: 'Plant Classification', year: null, q: 'Plants that bear seeds inside fruits are called:', opts: ['Gymnosperms', 'Angiosperms', 'Pteridophytes', 'Bryophytes'], ans: 1, exp: 'Angiosperms (flowering plants) bear seeds enclosed within fruits, unlike gymnosperms which have naked seeds.' },
    { id: 15, topic: 'Plant Classification', year: null, q: 'Which group of plants is called "Amphibians of the plant kingdom"?', opts: ['Algae', 'Fungi', 'Bryophytes', 'Pteridophytes'], ans: 2, exp: 'Bryophytes (mosses, liverworts, hornworts) are called plant kingdom amphibians as they need water for reproduction but live on land.' },
    { id: 16, topic: 'Plant Classification', year: null, q: 'Ferns belong to which plant group?', opts: ['Bryophytes', 'Gymnosperms', 'Angiosperms', 'Pteridophytes'], ans: 3, exp: 'Ferns belong to Pteridophyta — vascular plants that reproduce via spores and lack seeds or flowers.' },
    // Animal Classification
    { id: 17, topic: 'Animal Classification', year: null, q: 'Which phylum do insects belong to?', opts: ['Mollusca', 'Annelida', 'Arthropoda', 'Echinodermata'], ans: 2, exp: 'Insects belong to Phylum Arthropoda, characterized by exoskeletons, segmented bodies, and jointed appendages.' },
    { id: 18, topic: 'Animal Classification', year: null, q: 'Dolphins are classified as:', opts: ['Fish', 'Reptiles', 'Amphibians', 'Mammals'], ans: 3, exp: 'Dolphins are mammals (Order Cetacea) — they are warm-blooded, breathe air, give birth to live young, and nurse with milk.' },
    { id: 19, topic: 'Animal Classification', year: null, q: 'Which is the largest phylum in the animal kingdom?', opts: ['Chordata', 'Arthropoda', 'Mollusca', 'Annelida'], ans: 1, exp: 'Arthropoda is the largest phylum with over 1 million described species including insects, spiders, and crustaceans.' },
    // Plant Diseases
    { id: 20, topic: 'Plant Diseases', year: null, q: 'Rice blast disease is caused by:', opts: ['Bacteria', 'Virus', 'Fungus', 'Nematode'], ans: 2, exp: 'Rice blast is caused by the fungus Magnaporthe oryzae, one of the most destructive rice diseases worldwide.' },
    { id: 21, topic: 'Plant Diseases', year: null, q: 'Tobacco mosaic virus (TMV) affects which crop?', opts: ['Rice', 'Wheat', 'Tobacco', 'Sugarcane'], ans: 2, exp: 'TMV primarily infects tobacco plants, causing mosaic-like discoloration of leaves. It was the first virus ever discovered.' },
    // Human Body Systems
    { id: 22, topic: 'Human Body', year: null, q: 'The largest organ of the human body is:', opts: ['Liver', 'Lung', 'Skin', 'Brain'], ans: 2, exp: 'The skin is the largest organ by area and weight, covering approximately 2 square meters in an average adult.' },
    { id: 23, topic: 'Human Body', year: null, q: 'Which blood group is called the "Universal Donor"?', opts: ['A', 'B', 'AB', 'O'], ans: 3, exp: 'Blood group O negative (O−) is called the universal donor as its red blood cells can be given to any blood type in emergencies.' },
    { id: 24, topic: 'Human Body', year: null, q: 'The number of bones in the adult human body is:', opts: ['206', '213', '186', '225'], ans: 0, exp: 'An adult human has 206 bones. Babies are born with about 270-300 bones that fuse as they grow.' },
    // Nutrition
    { id: 25, topic: 'Nutrition', year: null, q: 'Vitamin C deficiency causes which disease?', opts: ['Rickets', 'Scurvy', 'Night blindness', 'Pellagra'], ans: 1, exp: 'Vitamin C (ascorbic acid) deficiency causes scurvy, characterized by bleeding gums, fatigue, and skin problems.' },
    { id: 26, topic: 'Nutrition', year: null, q: 'Which vitamin is synthesized by the human body on exposure to sunlight?', opts: ['Vitamin A', 'Vitamin B', 'Vitamin C', 'Vitamin D'], ans: 3, exp: 'Vitamin D (calciferol) is synthesized in the skin when exposed to ultraviolet B (UVB) rays from sunlight.' },
    { id: 27, topic: 'Nutrition', year: null, q: 'Proteins are made up of:', opts: ['Fatty acids', 'Amino acids', 'Nucleotides', 'Monosaccharides'], ans: 1, exp: 'Proteins are polymers composed of amino acid monomers linked by peptide bonds. There are 20 standard amino acids.' },
    { id: 28, topic: 'Nutrition', year: null, q: 'Which mineral is essential for the formation of haemoglobin?', opts: ['Calcium', 'Iodine', 'Iron', 'Zinc'], ans: 2, exp: 'Iron is essential for haemoglobin synthesis. It forms the heme group that binds to oxygen in red blood cells.' },
  ]
};

let quizState = {
  questions: [],
  current: 0,
  score: 0,
  answered: false,
  total: 10,
  filter: 'all'
};

function initMCQ() {
  if (!document.getElementById('mcq-section')) return;

  const topicFilter = document.getElementById('topicFilter');
  const startBtn = document.getElementById('startQuiz');
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');
  const restartBtn = document.getElementById('restartBtn');

  if (topicFilter) {
    topicFilter.addEventListener('change', () => {
      quizState.filter = topicFilter.value;
    });
  }

  if (startBtn) startBtn.addEventListener('click', startQuiz);
  if (nextBtn) nextBtn.addEventListener('click', nextQuestion);
  if (submitBtn) submitBtn.addEventListener('click', submitQuiz);
  if (restartBtn) restartBtn.addEventListener('click', restartQuiz);
}

function startQuiz() {
  const setup = document.getElementById('quiz-setup');
  const quiz = document.getElementById('quiz-area');
  const results = document.getElementById('quiz-results');

  let pool = MCQ_DATA.all;
  if (quizState.filter !== 'all') {
    pool = pool.filter(q => q.topic.toLowerCase().includes(quizState.filter.toLowerCase()));
  }

  quizState.questions = shuffle(pool).slice(0, Math.min(quizState.total, pool.length));
  quizState.current = 0;
  quizState.score = 0;
  quizState.answered = false;

  if (setup) setup.style.display = 'none';
  if (results) results.classList.remove('show');
  if (quiz) quiz.style.display = 'block';

  renderQuestion();
}

function renderQuestion() {
  const q = quizState.questions[quizState.current];
  if (!q) return;

  document.getElementById('qCounter').textContent = `Question ${quizState.current + 1} of ${quizState.questions.length}`;
  document.getElementById('qText').textContent = q.q;
  document.getElementById('qTopic').textContent = q.topic;

  const optList = document.getElementById('optionsList');
  optList.innerHTML = q.opts.map((opt, i) => `
    <button type="button" class="option" data-index="${i}" onclick="selectOption(${i})">
      <b class="option-label">${String.fromCharCode(65+i)}</b>
      <span>${opt}</span>
    </button>
  `).join('');

  const exp = document.getElementById('explanation');
  if (exp) { exp.textContent = ''; exp.classList.remove('show'); }

  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');
  if (nextBtn) nextBtn.style.display = 'none';
  if (submitBtn) submitBtn.style.display = 'none';

  quizState.answered = false;
  updateProgress();
}

function selectOption(index) {
  if (quizState.answered) return;
  quizState.answered = true;

  const q = quizState.questions[quizState.current];
  const options = document.querySelectorAll('.option');

  options.forEach((opt, i) => {
    if (i === q.ans) opt.classList.add('correct');
    else if (i === index && index !== q.ans) opt.classList.add('wrong');
    if (i === index) opt.classList.add('selected');
  });

  if (index === q.ans) { quizState.score++; sparks(options[index]); }

  const exp = document.getElementById('explanation');
  if (exp) { exp.textContent = q.exp; exp.classList.add('show'); }

  const isLast = quizState.current === quizState.questions.length - 1;
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');
  if (isLast) { if (submitBtn) submitBtn.style.display = 'flex'; }
  else { if (nextBtn) nextBtn.style.display = 'flex'; }
}

function nextQuestion() {
  quizState.current++;
  renderQuestion();
}

function submitQuiz() {
  const quiz = document.getElementById('quiz-area');
  const results = document.getElementById('quiz-results');
  if (quiz) quiz.style.display = 'none';
  if (results) results.classList.add('show');

  const total = quizState.questions.length;
  const score = quizState.score;
  const pct = Math.round((score / total) * 100);

  document.getElementById('finalScore').textContent = `${score}/${total}`;
  document.getElementById('finalPct').textContent = `${pct}%`;

  let msg = '';
  if (pct >= 80) msg = 'Excellent! You\'re well prepared!';
  else if (pct >= 60) msg = 'Good effort! Keep practicing!';
  else if (pct >= 40) msg = 'Keep studying — you\'ll improve!';
  else msg = 'Don\'t give up! Revision is key!';
  document.getElementById('scoreMsg').textContent = msg;
}

function restartQuiz() {
  const setup = document.getElementById('quiz-setup');
  const quiz = document.getElementById('quiz-area');
  const results = document.getElementById('quiz-results');
  if (setup) setup.style.display = 'block';
  if (quiz) quiz.style.display = 'none';
  if (results) results.classList.remove('show');
}

function updateProgress() {
  const bar = document.getElementById('quizProgress');
  if (bar) {
    const pct = ((quizState.current) / quizState.questions.length) * 100;
    bar.style.width = pct + '%';
  }
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ===== PYQ Filter ===== */
function initPYQ() {
  if (!document.querySelector('.pyq-filters')) return;

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyFilters();
    });
  });

  const search = document.getElementById('pyqSearch');
  if (search) search.addEventListener('input', applyFilters);

  function applyFilters() {
    const filter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    const text = (search?.value || '').trim().toLowerCase();
    document.querySelectorAll('.pyq-item').forEach(item => {
      const match = (filter === 'all' || item.dataset.topic === filter) &&
        item.textContent.toLowerCase().includes(text);
      item.style.display = match ? '' : 'none';
    });
  }

  document.querySelectorAll('.pyq-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.nextElementSibling;
      if (ans) {
        const showing = ans.classList.contains('show');
        ans.classList.toggle('show');
        btn.closest('.pyq-item').classList.toggle('revealed', !showing);
        btn.textContent = showing ? 'Show answer' : 'Hide answer';
      }
    });
  });
}

/* ===== Search ===== */
function initSearch() {
  const input = document.getElementById('topicSearch');
  if (!input) return;
  input.addEventListener('input', () => {
    const val = input.value.toLowerCase();
    document.querySelectorAll('.topic-card').forEach(card => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(val) ? '' : 'none';
    });
  });
}

/* ===== Tab Switcher ===== */
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.closest('.tab-list');
      group.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.style.display = panel.id === target ? '' : 'none';
      });
    });
  });
}

/* ===== The 3D objects (js/lab.js calls startLab once it has loaded; until then, and without 3D, the pictures in img/lab are shown) ===== */
function startLab() {
  const cv = document.getElementById('lab'), lab = window.Lab && Lab(cv);
  if (!lab) { cv.remove(); return; }
  document.documentElement.classList.add('lab-on');
  // Topic cards: the object of the card under the pointer comes alive, or the one in the middle of a phone screen
  const cards = [...document.querySelectorAll('[data-live]')].map(o => [o.closest('.t-card, li'), o]); let at = null;
  if (!cards.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const wake = o => { if (at === o) return; if (at) at.classList.remove('live'); at = o; if (o) { o.classList.add('live'); lab.kick(); } };
  if (matchMedia('(hover: hover)').matches) cards.forEach(([c, o]) => { c.addEventListener('pointerenter', () => wake(o)); c.addEventListener('pointerleave', () => wake(null)); c.addEventListener('focusin', () => wake(o)); });
  else { const io = new IntersectionObserver(es => es.forEach(e => { const o = e.target.querySelector('[data-live]'); if (e.isIntersecting) wake(o); else if (at === o) wake(null); }), { rootMargin: '-45% 0px -50% 0px' }); cards.forEach(([c]) => io.observe(c)); }
}

/* ===== A small burst of particles around a right answer ===== */
function sparks(el) {
  if (!el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect(), box = document.createElement('div');
  box.className = 'sparks'; box.setAttribute('aria-hidden', 'true'); document.body.append(box);
  for (let i = 0; i < 46; i++) {
    const d = document.createElement('i'), a = Math.random() * 6.283, v = 50 + Math.random() * 130, x = r.left + Math.random() * r.width, y = r.top + r.height / 2, z = 4 + Math.random() * 7;
    d.style.cssText = `left:${x}px;top:${y}px;width:${z}px;height:${z}px;background:${['#ffd21f', '#1238c9', '#0d8f4f', '#00a0ad'][i % 4]}`; box.append(d);
    d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v}px) scale(.2)`, opacity: 0 }], { duration: 650 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' });
  }
  setTimeout(() => box.remove(), 1250);
}

/* ===== The revision batch: goes after the exam day (Indian time), and the app box takes its place ===== */
function initOffer() {
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  document.querySelectorAll('.offer-ad').forEach(ad => {
    if (today <= ad.dataset.until) return;
    if (ad.nextElementSibling?.matches('.pyq-cta[hidden]')) ad.nextElementSibling.hidden = false;
    ad.remove();
  });
}

/* ===== Visitor counts in the footer (Abacus, a free counter; README, Visitor counts) =====
   Total: each browser is counted once.
   Online now: every browser with the site open on screen adds 1 to a second counter every BEAT ms,
   so the rise of that counter over the last BEAT ms is the number of browsers on the site.
   Only the real site adds to the counters. If the service does not answer, nothing is shown. */
function initVisitors() {
  const API = 'https://abacus.jasoncameron.dev', SPACE = 'scienceprecall.in', BEAT = 20000;
  const foot = document.querySelector('.footer-bottom');
  if (!foot || !window.EventSource) return;
  const box = document.createElement('div');
  box.className = 'visitors';
  box.hidden = true;
  box.innerHTML = '<p><b></b> <span><span lang="mr">एकूण भेट देणारे</span> <span>Total visitors</span></span></p>'
    + '<p class="now"><b></b> <span><span lang="mr">आत्ता ऑनलाइन</span> <span>Online now</span></span></p>';
  foot.before(box);
  const [total, now] = box.children;
  const show = (el, n) => { el.firstElementChild.textContent = typeof n === 'number' ? n.toLocaleString('en-IN') : n; };

  // storage can be blocked: then this browser is not counted, as it would count again on every page
  let store = null;
  try { localStorage.setItem('sp-t', '1'); localStorage.removeItem('sp-t'); store = localStorage; } catch (e) { /* blocked */ }
  const counts = store && location.hostname === SPACE && !navigator.webdriver;
  const hit = (key, mark, value) => {
    const old = store.getItem(mark);
    store.setItem(mark, value);
    return fetch(`${API}/hit/${SPACE}/${key}`).then(r => { if (!r.ok) throw new Error(r.status); })
      .catch(() => { if (old === null) store.removeItem(mark); else store.setItem(mark, old); });
  };

  /* the counter's values over time, kept from page to page so the count need not start again */
  let seen = [];
  try {
    const kept = JSON.parse(sessionStorage.getItem('sp-seen'));
    if (kept && Date.now() - kept.at < 8000) seen = kept.seen;
  } catch (e) { /* blocked or empty */ }
  const keep = () => {
    if (seen.length) try { sessionStorage.setItem('sp-seen', JSON.stringify({ at: Date.now(), seen })); } catch (e) { /* blocked */ }
  };
  const online = () => {
    if (!seen.length) { now.hidden = true; return; }
    const from = Date.now() - BEAT;
    while (seen.length > 1 && seen[1][0] <= from) seen.shift();
    now.hidden = false;
    if (seen[0][0] > from) show(now, '…');                                  // still counting
    else show(now, Math.max(seen[seen.length - 1][1] - seen[0][1], counts ? 1 : 0));
  };

  /* one open connection per counter, and none while the tab is in the background */
  const streams = {
    visitors: { on: n => { box.hidden = false; show(total, n); }, off() {} },
    beats: { on: n => { seen.push([Date.now(), n]); online(); }, off() { seen = []; online(); } },
  };
  const open = key => {
    const s = streams[key];
    if (s.es || s.fails > 2) return;
    s.es = new EventSource(`${API}/stream/${SPACE}/${key}`);
    s.es.onmessage = e => { s.fails = 0; try { const n = JSON.parse(e.data).value; if (n > 0) s.on(n); } catch (err) { /* not a number */ } };
    s.es.onerror = () => { s.fails = (s.fails || 0) + 1; s.off(); if (s.fails > 2) { s.es.close(); s.es = null; } };
  };
  const beat = () => {
    if (counts && !document.hidden && Math.abs(Date.now() - store.getItem('sp-beat')) >= BEAT) hit('beats', 'sp-beat', Date.now());
  };
  const start = () => { Object.keys(streams).forEach(open); beat(); };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return start();
    Object.values(streams).forEach(s => { if (s.es) { s.es.close(); s.es = null; } s.off(); });
  });
  setInterval(() => { if (!document.hidden) { beat(); online(); keep(); } }, 1000);
  if (counts && !store.getItem('sp-counted')) hit('visitors', 'sp-counted', '1');
  if (!document.hidden) start();
}

/* ===== Login, the first thing a visitor sees (README, Login) =====
   sheet: web address of the Apps Script in tools/login/Code.gs, which writes each login to Akash's Google Sheet.
   google: OAuth client ID for "Continue with Google". Empty: only the mobile number is asked.
   With sheet empty the login is off and the site opens as before. */
const LOGIN = { sheet: '', google: '' };

function initLogin() {
  if (!LOGIN.sheet) return;
  const KEY = 'sp-user';
  let store = null, user = null;
  try { localStorage.setItem('sp-t', '1'); localStorage.removeItem('sp-t'); store = localStorage; } catch (e) { /* blocked */ }
  if (!store) return; // the login could not be remembered and would come back on every page
  try { user = JSON.parse(store.getItem(KEY)); } catch (e) { /* not ours */ }

  /* Sent once. If the sheet does not answer, the student still gets in and it is sent again on the next page. */
  const send = () => {
    if (!user || user.sent) return;
    const sending = user;
    fetch(LOGIN.sheet, { method: 'POST', body: JSON.stringify({ mobile: user.mobile, token: user.token, page: location.pathname }) })
      .then(r => r.json()).then(a => {
        if (user !== sending) return; // logged out meanwhile
        if (a.ok || a.final) { user.sent = true; delete user.token; store.setItem(KEY, JSON.stringify(user)); }
      }).catch(() => { /* next page */ });
  };

  const foot = document.querySelector('.footer-bottom');
  const line = document.createElement('p');
  line.className = 'login-as';
  line.innerHTML = '<span></span> <button type="button"><span lang="mr">बाहेर पडा</span> <span>Log out</span></button>';
  line.lastElementChild.addEventListener('click', () => { user = null; store.removeItem(KEY); line.remove(); ask(); });
  const enter = u => {
    user = u;
    store.setItem(KEY, JSON.stringify(user));
    welcome();
    send();
  };
  const welcome = () => {
    line.firstElementChild.textContent = user.mobile ? `+91 ${user.mobile.slice(0, 2)}••••••${user.mobile.slice(-2)}` : user.name;
    if (foot) foot.before(line);
  };

  const ask = () => {
    const box = document.createElement('dialog');
    box.className = 'login';
    box.setAttribute('aria-labelledby', 'loginTitle');
    box.innerHTML = `<div class="login-in">
      <div class="login-hi"><h2 id="loginTitle" lang="mr">नमस्कार</h2>
        <p><span lang="mr">MPSC सामान्य विज्ञान, मोफत</span> <span>MPSC General Science, free</span></p>
        <img src="${document.body.dataset.up || ''}img/lab/atom.webp" alt="" width="900" height="900" /></div>
      <form novalidate>
        <label for="loginMobile"><span lang="mr">तुमचा मोबाईल नंबर</span> <span>Your mobile number</span></label>
        <div class="login-no"><b>+91</b><input id="loginMobile" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="16" aria-describedby="loginErr" required /></div>
        <p class="login-err" id="loginErr" role="alert"></p>
        <button class="btn btn-sun btn-lg"><span lang="mr">सुरू करा</span> <span>Start</span></button>
        <div class="login-g" hidden><p><span lang="mr">किंवा</span> <span>or</span></p><div></div></div>
        <small><span lang="mr">कोण अभ्यास करत आहे हे कळावे म्हणून Science PreCall तुमचा नंबर किंवा Gmail जतन करते. तो या साइटवर इतर कोणालाही दिसत नाही.</span> <span>Science PreCall saves your number or Gmail to know who is studying here. No other visitor can see it.</span></small>
      </form></div>`;
    const input = box.querySelector('input'), err = box.querySelector('.login-err');
    const done = u => { enter(u); box.close(); };
    box.addEventListener('cancel', e => e.preventDefault());
    box.addEventListener('close', () => { if (user) box.remove(); else box.showModal(); }); // a second Esc closes it in some browsers
    input.addEventListener('input', () => { err.textContent = ''; input.removeAttribute('aria-invalid'); });
    box.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const mobile = input.value.replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/\D/g, '').replace(/^(0091|91|0)(?=\d{10}$)/, '');
      if (/^[6-9]\d{9}$/.test(mobile)) return done({ mobile });
      err.innerHTML = '<span lang="mr">10 अंकी मोबाईल नंबर लिहा.</span> <span>Enter a 10-digit mobile number.</span>';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    });
    document.body.append(box);
    box.showModal();

    // Google refuses to sign anyone in inside the Instagram and Facebook apps, so the button is not shown there
    if (!LOGIN.google || /Instagram|FBAN|FBAV|; wv\)/.test(navigator.userAgent)) return;
    const ready = () => {
      const g = box.querySelector('.login-g');
      google.accounts.id.initialize({ client_id: LOGIN.google, callback: r => {
        const part = r.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const who = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), c => c.charCodeAt(0))));
        done({ name: who.name || who.email, token: r.credential });
      } });
      g.hidden = false;
      google.accounts.id.renderButton(g.lastElementChild, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(400, Math.floor(g.clientWidth)) });
    };
    if (window.google?.accounts) return ready();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = ready;
    document.head.append(s);
  };

  if (user && (user.mobile || user.name)) { welcome(); send(); } else ask();
}

/* ===== Init All ===== */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLogin();
  initOffer();
  initMobileMenu();
  initActiveNav();
  initMCQ();
  initPYQ();
  initSearch();
  initTabs();
  initVisitors();
});
