#!/usr/bin/env python3
"""Builds the topic-wise PYQ pages. Run from the repository root:  python3 tools/build_pyqs.py

Input:  tools/pyq-source/*.txt, five lines per question:
          #CODE-number|topic 1-24|answer 1-4
          English question
          Marathi question
          English options, separated by |
          Marathi options, separated by |   (or a single = when same as English)
        <br> <b> <i> <sup> <sub> are allowed in the text. [fig:name] shows pyq/img/name.svg.
        tools/explanations/NN.txt (NN = topic), seven lines per PYQ: #CODE-number, then
          concept English, concept Marathi, comparison (Term (मराठी): fact | fact || next term ...),
          exam trap English, exam trap Marathi, three FYQ points (English | Marathi || ...)
        tools/practice-source/NN.txt, our own practice questions: the five question lines (ids PNN-1...)
          followed by the same six explanation lines
        tools/notes-source/NN.html (optional), the study notes of topic NN as an HTML fragment, taken from the
          book "Science PreCall General Science, Volume 1". Its figures are in notes/img/. No file = no Notes button.
Output: topics.html, notes/NN-*.html, practice/NN-*.html and pyq/NN-*.html, data/pyqs.json (used by the search box). Do not edit these by hand.
"""
import unicodedata, glob, html, json, os, re, sys, urllib.parse

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))

TOPICS = [
 (1,'physics','Motion, force and energy','गती, बल आणि ऊर्जा'),
 (2,'physics','Sound','ध्वनी'),
 (3,'physics','Light and the eye','प्रकाश आणि डोळा'),
 (4,'physics','Heat','उष्णता'),
 (5,'physics','Electricity and magnetism','विद्युत आणि चुंबकत्व'),
 (6,'physics','Radiation and nuclear energy','किरणोत्सर्ग आणि अणुऊर्जा'),
 (7,'chemistry','Structure of the atom','अणूची रचना'),
 (8,'chemistry','Periodic table and bonding','आवर्तसारणी आणि बंध'),
 (9,'chemistry','Metals, ores and alloys','धातू, धातुके आणि संमिश्रे'),
 (10,'chemistry','Acids, bases, salts and water','आम्ल, आम्लारी, क्षार आणि पाणी'),
 (11,'chemistry','Carbon and everyday chemistry','कार्बन आणि दैनंदिन रसायनशास्त्र'),
 (12,'zoology','Animals without a backbone','अपृष्ठवंशीय प्राणी'),
 (13,'zoology','Fish, amphibians and reptiles','मासे, उभयचर आणि सरीसृप'),
 (14,'zoology','Birds and mammals','पक्षी आणि सस्तन प्राणी'),
 (15,'zoology','Blood, heart, glands and nerves','रक्त, हृदय, ग्रंथी आणि मज्जासंस्था'),
 (16,'zoology','Digestion, excretion and the cell','पचन, उत्सर्जन आणि पेशी'),
 (17,'botany','Plant groups and classification','वनस्पतींचे गट आणि वर्गीकरण'),
 (18,'botany','Plant parts, food and hormones','वनस्पतीचे भाग, अन्न आणि संप्रेरके'),
 (19,'botany','Soil, nutrients and biofertilisers','माती, पोषकद्रव्ये आणि जैविक खते'),
 (20,'botany','Crop diseases and pests','पिकांचे रोग आणि कीड'),
 (21,'health','Vitamins and nutrition','जीवनसत्त्वे आणि पोषण'),
 (22,'health','Diseases and how they spread','रोग आणि त्यांचा प्रसार'),
 (23,'health','Vaccines and public health','लसी आणि सार्वजनिक आरोग्य'),
 (24,'health','Environment and ecology','पर्यावरण आणि परिसंस्था'),
]
SUBJECTS = [('physics','Physics','भौतिकशास्त्र'),('chemistry','Chemistry','रसायनशास्त्र'),
            ('zoology','Zoology','प्राणीशास्त्र'),('botany','Botany','वनस्पतीशास्त्र'),
            ('health','Health and environment','आरोग्य आणि पर्यावरण')]
# the 3D object (tools/lab) and the giant word at the top of each topic's pages
OBJ = 'cradle sound light heat electricity radiation atom table metals flask carbon butterfly fish bird heart cell fern flower soil wheat vitamins virus vaccine earth'.split()
WORD = 'गती ध्वनी प्रकाश उष्णता विद्युत अणुऊर्जा अणू आवर्तसारणी धातू आम्ल कार्बन अपृष्ठवंशीय मासे पक्षी हृदय पेशी वनस्पती फूल माती पिके जीवनसत्त्वे रोग लस पर्यावरण'.split()
# the 3D object (js/lab.js) of each subject on the home page
OBJECTS = {'physics': 'cradle', 'chemistry': 'flask', 'zoology': 'butterfly', 'botany': 'flower', 'health': 'virus'}
# real questions shown on the home page
LIVE = ['C25-69', 'C21-72', 'R24-58', 'C22-84', 'C24-79']
# code -> (exam name, filter group)
CODES = {'R':('Rajyaseva (State Service) Prelims','raj'),'MB':('Group B Mains','mains'),'MC':('Group C Mains','mains'),
         'C':('Group C Prelims','c'),'B':('Group B Prelims','b'),'S':('STI Prelims','b'),'I':('PSI Prelims','b'),'A':('ASO Prelims','b')}
