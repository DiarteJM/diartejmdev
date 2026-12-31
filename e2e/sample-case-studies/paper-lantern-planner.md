---
title: "Sample: the Paper Lantern planner"
summary: Made-up content that exercises the case study template. The festival, the app and the result are fictional.
role: Invented for this test
kind: learning
order: 1
---

## Problem

The fictional Paper Lantern Festival plans its stalls on one long sheet of paper.
Two stalls often end up in the same place.

## Constraints

- One volunteer keeps it running.
- It has to work on an old phone with a poor connection.

## Decisions

### Keep the plan in one file

**Context:** one person edits the plan at a time.
**Choice:** a single file, with no database.
**Cost:** two people can't edit at once.

### Refuse a clash

Saving fails when two stalls overlap, instead of showing a warning that is easy to miss.

## How it was verified

The pretend tests cover stalls that touch, overlap and share a corner:

```ts
// ## This line is code, not a section heading.
expect(overlaps({ stall: "lanterns", from: 1, to: 4 }, { stall: "tea-and-dumplings", from: 3, to: 6 })).toBe(true);
```

## Security

The plan holds no personal details. See the [OWASP Top Ten](https://owasp.org/www-project-top-ten/)
for an example of a link inside a section.

<!-- Comments like this one must never reach the page. -->

## How AI was used and checked

No AI was used, because none of this was built.

## Result

There is no result to report. A real case study would say only what can be backed up.

## What I learned

A long word must not widen the page on a phone:
`paper-lantern-planner-configuration-with-a-deliberately-long-name-that-never-seems-to-end`
