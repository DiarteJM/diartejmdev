# 2. Write case studies as Markdown, checked by the build

## Status

Proposed, 2026-12-31

## Context

Every case study answers the same eight questions. Some describe client work, and this
repository is public, so a draft committed here is already published. The v1.1 assistant
will need the same text, split by section.

## Decision

Each case study is a Markdown file with a short block of details. The build reads the
files, checks them against one list of sections, and stops if anything is missing or
unexpected. Drafts have their own file name, `*.draft.md`, which Git ignores and builds
skip.

## Consequences

- A case study can't be published without saying how it was verified, how security was
  handled and how AI was used.
- Drafts exist only on the author's computer and need their own backup.
- Raw HTML in the files is refused, so content can't add scripts to a page.
- Three packages are added: `react-markdown`, `yaml` and `zod`. They run during the
  build and send no code to the browser.
- The checks cover structure. A person still checks claims and anonymity.

## Alternatives considered

- **A `draft: true` setting in the file:** one forgotten line would publish a draft, and
  the file would sit in the public repository either way.
- **MDX:** lets content run code, which these pages don't need.
- **React components:** type-checked, but harder to write in and to split into passages.
