/* Makes the site work as an app and without internet. README, "The app".
   Pages, styles and scripts: always the newest from the internet; the kept copy only when there is none (or after 5 s).
   Pictures and fonts: the kept copy first. Question paper PDFs and other sites are never kept. */
const KEEP = 'sp-1';
const CORE = ['index.html', 'topics.html', 'pyq.html', 'pyq-bank.html', 'practice-mcq.html', 'snake.html', 'original-papers.html', 'about-mentor.html', 'privacy.html', 'offline.html',
  'css/style.css', 'css/rooms.css', 'css/pyq.css', 'css/home.css', 'css/about.css', 'css/papers.css', 'css/snake.css',
  'js/main.js', 'js/pyq.js', 'js/home.js', 'js/snake.js', 'js/lab.js', 'data/snake.json', 'img/watermark.svg'];

addEventListener('install', e => {
  skipWaiting();
  e.waitUntil(caches.open(KEEP).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'no-cache' })))));
});
addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sp-') && k !== KEEP).map(k => caches.delete(k)))).then(() => clients.claim())));

const key = url => { const u = new URL(url); if (u.origin === location.origin) { u.search = ''; if (u.pathname.endsWith('/')) u.pathname += 'index.html'; } u.hash = ''; return u.href; };
const put = async (req, res) => { if (res.status === 200 || res.type === 'opaque') await (await caches.open(KEEP)).put(key(req.url), res); };
const kept = req => caches.open(KEEP).then(c => c.match(key(req.url)));

async function newest(e) {
  const net = fetch(e.request).then(res => { e.waitUntil(put(e.request, res.clone())); return res; });
  net.catch(() => {});
  const slow = new Promise(r => setTimeout(r, 5000)).then(() => kept(e.request)).then(r => r || net);
  try { return await Promise.race([net, slow]); } catch (err) {
    const old = await kept(e.request) || (e.request.mode === 'navigate' && await caches.match(new URL('offline.html', location).href));
    return old || Response.error();
  }
}
async function first(e) {
  const old = await kept(e.request);
  if (old) return old;
  const res = await fetch(e.request);
  e.waitUntil(put(e.request, res.clone()));
  return res;
}

addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(first(e));
  if (u.origin !== location.origin || u.pathname.endsWith('.pdf')) return;
  e.respondWith(/\.(webp|png|jpe?g|svg)$/.test(u.pathname) ? first(e) : newest(e));
});

/* The app asks for this once a day: keep every topic page (notes, PYQs, practice), about 1.5 MB to download */
addEventListener('message', e => {
  if (e.data !== 'keep-topics') return;
  e.waitUntil((async () => {
    const list = new Set();
    for (const page of ['topics.html', 'pyq.html', 'practice-mcq.html']) {
      const res = await fetch(page);
      for (const m of (await res.text()).matchAll(/href="((?:notes|pyq|practice)\/[\w-]+\.html)"/g)) list.add(m[1]);
    }
    for (const u of list) { const req = new Request(u); await put(req, await fetch(req)); }
    e.source.postMessage('topics-kept');
  })().catch(() => {}));
});
