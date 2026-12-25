# pyog.uk

One thing a week to help you focus on becoming who and what you want to be.

## Add a week

Posts go live on Mondays. Add a file to `content/days/` named for a Monday, such as `2027-01-04.md`. It goes live at 6am UK time that day, and joins the archive straight away. In a week with no file, the latest one stays up.

Everything in `content/days/` has been approved by Adam. Drafts are kept out of this repository until he approves them.

```
---
title: Let them
kind: video
url: https://www.youtube.com/watch?v=P91b4civBxA
creator: Mel Robbins
length: 12 min
---
A line or two on why it matters.
```

`kind` is `video` (a YouTube link), `link` (someone else's article) or `article` (written here, with no `url`). `length` is optional.

`creator` is the handle for social media, such as `@MikeIsraetelMakingProgress`. Use a name when there is no clear handle.

Add `early: true` to put a post live straight away while it still shows its Monday date. Only do that for the next one in line.

Weeks are numbered in date order, and share links use that number. Don't slot a new week in before one that is already live, or the numbers shift.

This repository is public, so upcoming weeks can be read here before they go live.

Once a draft is approved, `node queue.mjs draft.md` gives it the next free Monday. It checks the draft and refuses a link that has been used before. `node queue.mjs` on its own lists what's coming up. Drafts waiting for approval stay out of this repository.

## The philosophy article

Write it in `content/philosophy.md`, then delete the `placeholder: true` line.

## Look

Colours are at the top of `static/style.css`. The rotating headlines are at the top of `build.mjs`.

## Run it

`npm ci && npm test && npm run build` writes the site to `dist/`.
