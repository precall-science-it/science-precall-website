# science-precall-website
Official website for Science PreCall – General Science learning platform for MPSC aspirants by Akash Jadhav.

## Topic-wise PYQs

`pyq.html`, the pages in `pyq/` and `data/pyqs.json` are generated. To add or correct a question, edit the text files in `tools/pyq-source/` and run `python3 tools/build_pyqs.py`.

### Explanations and practice MCQs
- `tools/explanations/NN.txt`: explanations for the PYQs of topic NN. `tools/practice-source/NN.txt`: 20 of our own practice MCQs for topic NN, with explanations. The line format is at the top of `tools/build_pyqs.py`.
- Pattern (same as the Classplus test series): Answer, Concept, Quick comparison, Exam trap, three FYQ points; English first, then Marathi.
- Run `python3 tools/build_pyqs.py` after any change. It writes `pyq/` and `practice/`.

## Design

- Every page is built from rooms: a full-width colour, a giant Marathi word and a solid 3D object (`css/rooms.css`). There are 31 objects: one for each of the 24 topics and seven for the main pages (dna, question, pencil, papers, microscope, bulb, snake). `js/lab.js` is built with three.js from `tools/lab` (`lab.js`, `objects.js`, `kit.js`): `cd tools/lab && npm install && npm run build`. Put `data-obj="flask"` on any box to draw one there, and add `data-live` on a card so it moves only while the card is in use. Edit the source, never `js/lab.js`.
- `img/lab/*.webp` are still pictures of the same objects, shown until the 3D loads and on phones without WebGL.
- The design file is in Figma: "Science PreCall website – new design".
- A new page needs `css/rooms.css`, `<canvas id="lab">`, `js/main.js` and then `js/lab.js` with `onload="startLab()"`. Copy the first section of `topics.html`. The word and object of each topic are in `WORD` and `OBJ` in `tools/build_pyqs.py`.
- Colours, type and shared components are in `css/style.css`; `css/home.css`, `css/about.css` and `css/pyq.css` hold what is special to those pages.
- The subject rooms and the sample questions on the home page are written by `python3 tools/build_pyqs.py`.

## Watermark

"Science PreCall by Akash Jadhav" lies faintly over every page, on screen and in print. The text and its strength (`fill-opacity`) are in `img/watermark.svg`; the rule is `body::after` at the end of `css/style.css`. The PDFs in `papers/` are MPSC's own and are not marked.

## Visitor counts
`initVisitors` in `js/main.js` adds two numbers to the footer of every page. They are kept by [Abacus](https://v2.jasoncameron.dev/abacus), a free service with no account, under `scienceprecall.in/visitors` and `scienceprecall.in/beats`. Only scienceprecall.in adds to them, and nothing was added by hand.
- Total visitors: each browser once (`sp-counted` in its storage), from zero on the day it went live.
- Online now: browsers that had the site open on screen in the last 20 seconds. Each one adds 1 to `beats` every 20 seconds, and the page shows how much `beats` rose in that time. It shows "…" for the first 20 seconds.
If the service does not answer, nothing is shown. Abacus deletes a counter that nobody has opened for 6 months.

## Snake game

`snake.html` and `data/snake.json` are written by `python3 tools/build_pyqs.py` (`snake_page`): it takes every PYQ whose question and options are short enough to read while playing. The game is `js/snake.js` with `css/snake.css`; the 3D snake is `snake` in `tools/lab/objects.js`. Best scores are kept in the student's own browser.

## Original Papers

`original-papers.html` is generated from `data/papers.json`; the PDFs are in `papers/`. To add a paper, put `<file>.pdf` and `<file>-final-key.pdf` in `papers/`, add one line to `data/papers.json` and run `python3 tools/build_papers.py`. Set `final_key` to true only when the key itself says its answers are final (अंतिम). Keep scans under about 10 MB.

## The revision batch page

`revision-batch.html`, the batch on the home page and the yellow box at the end of the topic pages are information only: no fee, buy button or payment steps. The text is in `tools/build_pyqs.py` (`cta`, `offer_page`, `main`). `tools/offer.json` has `on` (false takes it off every page) and `until`, the last day it shows on the other pages; after that the app box returns. After a change run `python3 tools/build_pyqs.py` and `python3 tools/build_papers.py`. `files/workbook-sample.pdf` is the free sample without its old admission page.

Every page has a strip with the website and WhatsApp number. After adding a paper run `python3 tools/stamp_papers.py` (needs `pip install pymupdf`), then `python3 tools/build_papers.py`. When changing many PDFs at once, push with git 2.50 or newer and `git -c pack.usePathWalk=true push`, or the upload stores every file again in full.

## The app

The website is also an app. It can be installed from the browser, and `tools/android` is an Android app that shows the same website full screen (a Trusted Web Activity), so everything published here appears in the app with no update.
- `manifest.webmanifest`, `img/app/` (icons), `sw.js` (offline copies), `offline.html`, `privacy.html` (the Play Store asks for it). `initApp` in `js/main.js` adds the tab bar at the bottom (in the app, and on the website up to 1080 px wide), and keeps all topic pages on the phone once a day. To add a main page or a stylesheet, add it to `CORE` in `sw.js`.
- `.well-known/assetlinks.json` proves that the app and the site belong together. Without it the app shows an address bar. After the first upload to the Play Store, add Google's own fingerprint (Play Console, App signing) beside the one there. `.nojekyll` makes GitHub publish that folder; do not delete it.
- Build: `cd tools/android`, set `ANDROID_HOME`, `SP_KEYSTORE` and `SP_KEY_PASSWORD`, add 1 to `versionCode`, then `gradle assembleRelease bundleRelease`. The signing key is never in this repository.
