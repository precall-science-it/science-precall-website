#!/usr/bin/env python3
"""Builds original-papers.html from data/papers.json. Run from anywhere:  python3 tools/build_papers.py

Each paper is papers/<file>.pdf; its final answer key, when final_key is true, is papers/<file>-final-key.pdf.
The script stops if a listed file is missing or a file in papers/ is not listed.
"""
import html, json, os, re, sys
from itertools import groupby
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pyqs import page, CTA   # build_pyqs also changes to the repository root

ALL = json.load(open('data/papers.json', encoding='utf8'))
need = {p['file'] + '.pdf' for p in ALL} | {p['file'] + '-final-key.pdf' for p in ALL if p['final_key']}
have = set(os.listdir('papers'))
if need != have: sys.exit(f'missing: {sorted(need - have)[:5]}  not listed: {sorted(have - need)[:5]}')

EXAMS = [('rajyaseva', 'Rajyaseva', 'राज्यसेवा', lambda p: p['exam'] == 'rajyaseva'),
         ('group-b-c', 'Combined Group B and C', 'संयुक्त गट ब आणि गट क', lambda p: p['exam'] != 'rajyaseva')]
GROUP = {'groupbc': 'Group B and Group C (one common paper)', 'groupb': 'Group B', 'groupc': 'Group C', 'rajyaseva': ''}
STAGE = {'prelims': 'Prelims | पूर्व परीक्षा', 'mains': 'Mains | मुख्य परीक्षा'}

def size(f):
    b = os.path.getsize(f'papers/{f}.pdf')
    return f'{b/1e6:.1f} MB' if b >= 1e6 else f'{max(1, round(b/1e3))} KB'

def link(f, cls, text, label):
    return f'<a class="pp-btn {cls}" href="papers/{f}.pdf" target="_blank" rel="noopener" aria-label="{html.escape(label)}">{text} <small>{size(f)}</small></a>'

def row(p):
    name = f"{GROUP[p['exam']] or 'Rajyaseva'} {p['stage']} {p['year']}, {p['title']}"
    key = (link(p['file'] + '-final-key', 'key', 'Final key', name + ', final answer key') if p['final_key']
           else '<span class="pp-none">Written paper, no key</span>' if p['type'] != 'objective'
           else '<span class="pp-none">No separate key</span>')
    note = f'<p>{html.escape(p["note"])}</p>' if p.get('note') else ''
    return f'<li><div class="pp-t">{html.escape(p["title"])}{note}</div><div class="pp-a">{link(p["file"], "", "Paper", name + ", question paper")}{key}</div></li>'

def rows(ps): return '<ul class="pp-list">' + '\n'.join(map(row, ps)) + '</ul>'

def year(y, ps, first):
    out = []
    for (stage, exam), g in groupby(ps, key=lambda p: (p['stage'], p['exam'])):
        g = list(g); main = [p for p in g if p['type'] != 'optional']; opt = [p for p in g if p['type'] == 'optional']
        head = (GROUP[exam] + ' ' if GROUP[exam] else '') + STAGE[stage]
        out.append(f'<section class="pp-stage" data-stage="{stage}"><h3>{head}</h3>{rows(main) if main else ""}'
                   + (f'<details class="pp-opt"><summary>Optional subjects ({len(opt)} papers)</summary>{rows(opt)}</details>' if opt else '') + '</section>')
    return (f'<details class="pp-year"{" open" if first else ""}><summary><span>{y}</span></summary>'
            f'<div class="pp-body">{"".join(out)}</div></details>')

tabs = panes = ''
for i, (eid, en, mr, test) in enumerate(EXAMS):
    ps = sorted(filter(test, ALL), key=lambda p: (-p['year'], p['stage'] != 'prelims', ['groupbc', 'groupb', 'groupc', 'rajyaseva'].index(p['exam'])))
    tabs += f'<a class="pp-tab" href="#{eid}">{en}<span lang="mr">{mr}</span></a>'
    ys = [year(y, list(g), k == 0) for k, (y, g) in enumerate(groupby(ps, key=lambda p: p['year']))]
    panes += (f'<section class="pp-exam" id="{eid}"><h2>{en} <span lang="mr">{mr}</span></h2>'
              f'<p class="pp-count">{len(ps)} question papers, {sum(p["final_key"] for p in ps)} final answer keys, {ps[-1]["year"]} to {ps[0]["year"]}</p>{"".join(ys)}</section>')

