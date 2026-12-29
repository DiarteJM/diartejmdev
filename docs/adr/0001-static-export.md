# 1. Ship v1 as a static export

## Status

Proposed, 2026-12-29

## Context

Version 1 is a home page, an about page, case studies and contact links. None of
it needs code that runs per request. The site is maintained by one person and
should cost little to host. Its code is public and part of the portfolio.

## Decision

Build with Next.js using `output: "export"` and serve the generated files from
Cloudflare Workers static assets, with no Worker script in v1.

## Consequences

- There is no application server to patch, monitor or attack.
- Next.js features that need a server are unavailable, including Server Actions,
  `headers()`, redirects and default image optimization.
- Security headers must come from Cloudflare's `_headers` file.
- A content security policy can't use per-request nonces, so inline scripts will
  be allowed by hash, generated after each build.
- The v1.1 assistant needs a server-side endpoint. It can be added to the same
  Cloudflare project as a Worker script without changing how pages are built.

## Alternatives considered

- **Full Next.js on Workers through vinext:** Cloudflare's recommended route for
  server features, but in beta, and v1 has no use for a server.
- **Cloudflare Pages:** also serves static files. Workers was chosen so the
  assistant endpoint can live in the same project later.