GROUPS = [('all','All','सर्व'),('raj','Rajyaseva','राज्यसेवा'),('b','Group B, PSI, STI, ASO','गट ब, PSI, STI, ASO'),
          ('c','Group C','गट क'),('mains','Mains','मुख्य परीक्षा')]

def exam(code):
    p, y = re.fullmatch(r'([A-Z]+)(\d\d)', code).groups()
    name, g = CODES[p]
    if p == 'A' and int(y) <= 14: name = 'Assistant Prelims'
    if code == 'B23': name = 'Group B & C Combined Prelims'
    return f'{name} 20{y}', g, 2000 + int(y)

def obj(kind, up='', attr=''):
    lazy = ' loading="lazy"' if attr else ''
    return f'<div class="obj" data-obj="{kind}"{" data-live" if attr == "card" else ""}><img src="{up}img/lab/{kind}.webp" alt="" width="600" height="600"{lazy} /></div>'

def width(word):
    """How wide a giant word is, in em, so that css/rooms.css can fit it to the screen."""
    w = 0
    for i, c in enumerate(word):
        k = unicodedata.category(c)
        if k == 'Mn': continue
        w += .3 if k == 'Mc' else .36 if word[i + 1:i + 2] == '्' else .64 if 'ऀ' <= c <= 'ॿ' else .6
    return round(w + .15, 2)

def top(word, title, text, kind, crumbs, up='', cls='', end=''):
    """The coloured top of a page: a giant word, the title, a 3D object, and links or tools."""
    home = f'<a href="{up}index.html">Home</a><span>›</span>'
    return f'''  <section class="room top {cls}">
    <div class="in">
      <div class="breadcrumb">{home}{crumbs}</div>
      <h1><span class="mega" lang="mr" style="--w:{width(word)}">{word}</span> <span class="en">{title}</span></h1>
      <p>{text}</p>
      {obj(kind, up)}
{end}    </div>
  </section>
'''

def rooms(by, kind, notes=()):
    """One room per subject with a card for each topic. kind is topics, pyq or practice."""
    out = ''
    for sid, en, mr in SUBJECTS:
        ts = [t for t in TOPICS if t[1] == sid]; n = sum(len(by[t[0]]) for t in ts)
        say = f'{len(ts)} topics' if kind == 'topics' else f'{n} MPSC questions in {len(ts)} topics' if kind == 'pyq' else f'{n} practice questions in {len(ts)} topics'
        out += f'''  <section class="room subj g-{sid}" data-s="{sid}">
    <div class="in wide">
      <h2><span class="mega fit" lang="mr" style="--w:{width(mr)}">{mr}</span> <span class="en">{en}</span></h2>
      <p>{say}</p>
      <div class="cards" data-n="{len(ts)}">
'''
        for t in ts:
            name = f'<span class="t-name"><strong lang="mr">{t[3]}</strong><span>{t[2]}</span></span>'
            if kind == 'topics':
                link = lambda d, l, c=None: f'<a class="btn btn-sm" href="{d}/{slug(t)}.html"' + (f' data-n="{c}">{l} ({c})' if c else f'>{l}') + '</a>'
                out += (f'        <div class="t-card"><span class="t-num">{t[0]}</span>{obj(OBJ[t[0]-1], "", "card")}{name}<div class="t-links">'
                        + (link('notes', 'Notes') if t[0] in notes else '') + link('pyq', 'PYQs', len(by[t[0]])) + link('practice', 'Practice', len(PRAC[t[0]])) + '</div></div>\n')
            else:
                c = len(by[t[0]])
                out += f'        <a class="t-card" href="{kind}/{slug(t)}.html" data-n="{c}"><span class="t-num">{c}<small>questions</small></span>{obj(OBJ[t[0]-1], "", "card")}{name}</a>\n'
        out += '      </div>\n    </div>\n  </section>\n'
    return out

def slug(t): return f"{t[0]:02d}-" + re.sub(r'[^a-z]+', '-', t[2].lower()).strip('-')

def safe(s):
    """Escape everything except the few formatting tags the source may use."""
    s = html.escape(s.strip(), quote=False).replace('&amp;lt;', '&lt;')
    s = re.sub(r'\[fig:([\w-]+)\]', r'<img class="fig" src="pyq/img/\1.svg" alt="Figure for this question" width="420" height="300" loading="lazy" />', s)
    return re.sub(r'&lt;(/?(?:br|b|i|sup|sub))&gt;', r'<\1>', s)

def points(l): return [safe(x) for x in l.split('||')]

def load_explanations():
    ex = {}
    for f in sorted(glob.glob('tools/explanations/*.txt')):
        L = [l for l in open(f, encoding='utf8').read().split('\n') if l.strip()]
        if len(L) % 7: sys.exit(f'{f}: line count is not a multiple of 7')
        for i in range(0, len(L), 7):
            qid = L[i][1:].strip()
            assert L[i][0] == '#' and qid not in ex, qid
            ex[qid] = [points(l) for l in L[i+1:i+7]]
    return ex

