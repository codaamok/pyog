// Builds the site into dist/. Only posts dated up to today are published; later ones wait their turn unless marked `early: true`.
//   PYOG_TODAY=2026-12-28  build as if it were that day
//   PYOG_EXT=.html         link to "archive.html" rather than "archive" (for previewing without a server)
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { marked } from 'marked';
import { esc, loadDays, longDate, monthName, parse, readingTime, shortDate, siteToday } from './lib.mjs';

const SITE = 'https://pyog.uk';
// The big homepage headline. Each refresh shows the next one; the first is what new visitors see.
const HEADLINES = [
  'let them talk.',
  'eyes on your own game.',
  'not your noise.',
  'mute the crowd.',
  'less noise. more you.',
  'run your own race.',
  'their opinion. your life.',
];
const TAGLINE = 'one thing a week to help you focus on becoming who and what you want to be.';
const EXT = process.env.PYOG_EXT ?? '';
const today = process.env.PYOG_TODAY ?? siteToday();

const brand = (s) => `<span class="brand">${s}</span>`;
const to = (page) => (page === 'index' ? (EXT ? 'index.html' : './') : page + EXT);
const url = (page) => (page === 'index' ? `${SITE}/` : `${SITE}/${page}`);
// Cloudflare keeps files for hours, so each address changes whenever its file does.
const asset = (f) => `${f}?v=${createHash('sha256').update(readFileSync(`static/${f}`)).digest('hex').slice(0, 8)}`;
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function layout({ page, title, description, body, nav = '', rootLinks = false }) {
  const item = (id, label) => `<a href="${to(id)}"${nav === id ? ' aria-current="page"' : ''}>${label}</a>`;
  const t = title.toLowerCase();
  const d = description.toLowerCase();
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>${esc(t)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
${rootLinks ? '<base href="/">\n<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url(page)}">`}
<meta name="description" content="${esc(d)}">
<meta name="theme-color" content="#0b0b0b">
<meta property="og:site_name" content="pyog">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:url" content="${url(page)}">
<meta property="og:image" content="${SITE}/${asset('link-image.png')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${asset('favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${asset('style.css')}">
<script src="${asset('site.js')}" defer></script>
</head>
<body>
<a class="skip" href="${to(page)}#main">skip to content</a>
<header class="wrap top">
<a class="brand logo" href="${to('index')}">pyog<i>.</i></a>
<nav aria-label="main">${item('index', 'this week')}${item('archive', 'archive')}${item('philosophy', 'the philosophy')}</nav>
</header>
<main id="main" class="wrap">
${body}
</main>
<footer class="wrap">${brand('play your own game')}</footer>
</body>
</html>
`;
}

const meta = (d) => [d.creator, d.kind === 'video' ? 'youtube' : '', d.length].filter(Boolean).map(esc).join(' · ');
const kind = (d) => `<span class="kind">${d.kind}</span>`;
const share = (d, label) =>
  `<button type="button" class="${label ? 'ghost' : 'icon'}" data-share="${url(d.slug)}"${label ? '' : ` aria-label="copy share link for week ${d.n}"`}>${label ||
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>'}</button>`;

/** The week's content itself. Videos load nothing from YouTube until someone presses play. */
function thing(d, level) {
  const player = d.video
    ? `<div class="player"><a href="${esc(d.url)}" data-video="${d.video}" aria-label="play video: ${esc(d.title)}"><svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg></a></div>`
    : '';
  const out = {
    video: `<a href="${esc(d.url)}">watch on youtube</a>`,
    link: `<a class="button" href="${esc(d.url)}">read the article</a>`,
    article: '',
  }[d.kind];
  return `${player}
<div>
${d.video ? '' : kind(d)}
<${level} class="title">${esc(d.title)}</${level}>
<p class="meta">${meta(d)}</p>
</div>
<div class="prose">${d.html}</div>
${out ? `<p class="out">${out}</p>` : ''}`;
}

const row = (d) => `<li>
<span class="when"><b>week ${d.n}</b><small>${shortDate(d.date)}</small></span>
${kind(d)}
<a class="what" href="${to(d.slug)}">${esc(d.title)}<small>${meta(d)}</small></a>
${share(d)}
</li>`;

function home(days) {
  const d = days.at(-1);
  const recent = days.slice(0, -1).reverse().slice(0, 3);
  return `<section class="hero">
<p class="brand">play your own game</p>
<h1 id="headline">${esc(HEADLINES[0])}</h1>
<script>
// Runs before the page is drawn, so the headline never flickers.
try {
  const lines = ${JSON.stringify(HEADLINES).replace(/</g, '\\u003c')};
  const n = (Number(localStorage.getItem('pyog-headline')) || 0) % lines.length;
  document.getElementById('headline').textContent = lines[n];
  localStorage.setItem('pyog-headline', n + 1);
} catch {}
</script>
</section>
<section class="block">
<h2>what is this?</h2>
<p class="ask">How much of your day is spent on other people's opinions, or your opinions of them?</p>
<div class="prose">
<p>${brand('play your own game')} means putting all of your attention on your own actions, your own growth and the things you truly care about. What other people say or don't say, do or don't do, is noise. You stop measuring yourself against it.</p>
<p>Every Monday, this site gives you one piece of content that teaches that mindset. A video, an article, or something written here. Watch or read it, pick one move for your week, then close the tab and go do it.</p>
</div>
<ul class="rules">
<li><b>one thing a week</b>No endless feed to scroll.</li>
<li><b>only on-message</b>Hand-picked for this philosophy.</li>
<li><b>no scoreboard</b>No likes, followers or comments.</li>
</ul>
<p><a href="${to('philosophy')}">read the full philosophy</a></p>
</section>
<section class="block" id="this-week">
<div class="head"><h2>this week's one thing</h2>${d ? `<span class="meta">week ${d.n} · ${longDate(d.date)}</span>` : ''}</div>
${d ? `${thing(d, 'h3')}
<form class="move" data-day="${d.date}">
<label for="move">after this: what is your one move this week?</label>
<input id="move" type="text" maxlength="200" autocomplete="off" placeholder="e.g. train before I open any app">
<p class="locked" role="status"></p>
<div class="actions"><button type="submit" class="button">lock it in</button>${share(d, 'copy share link')}</div>
</form>` : '<p class="prose">the first one lands soon.</p>'}
</section>
${recent.length ? `<section class="block">
<div class="head"><h2>previous weeks</h2><a href="${to('archive')}">see the full archive</a></div>
<ul class="rows">${recent.map(row).join('')}</ul>
</section>` : ''}`;
}

function archive(days) {
  const past = days.slice(0, -1).reverse();
  const months = Map.groupBy ? Map.groupBy(past, (d) => monthName(d.date)) : new Map();
  if (!Map.groupBy) for (const d of past) months.set(monthName(d.date), [...(months.get(monthName(d.date)) ?? []), d]);
  const filters = [['all', 'all'], ['video', 'videos'], ['article', 'written here'], ['link', 'linked articles']];
  return `<section class="intro">
<h1>the archive</h1>
<p>Every week's one thing, kept here to rewatch, reread, reference or share.</p>
${past.length ? `<div class="filters" hidden>
<input id="q" type="search" aria-label="search the archive" placeholder="search titles and creators">
${filters.map(([k, l]) => `<button type="button" data-filter="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('')}
</div>` : ''}
</section>
${past.length
    ? [...months].map(([m, list]) => `<section class="month"><h2>${m}</h2><ul class="rows">${list
      .map((d) => row(d).replace('<li>', `<li data-kind="${d.kind}">`)).join('')}</ul></section>`).join('') +
      '<p class="none" role="status" hidden>nothing matches that.</p>'
    : '<p class="none">nothing here yet. past weeks will live here.</p>'}`;
}

function day(d, days) {
  const prev = days[d.n - 2];
  const next = days[d.n];
  return `<article class="day">
<p class="meta">week ${d.n} · ${longDate(d.date)}</p>
${thing(d, 'h1')}
<div class="actions">${share(d, 'copy share link')}</div>
</article>
<nav class="pager" aria-label="other weeks">${prev ? `<a href="${to(prev.slug)}">week ${prev.n}</a>` : '<span></span>'}${next ? `<a href="${to(next.slug)}">week ${next.n}</a>` : ''}</nav>`;
}

function philosophy() {
  const { data, body } = parse(readFileSync('content/philosophy.md', 'utf8'), 'philosophy.md');
  const heads = [];
  const html = marked.parse(body).replace(/<h2>(.*?)<\/h2>/g, (_, h) => {
    heads.push(h);
    return `<h2 id="s${heads.length}">${h}</h2>`;
  });
  return `<article class="essay">
${data.placeholder === 'true' ? '<p class="placeholder">placeholder: this article is still being written</p>' : ''}
<h1 class="brand">play your own game</h1>
<p class="lede">${esc(data.summary)}</p>
${data.placeholder === 'true' ? '' : `<p class="meta">${readingTime(body)}</p>`}
<nav class="contents" aria-label="in this article">${heads.map((h, i) => `<a href="${to('philosophy')}#s${i + 1}">${h}</a>`).join('')}</nav>
<div class="prose">${html}</div>
<div class="actions"><a class="button" href="${to('index')}">see this week's one thing</a><a class="ghost" href="${to('archive')}">browse the archive</a></div>
</article>`;
}

const files = readdirSync('content/days').filter((f) => f.endsWith('.md'))
  .map((name) => ({ name, text: readFileSync(`content/days/${name}`, 'utf8') }));
const all = loadDays(files);
const days = all.filter((d) => d.date <= today || d.early === 'true');

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
cpSync('static', 'dist', { recursive: true });
const pages = ['index', 'archive', 'philosophy', ...days.map((d) => d.slug)];
const write = (page, o) => writeFileSync(`dist/${page}.html`, layout({ page, ...o }));

write('index', { nav: 'index', title: 'pyog: play your own game', description: TAGLINE, body: home(days) });
write('archive', { nav: 'archive', title: 'the archive · pyog', description: "every week's one thing, kept to rewatch, reread or share.", body: archive(days) });
write('philosophy', { nav: 'philosophy', title: 'the philosophy · pyog', description: 'what play your own game really means.', body: philosophy() });
for (const d of days) write(d.slug, { title: `${d.title} · pyog`, description: plain(d.html).slice(0, 180) || TAGLINE, body: day(d, days) });
write('404', { rootLinks: true, title: 'not found · pyog', description: TAGLINE, body: `<section class="hero"><h1>just noise.</h1><p class="prose">there's nothing at this address. <a href="${to('index')}">see this week's one thing</a></p></section>` });
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${url(p)}</loc></url>`).join('')}</urlset>\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`built for ${today}: ${days.length} published, ${all.length - days.length} queued`);
