# diartejmdev

The source for [diartejm.dev](https://diartejm.dev), the DiarteJM portfolio site.
The site is in early development and not launched yet.

Built with Next.js and strict TypeScript, exported as static files.

## Run it

Requires Node 24.15 or later in the 24.x line, or 22.22.2 or later in the 22.x line.
With nvm, `nvm install` picks the right version.

```sh
npm ci
npm run dev
```

## Check it

```sh
npm run lint
npm run typecheck
npm test
npm run build      # writes the site to out/
npx playwright install chromium   # first time only
npm run test:e2e   # tests the files in out/
```

Every pull request runs these checks in GitHub Actions, along with a dependency
audit, a secret scan and CodeQL.

## Deploy it

Merging to `main` deploys a private preview to Cloudflare Workers, behind a login.
[docs/deploying.md](docs/deploying.md) covers the settings it needs,
rollback and what changes at launch.

## Decisions

Architecture decisions are recorded in [docs/adr](docs/adr).