def load_practice():
    ps = []
    for f in sorted(glob.glob('tools/practice-source/*.txt')):
        L = [l for l in open(f, encoding='utf8').read().split('\n') if l.strip()]
        if len(L) % 11: sys.exit(f'{f}: line count is not a multiple of 11')
        for i in range(0, len(L), 11):
            qid, t, a = L[i].lstrip('#').split('|')
            oe = [safe(x) for x in L[i+3].split('|')]
            om = oe if L[i+4].strip() == '=' else [safe(x) for x in L[i+4].split('|')]
            assert L[i][0] == '#' and len(oe) == len(om) == 4 and 1 <= int(a) <= 4, qid
            ps.append(dict(id=qid, c='P', n=int(qid.split('-')[1]), x='Practice', g='p', t=int(t), a=int(a),
                           q=[safe(L[i+1]), safe(L[i+2])], o=[oe, om], e=[points(l) for l in L[i+5:i+11]]))
    assert len({p['id'] for p in ps}) == len(ps), 'duplicate practice id'
    return ps

def explain(q):
    e = q['e']
    if not e: return ''
    oe, om = q['o']; k = q['a'] - 1
    li = lambda xs: '<ul>' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>'
    def term(x):
        t, sep, rest = x.partition(':')
        assert sep and '(' in t, f'{q["id"]}: {x}'
        return f'<b>{t}:</b>{rest}'
    def pair(x):
        en, sep, mr = x.partition(' | ')
        assert sep and ' | ' not in mr, f'{q["id"]}: {x}'
        if en == mr: return en
        return f'<span class="en">{en}</span><span class="sep"> | </span><span class="mr" lang="mr">{mr}</span>'
    sec = lambda c, h, body: f'<section class="ex-{c}"><h3>{h}</h3>{body}</section>'
    two = lambda en, mr: f'<p class="en">{en[0]}</p><p class="mr" lang="mr">{mr[0]}</p>'
    assert len(e[2]) >= 2 and len(e[5]) == 3 and all(len(e[i]) == 1 for i in (0, 1, 3, 4)), q['id']
    return ('<div class="expl">' + sec('why', '💡 Concept | संकल्पना', two(e[0], e[1]))
        + sec('cmp', '📊 Quick comparison | तुलना', li(term(x) for x in e[2]))
        + sec('trap', '⚠️ Exam trap | सापळा', two(e[3], e[4]))
        + sec('fyq', '🔮 FYQ | संभाव्य प्रश्न', li(pair(x) for x in e[5])) + '</div>')

def load():
    qs, seen, EX = [], set(), load_explanations()
    for f in sorted(glob.glob('tools/pyq-source/*.txt')):
        L = [l for l in open(f, encoding='utf8').read().split('\n') if l.strip()]
        if len(L) % 5: sys.exit(f'{f}: line count is not a multiple of 5')
        for i in range(0, len(L), 5):
            qid, t, a = L[i].lstrip('#').split('|')
            en, mr = safe(L[i+1]), safe(L[i+2])
            oe = [safe(x) for x in L[i+3].split('|')]
            om = oe if L[i+4].strip() == '=' else [safe(x) for x in L[i+4].split('|')]
            assert L[i][0] == '#' and qid not in seen, qid
            assert len(oe) == len(om) == 4 and 1 <= int(a) <= 4 and 1 <= int(t) <= 24, qid
            seen.add(qid)
            code, n = qid.split('-')
            name, g, y = exam(code)
            qs.append(dict(e=EX.pop(qid, None), id=qid, c=code, n=int(n), x=name, g=g, y=y, t=int(t), a=int(a), q=[en, mr], o=[oe, om]))
    assert not EX, f'explanations without a question: {list(EX)[:5]}'
    order = {'raj':0,'mains':1,'b':2,'c':3}
    qs.sort(key=lambda q: (-q['y'], order[q['g']], q['c'], q['n']))
    return qs

def both(en, mr, tag='span'):
    return en if en == mr else f'<{tag} class="en">{en}</{tag}><{tag} class="mr" lang="mr">{mr}</{tag}>'

def page(title, desc, body, up, active, own=''):
    """own: the name of a page with its own css/NAME.css and js/NAME.js."""
    nav = [('index.html','Home'),('topics.html','Topics'),('pyq.html','PYQs'),('pyq-bank.html','Question Bank'),
           ('practice-mcq.html','Practice MCQ'),('snake.html','Snake Game'),('original-papers.html','Original Papers'),('about-mentor.html','About Mentor')]
    act = lambda h: ' class="active"' if h == (active if isinstance(active, str) else 'pyq.html' if active else '') else ''
    links = '\n'.join(f'        <a href="{up}{h}"{act(h)}>{n}</a>' for h, n in nav)
    mob = '\n'.join(f'    <a href="{up}{h}"{act(h)}>{n}</a>' for h, n in nav)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <meta name="description" content="{html.escape(desc)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Anek+Devanagari:wght@600;700;800&amp;family=Mukta:wght@400;600;700&amp;display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{up}css/style.css" />
  <link rel="stylesheet" href="{up}css/rooms.css" />
  <link rel="stylesheet" href="{up}css/pyq.css" />{f"""
  <link rel="stylesheet" href="{up}css/{own}.css" />""" if own else ""}
