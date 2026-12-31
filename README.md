# science-precall-website
Official website for Science PreCall – General Science learning platform for MPSC aspirants by Akash Jadhav.

## Topic-wise PYQs

`pyq.html`, the pages in `pyq/` and `data/pyqs.json` are generated. To add or correct a question, edit the text files in `tools/pyq-source/` and run `python3 tools/build_pyqs.py`.

### Explanations and practice MCQs
- `tools/explanations/NN.txt`: explanations for the PYQs of topic NN. `tools/practice-source/NN.txt`: 20 of our own practice MCQs for topic NN, with explanations. The line format is at the top of `tools/build_pyqs.py`.
- Pattern (same as the Classplus test series): Answer, Concept, Quick comparison, Exam trap, three FYQ points; English first, then Marathi.
- Run `python3 tools/build_pyqs.py` after any change. It writes `pyq/` and `practice/`.

## Original Papers

`original-papers.html` is generated from `data/papers.json`; the PDFs are in `papers/`. To add a paper, put `<file>.pdf` and `<file>-final-key.pdf` in `papers/`, add one line to `data/papers.json` and run `python3 tools/build_papers.py`. Set `final_key` to true only when the key itself says its answers are final (अंतिम). Keep scans under about 10 MB.
