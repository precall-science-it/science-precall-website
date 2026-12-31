# science-precall-website
Official website for Science PreCall – General Science learning platform for MPSC aspirants by Akash Jadhav.

## Topic-wise PYQs

`pyq.html`, the pages in `pyq/` and `data/pyqs.json` are generated. To add or correct a question, edit the text files in `tools/pyq-source/` and run `python3 tools/build_pyqs.py`.

### Explanations and practice MCQs
- `tools/explanations/NN.txt`: explanations for the PYQs of topic NN. `tools/practice-source/NN.txt`: 20 of our own practice MCQs for topic NN, with explanations. The line format is at the top of `tools/build_pyqs.py`.
- Pattern (same as the Classplus test series): Answer, Concept, Quick comparison, Exam trap, three FYQ points; English first, then Marathi.
- Run `python3 tools/build_pyqs.py` after any change. It writes `pyq/` and `practice/`.

## Design

- The home page shows six solid 3D objects (atom, Newton's cradle, flask, butterfly, sunflower, virus). `js/lab.js` is built from `tools/lab/lab.js` with three.js: `cd tools/lab && npm install && npm run build`. Put `data-obj="flask"` on any box to draw one there. Edit the source, never `js/lab.js`.
- `img/lab/*.webp` are still pictures of the same objects, shown until the 3D loads and on phones without WebGL.
- The design file is in Figma: "Science PreCall website – new design".
- `js/matter.js` draws the moving particle objects in the headers of all other pages (plain WebGL, no library). Each of the 24 topics has its own drawing; a page header shows one with `data-shape="heart"`, or any word with `data-shape="=विज्ञान"`.
- `img/topics/NN.webp` are still pictures of the same drawings, used on the topic cards.
- Colours, type and shared components are in `css/style.css`; `css/home.css`, `css/about.css` and `css/pyq.css` hold what is special to those pages.
- The subject rooms and the sample questions on the home page are written by `python3 tools/build_pyqs.py`.

## Original Papers

`original-papers.html` is generated from `data/papers.json`; the PDFs are in `papers/`. To add a paper, put `<file>.pdf` and `<file>-final-key.pdf` in `papers/`, add one line to `data/papers.json` and run `python3 tools/build_papers.py`. Set `final_key` to true only when the key itself says its answers are final (अंतिम). Keep scans under about 10 MB.