</head>
<body class="page-body lang-both" data-up="{up}">
  <!-- Generated by tools/build_pyqs.py. Edit tools/pyq-source/*.txt and run the script instead of editing this file. -->
  <nav class="navbar">
    <div class="nav-inner">
      <a href="{up}index.html" class="nav-brand">
        <div class="nav-logo">SP</div>
        <div>
          <span class="nav-brand-text">Science PreCall</span>
          <span class="nav-brand-sub">MPSC General Science</span>
        </div>
      </a>
      <div class="nav-links">
{links}
      </div>
      <div class="nav-actions">
        <button class="theme-toggle" id="themeToggle" title="Dark or light" aria-label="Dark or light"></button>
        <button class="hamburger" id="hamburger" aria-label="Menu">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>
  </nav>
  <div class="mobile-menu" id="mobileMenu">
{mob}
  </div>
  <canvas id="lab" aria-hidden="true"></canvas>
{body}
  <footer>
    <div class="container">
      <div class="footer-grid">
        <div>
          <div class="footer-brand">
            <div class="footer-logo">SP</div>
            <span class="footer-brand-name">Science PreCall</span>
          </div>
          <p class="footer-desc">Your dedicated MPSC General Science preparation platform.</p>
        </div>
        <div>
          <h4>Quick Links</h4>
          <ul>
            <li><a href="{up}index.html">Home</a></li>
            <li><a href="{up}pyq.html">Topic-wise PYQs</a></li>
            <li><a href="{up}pyq-bank.html">Question Bank</a></li>
            <li><a href="{up}practice-mcq.html">Practice MCQ</a></li>
            <li><a href="{up}snake.html">Snake Game</a></li>
          </ul>
        </div>
        <div>
          <h4>Resources</h4>
          <ul>
            <li><a href="{up}topics.html">Topics</a></li>
            <li><a href="{up}original-papers.html">Original Papers</a></li>
            <li><a href="{up}about-mentor.html">About Mentor</a></li>
          </ul>
        </div>
        <div>
          <h4>Join Us</h4>
          <ul>
            <li><a href="https://play.google.com/store/apps/details?id=co.rogers.nctku" target="_blank" rel="noopener">STUDY TOGETHER App</a></li>
            <li><a href="https://t.me/sciencePreCall2" target="_blank" rel="noopener">Telegram Channel</a></li>
            <li><a href="https://youtube.com/@scienceprecall" target="_blank" rel="noopener">YouTube Channel</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 Science PreCall. Crafted by Akash Jadhav.</span>
        <span>Questions: MPSC question papers</span>
      </div>
    </div>
  </footer>
  <script src="{up}js/main.js"></script>
  <script src="{up}js/pyq.js"></script>{f"""
  <script src="{up}js/{own}.js"></script>""" if own and os.path.exists(f"js/{own}.js") else ""}
  <script src="{up}js/lab.js" async onload="startLab()"></script>
</body>
</html>
'''

LANG = '''<div class="lang-switch" role="group" aria-label="Question language">
          <button type="button" data-lang="mr">मराठी</button><button type="button" data-lang="en">English</button><button type="button" data-lang="both">Both</button>
        </div>'''
# The offer on sale: tools/offer.json. Set "on" to false to take it off every page. After "until" js/main.js shows the app box instead.
OFFER = json.load(open('tools/offer.json', encoding='utf8'))
BUY = f"https://wa.me/{OFFER['whatsapp']}?text=" + urllib.parse.quote(OFFER['message'].replace('{price}', str(OFFER['price'])))
PRICE = f"₹{OFFER['price']}"

def buy(cls, text=None):
    return f'<a class="btn {cls}" href="{BUY}" target="_blank" rel="noopener">{text or f"Buy on WhatsApp, {PRICE}"}</a>'

def cta(up):
    """The yellow box at the end of every page: the offer while it is on, otherwise the app and Telegram."""
    if not OFFER['on']: return APP_CTA
    return f'''      <div class="pyq-cta offer-ad" data-until="{OFFER['until']}">
        <img src="{up}img/offer/cover.webp" alt="Cover of the One Day revision workbook" width="744" height="1053" loading="lazy" />
        <div><strong lang="mr">परीक्षेआधी एक संपूर्ण उजळणी</strong><p>One Day revision batch for the Group C prelims on 24 January 2027: all class recordings and the 128-page workbook, for <b>{PRICE}</b>.</p>
        <div class="pyq-cta-btns">{buy('btn-primary')}<a class="btn btn-outline-primary" href="{up}revision-batch.html">See what is inside</a></div></div>
      </div>
''' + APP_CTA.replace('class="pyq-cta"', 'class="pyq-cta" hidden')

APP_CTA = '''      <div class="pyq-cta">
        <div><strong>Want the concept behind every answer?</strong><p>Full science courses are in the STUDY TOGETHER app. Daily science quizzes are free on Telegram.</p></div>
        <div class="pyq-cta-btns"><a class="btn btn-primary" href="https://play.google.com/store/apps/details?id=co.rogers.nctku" target="_blank" rel="noopener">Get the app</a>
        <a class="btn btn-outline-primary" href="https://t.me/sciencePreCall2" target="_blank" rel="noopener">Join Telegram</a></div>
      </div>'''

def offer_page():
    """revision-batch.html"""
    if not OFFER['on']:
        if os.path.exists('revision-batch.html'): os.remove('revision-batch.html')
        return
    head = top('उजळणी', 'One Day revision batch', 'Recordings of the full batch and the 128-page workbook, for the MPSC Group C prelims on 24 January 2027.',
               'pencil', '<span>Revision batch</span>', end=f'''      <div class="tools buy">
        <p class="price">{PRICE}</p>
        <div class="hero-actions">{buy('btn-sun btn-lg', 'Buy on WhatsApp')}<a class="btn btn-outline btn-lg" href="files/workbook-sample.pdf" target="_blank" rel="noopener">Read 16 pages free</a></div>
      </div>
''')
    head = head.replace(obj('pencil'), '<div class="cover-pic"><img src="img/offer/cover.webp" alt="Cover of the One Day revision workbook, सामान्य विज्ञान" width="744" height="1053" /></div>')
    shots = ''.join(f'<li><a href="files/workbook-sample.pdf#page={p}" target="_blank" rel="noopener"><img src="img/offer/{f}.webp" alt="Workbook page: {n}" width="744" height="1053" loading="lazy" /></a><strong>{n}</strong><p>{d}</p></li>' for f, p, n, d in (
        ('must-know', 7, 'Must know', 'Key facts with blanks. Fill them in while you watch the class.'),
        ('solve', 8, 'Solve', 'Real MPSC questions with the exam and year, then your score.'),
        ('expected', 10, 'Expected facts', 'What can be asked next around each question.'),
        ('answers', 15, 'Answers and reasons', 'Every answer comes with a short reason.')))
    body = head + f'''  <section class="sheet pyq-page offer">
    <div class="container">
      <h2 lang="mr">{PRICE} मध्ये काय मिळेल</h2>
      <ul class="o-get">
        <li><b>Video</b><h3>All class recordings</h3><p>The One Day batch, taught live by Akash Jadhav in December 2026. Watch it in the STUDY TOGETHER app.</p></li>
        <li><b>128</b><h3>Workbook pages, as a PDF</h3><p>24 topics in the same five steps, in English and Marathi.</p></li>
        <li><b>318</b><h3>Real MPSC questions</h3><p>247 from Group B and Group C prelims and 71 from mains, 2016 to 2026, with answers and reasons.</p></li>
      </ul>
      <h2 lang="mr">वर्कबुक आतून पहा</h2>
      <p>These pages are from the free sample. Topics 2 and 15 are complete in it.</p>
      <ul class="o-in">{shots}</ul>
      <p><a class="btn btn-outline-primary btn-lg" href="files/workbook-sample.pdf" target="_blank" rel="noopener">Open the free sample (PDF)</a></p>
      <h2 lang="mr">कसे घ्यायचे</h2>
      <ol class="o-how">
        <li><h3>Tap Buy on WhatsApp</h3><p>Your message is already written. Just press send.</p></li>
        <li><h3>Pay {PRICE} by UPI</h3><p>You get the payment QR code in the chat. Send a screenshot after you pay.</p></li>
        <li><h3>Start revising</h3><p>You get access to the recordings in the app, and the workbook as a PDF.</p></li>
      </ol>
      <div class="pyq-cta">
        <div><strong lang="mr">24 जानेवारीची तयारी आजपासून</strong><p>All recordings and the 128-page workbook, for <b>{PRICE}</b>. Questions before you buy? Ask on the same WhatsApp number: {OFFER['whatsapp'][2:7]} {OFFER['whatsapp'][7:]}.</p></div>
        <div class="pyq-cta-btns">{buy('btn-primary btn-lg')}</div>
      </div>
      <p class="o-note">These are recordings, not live classes. The workbook is a private study book; it is not published or approved by MPSC.</p>
    </div>
  </section>'''
    open('revision-batch.html', 'w', encoding='utf8').write(page('One Day revision batch for MPSC Group C prelims | Science PreCall',
        f'Recordings of the One Day science revision batch and the 128-page workbook with 318 real MPSC questions, in Marathi and English, for {PRICE}.', body, '', False, 'offer'))

def card(q, i):
    opts = ''.join(f'<button type="button" class="opt" data-i="{k}"><b>{k}</b><span>{both(e, m)}</span></button>'
                   for k, (e, m) in enumerate(zip(*q['o']), 1))
    note = ' <em>(MPSC final key not available for this paper)</em>' if q['c'] == 'A15' else ''
    a = q['a'] - 1
    return f'''        <article class="q" id="{q['id']}" data-g="{q['g']}" data-a="{q['a']}">
          <div class="q-meta"><span class="q-no">{i}</span><span class="badge badge-blue">{html.escape(q['x'])}</span><span class="q-src">{'MCQ' if q['g'] == 'p' else 'Q.'} {q['n']}</span></div>
          <div class="q-text">{both(*q['q'], tag='div').replace('src="pyq/img/', 'src="img/')}</div>
          <div class="opts">{opts}</div>
          <details><summary>{'उत्तर आणि स्पष्टीकरण / Answer and explanation' if q['e'] else 'उत्तर पहा / Show answer'}</summary><p class="ans"><strong>✅ Answer: ({q['a']})</strong> {both(q['o'][0][a], q['o'][1][a])}{note}</p>{explain(q)}</details>
        </article>
'''

def snake_page(qs, T):
    """snake.html and data/snake.json: the game (js/snake.js), with the PYQs short enough to read while playing."""
    short = [q for q in qs if q['e'] and not re.search('<br|<img', ''.join(q['q'])) and max(map(len, q['q'])) <= 110
             and max(len(re.sub('<[^>]*>', '', x)) for o in q['o'] for x in o) <= 28]
    json.dump({'t': {t[0]: [t[2], slug(t), t[1]] for t in T.values()},
               'q': [[q['id'], q['x'], q['t'], q['a'], *q['q'], q['o'][0], 0 if q['o'][0] == q['o'][1] else q['o'][1], q['e'][0][0], q['e'][1][0]] for q in short]},
              open('data/snake.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    chips = '<button type="button" class="filter-btn active" data-s="all" aria-pressed="true">All subjects</button>' + ''.join(
        f'<button type="button" class="filter-btn" data-s="{i}" aria-pressed="false">{n}</button>' for i, n, _ in SUBJECTS)
    body = top('साप', 'Science snake', f'Eat the right answer and grow. {len(short)} real MPSC questions, in Marathi and English. Three wrong bites and the game ends.',
               'snake', '<span>Snake Game</span>', cls='g-botany', end=f'''      <div class="tools">
        <div class="pyq-filters" id="sSubj" role="group" aria-label="Subject">{chips}</div>
        <div class="hero-actions"><button type="button" class="btn btn-sun btn-lg" data-play="science">Play science snake</button><button type="button" class="btn btn-white btn-lg" data-play="classic">Classic snake</button></div>
        <p class="s-best" id="sBest" hidden></p>
      </div>
''') + '''  <section class="sheet pyq-page">
    <div class="container pyq-narrow">
      <h2><span lang="mr">कसे खेळायचे</span></h2>
      <ul class="s-how">
        <li><strong>Read first.</strong> The snake waits at every new question until you move it.</li>
        <li><strong>Swipe</strong> anywhere on a phone, or use the arrow keys on a computer.</li>
        <li><strong>Eat the number</strong> of the right option. The snake grows and gets a little faster.</li>
        <li><strong>A wrong bite, or biting yourself,</strong> costs one of three lives. After a wrong bite you see the right answer and the reason.</li>
        <li><strong>The edges are open.</strong> Go out on one side and you come back on the other.</li>
      </ul>
''' + cta('') + '''
    </div>
  </section>'''
    open('snake.html', 'w', encoding='utf8').write(page('Science Snake: a game with real MPSC questions | Science PreCall',
        f'Play snake and revise MPSC science: eat the right answer to {len(short)} real previous year questions, in Marathi and English. Free, on phone and computer.', body, '', False, 'snake'))

PRAC = {}  # practice questions by topic, filled in main()

def main():
    qs = load()
    os.makedirs('pyq', exist_ok=True); os.makedirs('data', exist_ok=True)
    for f in glob.glob('pyq/*.html'): os.remove(f)
    T = {t[0]: t for t in TOPICS}; S = {s[0]: s for s in SUBJECTS}
    by = {t: [q for q in qs if q['t'] == t] for t in T}
    years = sorted({q['y'] for q in qs})
    ps = load_practice(); pby = {t: [p for p in ps if p['t'] == t] for t in T}
    for q in qs + ps: explain(q)  # stop on a bad line before any page is touched
    os.makedirs('practice', exist_ok=True)
    for f in glob.glob('practice/*.html'): os.remove(f)
    notes = {t: open(f, encoding='utf8').read() for t in T if os.path.exists(f := f'tools/notes-source/{t:02d}.html')}
    PRAC.update(pby)
    def tabs(t, cur):
        a = lambda k, d, big, n, sub: f'        <li><a{" aria-current=page" if cur == k else ""} href="../{d}/{slug(t)}.html"><b>{big}</b><strong>{n}</strong> <span>{sub}</span></a></li>\n'
        return ('      <ul class="tabs" style="--n:3">\n' + (a('notes', 'notes', 'नोट्स', 'Notes', 'from the book') if t[0] in notes else '')
                + a('pyq', 'pyq', len(by[t[0]]), 'PYQs', 'asked by MPSC') + a('prac', 'practice', len(pby[t[0]]), 'Practice', 'new MCQs') + '      </ul>\n')
    def onward(t, folder, have):
        """The room at the end of a topic page that leads to the next topic."""
        k = [x for x in TOPICS if x[0] in have]; i = k.index(t); n = k[(i + 1) % len(k)]; w = WORD[n[0]-1]
        back = f'<a class="btn btn-outline btn-lg" href="{slug(k[i-1])}.html">← {k[i-1][2]}</a>' if i else ''
        return f'''  <section class="room next g-{n[1]}">
    <div class="in">
      <p class="kick">{'<span lang="mr">पुढचा विषय</span> · Next topic' if i + 1 < len(k) else '<span lang="mr">पुन्हा सुरुवात</span> · Back to the first topic'}</p>
      <h2><span class="mega fit" lang="mr" style="--w:{width(w)}">{w}</span> <span class="en">{n[2]}</span></h2>
      {obj(OBJ[n[0]-1], '../', 'lazy')}
      <div class="hero-actions"><a class="btn btn-sun btn-lg" href="{slug(n)}.html">{n[2]} →</a>{back}</div>
    </div>
  </section>'''
    for t in TOPICS:
        Q = by[t[0]]; s = S[t[1]]
        flt = ''.join(f'<button type="button" class="filter-btn{" active" if g=="all" else ""}" data-g="{g}">{en} ({len(Q) if g=="all" else sum(q["g"]==g for q in Q)})</button>'
                      for g, en, _ in GROUPS if g == 'all' or any(q['g'] == g for q in Q))
        body = top(WORD[t[0]-1], f'{t[2]}: PYQs', f'<span lang="mr">{t[3]}</span>. {len(Q)} MPSC previous year questions, {min(q["y"] for q in Q)} to {max(q["y"] for q in Q)}, with answers.',
                   OBJ[t[0]-1], f'<a href="../pyq.html">PYQs</a><span>›</span><span>{s[1]}</span>', '../', f'g-{t[1]}', tabs(t, 'pyq')) + f'''  <section class="sheet pyq-page subj-{t[1]}">
    <div class="container pyq-narrow">
      <div class="pyq-bar">
        {LANG}
        <div class="score" id="score" aria-live="polite">Tap an option to check your answer</div>
      </div>
      <div class="pyq-filters" id="filters">{flt}</div>
      <div id="list">
{''.join(card(q, i) for i, q in enumerate(Q, 1))}      </div>
{cta('../')}
    </div>
  </section>
{onward(t, 'pyq', by)}'''
        open(f'pyq/{slug(t)}.html', 'w', encoding='utf8').write(page(
            f'{t[2]} PYQs: MPSC Science | Science PreCall',
            f'{len(Q)} MPSC previous year questions on {t[2]} ({t[3]}) with answers, in Marathi and English.', body, '../', True))

    for t in TOPICS:
        Q = pby[t[0]]
        if not Q: continue
        s = S[t[1]]
        body = top(WORD[t[0]-1], f'{t[2]}: practice MCQs', f'<span lang="mr">{t[3]}</span>. {len(Q)} new questions in the MPSC pattern, written by Science PreCall. These are not previous year questions.',
                   OBJ[t[0]-1], f'<a href="../practice-mcq.html">Practice MCQ</a><span>›</span><span>{s[1]}</span>', '../', f'g-{t[1]}', tabs(t, 'prac')) + f'''  <section class="sheet pyq-page subj-{t[1]}">
    <div class="container pyq-narrow">
      <div class="pyq-bar">
        {LANG}
        <div class="score" id="score" aria-live="polite">Tap an option to check your answer</div>
      </div>
      <div id="list">
{''.join(card(q, i) for i, q in enumerate(Q, 1))}      </div>
{cta('../')}
    </div>
  </section>
{onward(t, 'practice', [x for x in T if pby[x]])}'''
        open(f'practice/{slug(t)}.html', 'w', encoding='utf8').write(page(
            f'{t[2]} practice MCQs: MPSC Science | Science PreCall',
            f'{len(Q)} practice MCQs on {t[2]} ({t[3]}) with detailed explanations, in Marathi and English.', body, '../', False))
    if notes: os.makedirs('notes', exist_ok=True)
    for f in glob.glob('notes/*.html'): os.remove(f)
    for t in TOPICS:
        if t[0] not in notes: continue
        s = S[t[1]]
        body = top(WORD[t[0]-1], f'{t[2]}: notes', f'<span lang="mr">{t[3]}</span>. From Science PreCall General Science, Volume 1.',
                   OBJ[t[0]-1], f'<a href="../topics.html">Topics</a><span>›</span><span>{s[1]}</span>', '../', f'g-{t[1]}', tabs(t, 'notes')) + f'''  <section class="sheet pyq-page subj-{t[1]}">
    <div class="container pyq-narrow">
      <div class="notes" lang="mr">
{notes[t[0]]}
      </div>
{cta('../')}
    </div>
  </section>
{onward(t, 'notes', notes)}'''
        open(f'notes/{slug(t)}.html', 'w', encoding='utf8').write(page(
            f'{t[2]} notes: MPSC Science | Science PreCall', f'{t[2]} ({t[3]}): MPSC science notes with tables and figures, from Science PreCall Volume 1.', body, '../', False))

    flt = '<button type="button" class="filter-btn active" data-s="all">All</button>' + ''.join(
        f'<button type="button" class="filter-btn" data-s="{i}">{n}</button>' for i, n, _ in SUBJECTS)
    body = top('विषय', '24 science topics', 'Notes, previous year questions and practice MCQs for every topic in MPSC General Science.', 'dna', '<span>Topics</span>', end=f'''      <div class="tools">
        <label class="search-box"><span class="search-icon" aria-hidden="true"></span><input id="tSearch" type="search" placeholder="Search topics: heat, रक्त" autocomplete="off" aria-label="Search topics" /></label>
        <div class="pyq-filters" id="tFilters">{flt}</div>
      </div>
''') + f'''  <div id="topicList">
{rooms(by, 'topics', notes)}  </div>
  <section class="sheet pyq-page">
    <div class="container">
      <p id="tNone" hidden>No topic matches your search.</p>
{cta('')}
    </div>
  </section>'''
    open('topics.html', 'w', encoding='utf8').write(page('24 MPSC Science topics | Science PreCall',
        'All 24 MPSC General Science topics with notes, previous year questions and practice MCQs, in Marathi and English.', body, '', False))

    h = open('practice-mcq.html', encoding='utf8').read()
    h = re.sub(r'(<!--practice-->).*?(<!--/practice-->)', lambda m: f'{m[1]}\n{rooms(pby, "practice")}  {m[2]}', h, flags=re.S)
    open('practice-mcq.html', 'w', encoding='utf8').write(h)

    rows = ''
    for g, en, mr in GROUPS[1:]:
        ex = {}
        for q in qs:
            if q['g'] == g: ex.setdefault(q['x'], [q['y'], 0])[1] += 1
        if ex:
            rows += f'<tr><th scope="row">{en}<small lang="mr">{mr}</small></th><td>' + ''.join(
                f'<span class="ex">{html.escape(n)} <b>{c}</b></span>' for n, (y, c) in sorted(ex.items(), key=lambda e: (-e[1][0], e[0]))) + '</td></tr>\n'
    body = top('प्रश्न', f'{len(qs)} real MPSC questions', f'{years[0]} to {years[-1]}, sorted into 24 topics, in Marathi and English, with answers.', 'question', '<span>PYQs</span>', end=f'''      <div class="tools">
        <label class="search-box"><span class="search-icon" aria-hidden="true"></span><input id="search" type="search" placeholder="Search: malaria, ध्वनी" autocomplete="off" aria-label="Search all questions" /></label>
        {LANG}
      </div>
''') + f'''  <div id="results" class="sheet pyq-page" hidden></div>
  <div id="topics">
{rooms(by, 'pyq')}  </div>
  <section class="sheet pyq-page">
    <div class="container">
      <div class="cover">
        <h2>Exams covered</h2>
        <table>{rows}</table>
        <p>Answers follow MPSC's final answer keys, and questions MPSC cancelled are left out. ASO Prelims 2015 is the one exception: its final key was not available to us. Year means the year in the exam's name; some papers were held a little later. Found a mistake? <a href="https://t.me/sciencePreCall2" target="_blank" rel="noopener">Tell us on Telegram</a>.</p>
      </div>
{cta('')}
    </div>
  </section>'''
    open('pyq.html', 'w', encoding='utf8').write(page('Topic-wise MPSC Science PYQs with answers | Science PreCall',
        f'{len(qs)} MPSC science previous year questions ({years[0]} to {years[-1]}) sorted topic-wise with answers, in Marathi and English. Rajyaseva, Group B and Group C.', body, '', False))
    json.dump({'t': {t[0]: [t[2], t[3], slug(t)] for t in TOPICS},
               'q': [[q['id'], q['x'], q['t'], q['a'], q['q'][0], q['q'][1], q['o'][0], 0 if q['o'][0] == q['o'][1] else q['o'][1]] for q in qs]},
              open('data/pyqs.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    snake_page(qs, T)
    offer_page()
    # keep the question count on the home page in step
    h = open('index.html', encoding='utf8').read()
    h = re.sub(r'(<!--pyq-->)\d+', rf'\g<1>{len(qs)}', h)
    h = re.sub(r'(<!--prac-->)\d+', rf'\g<1>{len(ps)}', h)
    ch = ''
    for sid, en, mr in SUBJECTS:
        ts = [t for t in TOPICS if t[1] == sid]
        ch += f'''  <section class="room g-{sid}" id="{sid}">
    <div class="in">
      <h2><span class="mega" lang="mr">{mr}</span> <span class="en">{en}</span></h2>
      <p>{sum(len(by[t[0]]) for t in ts)} questions asked by MPSC, in {len(ts)} topics</p>
      <div class="obj" data-obj="{OBJECTS[sid]}"><img src="img/lab/{OBJECTS[sid]}.webp" alt="" width="900" height="900" loading="lazy" /></div>
      <ul style="--n:{len(ts)}">
''' + ''.join(f'''        <li><a href="{'notes' if t[0] in notes else 'pyq'}/{slug(t)}.html"><b title="MPSC questions">{len(by[t[0]])}</b><strong lang="mr">{t[3]}</strong> <span>{t[2]}</span></a></li>
''' for t in ts) + '      </ul>\n    </div>\n  </section>\n'
    line = f'<a class="h-offer offer-ad" data-until="{OFFER["until"]}" href="revision-batch.html"><b>{PRICE}</b> <span>Group C revision batch: recordings and workbook</span></a>' if OFFER['on'] else ''
    tile = f'''<div class="tile t-offer offer-ad" data-until="{OFFER["until"]}"><a href="revision-batch.html"><img src="img/offer/cover.webp" alt="Cover of the One Day revision workbook" width="744" height="1053" loading="lazy" /></a><div><h3><span lang="mr">24 जानेवारीआधी संपूर्ण उजळणी</span></h3><p>One Day revision batch for Group C prelims: all class recordings and the 128-page workbook.</p><p class="price">{PRICE}</p><div class="hero-actions">{buy('btn-sun btn-lg', 'Buy on WhatsApp')}<a class="btn btn-outline btn-lg" href="revision-batch.html">See what is inside</a></div></div></div>''' if OFFER['on'] else ''
    for mark, x in (('offer-line', line), ('offer-tile', tile)):
        h = re.sub(rf'(<!--{mark}-->).*?(<!--/{mark}-->)', lambda m: m[1] + x + m[2], h, flags=re.S)
    h = re.sub(r'(<!--chapters-->).*?(<!--/chapters-->)', lambda m: f'{m[1]}\n{ch}  {m[2]}', h, flags=re.S)
    Q = {q['id']: q for q in qs}; lv = ''
    for n, i in enumerate(LIVE, 1):
        q = Q[i]; full = f'pyq/{slug(T[q["t"]])}.html#{i}'
        lv += card({**q, 'e': None}, n).replace('src="img/', 'src="pyq/img/').replace('</p></details>', f'</p><p>{both(q["e"][0][0], q["e"][1][0])}</p><p><a href="{full}">Full explanation / सविस्तर स्पष्टीकरण</a></p></details>')
    h = re.sub(r'(<!--live-->).*?(<!--/live-->)', lambda m: f'{m[1]}\n{lv}{m[2]}', h, flags=re.S)
    open('index.html', 'w', encoding='utf8').write(h)
    print(len(qs), 'questions;', {t: len(q) for t, q in by.items()})

if __name__ == '__main__':
    main()
