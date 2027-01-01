# Writing a case study

Each case study is one Markdown file in `content/case-studies`. The file name becomes
the address: `my-project.md` is published at `/case-studies/my-project`.

## Drafts

Name a draft `my-project.draft.md`. Git ignores it, builds skip it, and only
`npm run dev` on your computer shows it. Nothing backs it up, so keep a copy.

To publish, rename it to `my-project.md`, then commit it. This repository is public, so
the commit is the moment of publishing, not the deploy. For client work, check first
that you're allowed to share it.

## The format

```md
---
title: What the page is called
summary: One or two sentences, also used by search engines
role: What you did on it
kind: personal
order: 1
---

## Problem
## Constraints
## Decisions
## How it was verified
## Security
## How AI was used and checked
## Result
## What I learned
```

`kind` is `client`, `personal` or `learning`, and readers see it as a label.

Use `###` headings inside a section, for example one for each decision. `order` sets the
place in the list, lowest first.

Notes in `<!-- comments -->` never reach the page, but once the file is committed anyone
can read them on GitHub.

The build fails, and says why, if a section is missing, empty, misspelled or still has a
`TODO` or `TBD`. It can't tell whether a claim is true or a client can be recognized.
That check is yours.
