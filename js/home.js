/* Home page: the 3D objects (js/lab.js), the countdown and the question card */
document.documentElement.classList.add('js');
// js/lab.js calls this once it has loaded; until then, and where 3D is not available, the pictures in img/lab are shown
function startLab() {
  const cv = document.getElementById('lab');
  if (window.Lab && Lab(cv)) document.documentElement.classList.add('lab-on'); else cv.remove();
}
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Days left to the exam, counted in Indian time
  const tile = $('.t-days'), today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const days = Math.round((Date.parse(tile.dataset.exam) - Date.parse(today)) / 864e5);
  if (days > 0) { $('#daysNum').textContent = days; $('#daysLeft').textContent = days === 1 ? 'day left, दिवस बाकी' : 'days left, दिवस बाकी'; }
  else if (!days) { $('#daysNum').textContent = 'आज'; $('#daysLeft').textContent = 'The exam is today. All the best!'; }
  else tile.remove();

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
