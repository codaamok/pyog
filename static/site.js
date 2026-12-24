const $$ = (s) => document.querySelectorAll(s);

// Play: swap the button for YouTube's cookie-free player.
for (const a of $$('[data-video]')) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0`;
    f.title = a.getAttribute('aria-label').replace(/^play /, '');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f);
    f.focus();
  });
}

// Copy a week's link.
for (const b of $$('[data-share]')) {
  const before = b.innerHTML;
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.share);
      b.textContent = b.classList.contains('icon') ? '✓' : 'link copied';
    } catch {
      b.textContent = b.classList.contains('icon') ? '✗' : "couldn't copy";
    }
    setTimeout(() => { b.innerHTML = before; }, 1600);
  });
}

// Your one move: kept in this browser only, for this week only.
const form = document.querySelector('.move');
if (form) {
  const key = 'pyog-move';
  const input = form.querySelector('input');
  const status = form.querySelector('.locked');
  const button = form.querySelector('[type=submit]');
  const show = (move) => {
    form.classList.toggle('is-locked', !!move);
    status.textContent = move ? `locked in: ${move}. now close the tab and go do it.` : '';
    button.textContent = move ? 'change it' : 'lock it in';
  };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.day === form.dataset.day) { input.value = saved.move; show(saved.move); }
  } catch {}
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.classList.contains('is-locked')) { show(''); input.focus(); return; }
    const move = input.value.trim();
    if (!move) { input.focus(); return; }
    try { localStorage.setItem(key, JSON.stringify({ day: form.dataset.day, move })); } catch {}
    show(move);
  });
}

// Archive search and filters.
const filters = document.querySelector('.filters');
if (filters) {
  filters.hidden = false;
  const q = filters.querySelector('input');
  let kind = 'all';
  const apply = () => {
    const text = q.value.trim().toLowerCase();
    let any = false;
    for (const m of $$('.month')) {
      let shown = 0;
      for (const li of m.querySelectorAll('li')) {
        const hit = (kind === 'all' || li.dataset.kind === kind) && li.querySelector('.what').textContent.toLowerCase().includes(text);
        li.hidden = !hit;
        shown += hit;
      }
      m.hidden = !shown;
      any ||= shown > 0;
    }
    document.querySelector('.none').hidden = any;
  };
  q.addEventListener('input', apply);
  for (const b of filters.querySelectorAll('button')) {
    b.addEventListener('click', () => {
      kind = b.dataset.filter;
      for (const x of filters.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b);
      apply();
    });
  }
}
