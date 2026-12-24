// The queue of upcoming posts, one each Monday. Only approved posts belong here.
//   node queue.mjs             list what's coming up
//   node queue.mjs draft.md    check an approved draft and give it the next free Monday
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadDays, siteToday } from './lib.mjs';

const DIR = 'content/days';
const FIRST = '2027-01-04'; // the first Monday to post on

const dayBefore = (date) => new Date(Date.parse(date) - 864e5).toISOString().slice(0, 10);

/** The first Monday after `today` that has no post yet. */
export function nextFree(dates, today) {
  const taken = new Set(dates);
  const d = new Date(today);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 1 || taken.has(d.toISOString().slice(0, 10)));
  return d.toISOString().slice(0, 10);
}

/** Work out the file for a draft. Throws if the draft is broken or its link has been used before. */
export function place(files, text, today) {
  const date = nextFree(files.map((f) => f.name.replace(/\.md$/, '')), today);
  const name = `${date}.md`;
  const [draft] = loadDays([{ name, text }]);
  if (!draft.body) throw new Error('draft: needs a line or two on why it matters');
  const key = (d) => d.video ?? d.url;
  const used = draft.url && loadDays(files).find((d) => key(d) === key(draft));
  if (used) throw new Error(`draft: that link is already on ${used.date}`);
  return { name, title: draft.title };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.md'))
    .map((name) => ({ name, text: readFileSync(`${DIR}/${name}`, 'utf8') }));
  const today = siteToday();
  if (process.argv[2]) {
    const text = readFileSync(process.argv[2], 'utf8');
    const { name, title } = place(files, text, today < FIRST ? dayBefore(FIRST) : today);
    writeFileSync(`${DIR}/${name}`, text, { flag: 'wx' });
    console.log(`queued ${name}: ${title}`);
  } else {
    for (const d of loadDays(files)) if (d.date > today) console.log(`${d.date}  ${d.title}`);
  }
}
