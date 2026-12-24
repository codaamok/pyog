import { marked } from 'marked';

export const KINDS = { video: 'video', article: 'article', link: 'link' };

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Split a content file into its `key: value` header and its Markdown body. */
export function parse(text, name = 'file') {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${name}: needs a header between two --- lines`);
  const data = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim()) continue;
    const i = line.indexOf(':');
    if (i < 1) throw new Error(`${name}: can't read header line "${line}"`);
    data[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, '$1');
  }
  return { data, body: m[2].trim() };
}

/** The site's current day: the date in London, turning over at 6am. */
export function siteToday(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
  if (+p.hour < 6) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function youtubeId(url) {
  const u = new URL(url);
  const host = u.hostname.replace(/^(www|m)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1);
  else if (host === 'youtube.com') id = u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  return /^[\w-]{11}$/.test(id ?? '') ? id : null;
}

export const readingTime = (text) => `${Math.max(1, Math.round(text.split(/\s+/).length / 220))} min read`;

/** Turn {name, text} files into weekly posts, oldest first, numbered from 1. Throws on any mistake. */
export function loadDays(files) {
  return files
    .slice()
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .map(({ name, text }, i) => {
      const date = name.replace(/\.md$/, '');
      const real = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) &&
        new Date(date).toISOString().slice(0, 10) === date;
      if (!real) throw new Error(`${name}: name must be a date like 2026-12-25.md`);
      if (new Date(date).getUTCDay() !== 1) throw new Error(`${name}: must be a Monday`);
      const { data, body } = parse(text, name);
      if (!data.title) throw new Error(`${name}: needs a title`);
      if (!KINDS[data.kind]) throw new Error(`${name}: kind must be video, article or link`);
      if (data.kind !== 'article' && !/^https:\/\//.test(data.url ?? '')) throw new Error(`${name}: needs an https url`);
      const video = data.kind === 'video' ? youtubeId(data.url) : null;
      if (data.kind === 'video' && !video) throw new Error(`${name}: video url must be a YouTube link`);
      return {
        ...data, date, body, video, n: i + 1, slug: `week-${i + 1}`,
        creator: data.creator ?? (data.kind === 'article' ? 'written here' : ''),
        length: data.length ?? (data.kind === 'article' ? readingTime(body) : ''),
        html: marked.parse(body),
      };
    });
}

const fmt = (opts) => (date) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts }).format(new Date(date));
export const longDate = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
export const shortDate = fmt({ day: 'numeric', month: 'short' });
export const monthName = fmt({ month: 'long', year: 'numeric' });