body = f'''  <link rel="stylesheet" href="css/papers.css" />
  <div class="page-header" data-shape="=पेपर">
    <div class="container">
      <div class="page-header-content">
        <div class="breadcrumb"><a href="index.html">Home</a><span>›</span><span>Original Papers</span></div>
        <h1>Original Papers</h1>
        <p lang="mr">मूळ प्रश्नपत्रिका आणि अंतिम उत्तरतालिका</p>
        <p>Complete MPSC question papers with MPSC's final answer keys. Open a year, then open or save the PDF.</p>
      </div>
    </div>
  </div>
  <section class="section pyq-page pp-page">
    <div class="container">
      <nav class="pp-tabs" aria-label="Exam">{tabs}</nav>
      <div class="pp-chips" role="group" aria-label="Stage"><button type="button" data-s="" aria-pressed="true">All</button><button type="button" data-s="prelims" aria-pressed="false">Prelims</button><button type="button" data-s="mains" aria-pressed="false">Mains</button></div>
      {panes}
      <p class="pp-src">Question papers and answer keys are published by the Maharashtra Public Service Commission (MPSC). In a key, # marks a question that MPSC cancelled. Check <a href="https://mpsc.gov.in" target="_blank" rel="noopener">mpsc.gov.in</a> for official notices.</p>
{CTA}
    </div>
  </section>
  <script>
  (function () {{
    var ex = [].slice.call(document.querySelectorAll('.pp-exam')), tabs = [].slice.call(document.querySelectorAll('.pp-tab')), chips = [].slice.call(document.querySelectorAll('.pp-chips button'));
    function show() {{
      var id = location.hash.slice(1); if (!ex.some(function (e) {{ return e.id === id; }})) id = ex[0].id;
      ex.forEach(function (e) {{ e.hidden = e.id !== id; }});
      tabs.forEach(function (t) {{ if (t.hash === '#' + id) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); }});
    }}
    tabs.forEach(function (t) {{ t.addEventListener('click', function (e) {{ e.preventDefault(); history.replaceState(null, '', t.hash); show(); }}); }});
    addEventListener('hashchange', show);
    chips.forEach(function (c) {{ c.addEventListener('click', function () {{
      chips.forEach(function (x) {{ x.setAttribute('aria-pressed', x === c); }});
      document.querySelectorAll('.pp-stage').forEach(function (s) {{ s.hidden = !!c.dataset.s && s.dataset.stage !== c.dataset.s; }});
      document.querySelectorAll('.pp-year').forEach(function (y) {{ y.hidden = !y.querySelector('.pp-stage:not([hidden])'); }});
    }}); }});
    show();
  }})();
  </script>'''
open('original-papers.html', 'w', encoding='utf8').write(page('MPSC Original Papers with final answer keys: Rajyaseva, Group B, Group C | Science PreCall',
    'Original MPSC question papers with final answer keys: Rajyaseva prelims and mains, combined Group B and Group C prelims and mains.', body, '', 'original-papers.html')
    .replace('Generated by tools/build_pyqs.py. Edit tools/pyq-source/*.txt and run the script instead of editing this file.', 'Generated by tools/build_papers.py from data/papers.json. Do not edit this file by hand.'))
# the counts on the home page
home = open('index.html', encoding='utf8').read()
for mark, n in (('papers', len(ALL)), ('keys', sum(p['final_key'] for p in ALL))):
    home = re.sub(rf'(<!--{mark}-->)\d+', rf'\g<1>{n}', home)
open('index.html', 'w', encoding='utf8').write(home)
print(len(ALL), 'papers,', sum(p['final_key'] for p in ALL), 'final keys')
