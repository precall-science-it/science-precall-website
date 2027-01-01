#!/usr/bin/env python3
"""Adds a strip with the website and WhatsApp number below every page of the PDFs in papers/.

Run:  pip install pymupdf && python3 tools/stamp_papers.py [file.pdf ...]
The page is made slightly taller and the line goes in the new strip, so nothing printed on the paper is covered.
Files that already have the strip are skipped. Saving is incremental (the original bytes stay as they are), which
lets git store only the small addition. Do not replace it with a full save: that would add 400 MB to the history.
"""
import glob, os, sys
import pymupdf

TEXT = ['Downloaded from ', 'scienceprecall.in', '   |   WhatsApp ', '9503562529']
LINKS = {1: 'https://scienceprecall.in', 3: 'https://wa.me/919503562529'}
MARK = b'%SP-strip'
FONT = pymupdf.Font('hebo')

def stamp(doc, page):
    mb, c = page.mediabox, page.cropbox            # cropbox is measured from the top of the mediabox
    x0, x1, y0, y1 = c.x0, c.x1, mb.y1 - c.y1, mb.y1 - c.y0
    assert page.rotation in (0, 180), (doc.name, page.number)
    flip = page.rotation == 180                    # upside-down scans: the visual bottom is the top edge
    w = x1 - x0; h = w * .036; size = w * .019
    parts = [FONT.text_length(t, size) for t in TEXT]
    tx, ty = (w - sum(parts)) / 2, h * .32
    at = (lambda a, b: (x1 - a, y1 + h - b)) if flip else (lambda a, b: (x0 + a, y0 - h + b))
    s = -1 if flip else 1
    ox, oy = at(0, 0)
    out = [MARK.decode(), f'q {s} 0 0 {s} {ox:.2f} {oy:.2f} cm', f'1 g 0 0 {w:.2f} {h:.2f} re f',
           f'.31 .27 .9 RG {w*.0012:.2f} w 0 {h:.2f} m {w:.2f} {h:.2f} l S', f'BT /hebo {size:.2f} Tf {tx:.2f} {ty:.2f} Td']
    spots, x = [], tx
    for i, (t, n) in enumerate(zip(TEXT, parts)):
        out.append(('.31 .27 .9 rg ' if i in LINKS else '.2 .22 .3 rg ') + f'({t}) Tj')
        if i in LINKS: spots.append((LINKS[i], at(x, 0), at(x + n, h)))
        x += n
    out.append('ET Q')
    page.insert_font(fontname='hebo')
    page.wrap_contents()
    sx = doc.get_new_xref(); doc.update_object(sx, '<<>>'); doc.update_stream(sx, '\n'.join(out).encode())
    doc.xref_set_key(page.xref, 'Contents', '[' + ' '.join(f'{k} 0 R' for k in [*page.get_contents(), sx]) + ']')
    lo, hi = (y0, y1 + h) if flip else (y0 - h, y1)
    doc.xref_set_key(page.xref, 'MediaBox', f'[{min(mb.x0, x0):.3f} {min(mb.y0, lo):.3f} {max(mb.x1, x1):.3f} {max(mb.y1, hi):.3f}]')
    doc.xref_set_key(page.xref, 'CropBox', f'[{x0:.3f} {lo:.3f} {x1:.3f} {hi:.3f}]')
    refs = []
    for uri, a, b in spots:
        ax = doc.get_new_xref(); refs.append(f'{ax} 0 R')
        r = f'{min(a[0], b[0]):.2f} {min(a[1], b[1]):.2f} {max(a[0], b[0]):.2f} {max(a[1], b[1]):.2f}'
        doc.update_object(ax, f'<</Type/Annot/Subtype/Link/Rect[{r}]/Border[0 0 0]/A<</S/URI/URI({uri})>>>>')
    kind, old = doc.xref_get_key(page.xref, 'Annots')
    if kind == 'xref': old = doc.xref_object(int(old.split()[0]))
    old = old.strip()[1:-1] if kind in ('xref', 'array') else ''
    doc.xref_set_key(page.xref, 'Annots', '[' + old + ' ' + ' '.join(refs) + ']')

def done(doc):
    c = doc[0].get_contents()
    return bool(c) and doc.xref_stream(c[-1]).startswith(MARK)

if __name__ == '__main__':
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    n = 0
    for f in sys.argv[1:] or sorted(glob.glob('papers/*.pdf')):
        doc = pymupdf.open(f)
        if done(doc): continue
        for i in range(len(doc)): stamp(doc, doc[i])
        doc.saveIncr(); n += 1
    print(n, 'files stamped')
