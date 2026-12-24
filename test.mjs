import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadDays, parse, siteToday, youtubeId } from './lib.mjs';
import { place } from './queue.mjs';

test('the day turns over at 6am London, winter and summer', () => {
  assert.equal(siteToday(new Date('2026-12-25T05:59:00Z')), '2026-12-24');
  assert.equal(siteToday(new Date('2026-12-25T06:00:00Z')), '2026-12-25');
  assert.equal(siteToday(new Date('2027-07-01T04:59:00Z')), '2027-06-30');
  assert.equal(siteToday(new Date('2027-07-01T05:00:00Z')), '2027-07-01');
  assert.equal(siteToday(new Date('2027-01-01T03:00:00Z')), '2026-12-31');
});

test('youtube links', () => {
  for (const u of ['https://www.youtube.com/watch?v=P91b4civBxA&t=3', 'https://youtu.be/P91b4civBxA?si=x', 'https://m.youtube.com/shorts/P91b4civBxA'])
    assert.equal(youtubeId(u), 'P91b4civBxA');
  assert.equal(youtubeId('https://example.com/watch?v=P91b4civBxA'), null);
});

test('headers keep colons in values', () => {
  assert.deepEqual(parse('---\ntitle: one: two\n---\nhi').data, { title: 'one: two' });
});

const file = (name, head) => ({ name, text: `---\n${head}\n---\nbody` });
test('posts are numbered by date, and mistakes stop the build', () => {
  const ok = 'title: t\nkind: article';
  assert.deepEqual(loadDays([file('2027-01-04.md', ok), file('2026-12-28.md', ok)]).map((d) => [d.n, d.date]), [[1, '2026-12-28'], [2, '2027-01-04']]);
  assert.throws(() => loadDays([file('2027-02-30.md', ok)]), /date/);
  assert.throws(() => loadDays([file('2027-01-05.md', ok)]), /Monday/);
  assert.throws(() => loadDays([file('2027-01-04.md', 'title: t\nkind: post')]), /kind/);
  assert.throws(() => loadDays([file('2027-01-04.md', 'title: t\nkind: link\nurl: javascript:alert(1)')]), /https/);
  assert.throws(() => loadDays([file('2027-01-04.md', 'title: t\nkind: video\nurl: https://vimeo.com/1')]), /YouTube/);
});

test('a draft takes the next free Monday, and repeats are refused', () => {
  const link = (u) => `---\ntitle: t\nkind: link\nurl: ${u}\n---\nbody`;
  const files = [{ name: '2027-01-04.md', text: link('https://a.com/1') }, { name: '2027-01-11.md', text: link('https://a.com/2') }];
  const next = (today) => place(files, link('https://a.com/3'), today).name;
  assert.equal(next('2026-12-24'), '2026-12-28.md');
  assert.equal(next('2026-12-28'), '2027-01-18.md');
  assert.throws(() => place(files, link('https://a.com/1'), '2026-12-24'), /already on 2027-01-04/);
  assert.throws(() => place(files, link('http://a.com/3'), '2026-12-24'), /https/);
});
