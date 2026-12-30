# Deploying

Until launch, the site is a private preview on Cloudflare Workers. Only people
allowed by Cloudflare Access can open it.

## How a deploy works

Merging to `main` runs every check, then deploys the exact files that were tested.
The deploy job:

1. Stops unless a visitor without a login is sent to the login page.
2. Deploys.
3. Checks the login again.
4. Opens the site with a service token and checks the home page, the 404 page, the
   security headers and that the live version is this commit.

If step 3 fails, the site may be public. Turn off its `workers.dev` address in
Cloudflare (the Worker, then Settings, then Domains & Routes) before anything else.

## Rolling back

In GitHub, open Actions, then "Roll back", then "Run workflow" on `main`. Leave the
version empty to return to the previous one. The run lists recent versions and
proves that a different one is live afterwards.

A rollback waits for any merge that is still being checked or deployed. Don't merge
while one is waiting: GitHub keeps only one waiting run, so it would cancel the
rollback.

A rollback doesn't change `main`. The next merge deploys `main` again, so revert the
bad commit too.

## What the deploy needs

These live in GitHub, in the `preview` environment, which only `main` can use. If a
deploy fails after a token expires or is replaced, start here.

| Name | Kind | What it is |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Secret | Account API token that can edit the `diartejmdev` Worker and nothing else |
| `ACCESS_CLIENT_ID` | Secret | Service token ID that lets the smoke test through the login |
| `ACCESS_CLIENT_SECRET` | Secret | The secret for that service token |
| `CLOUDFLARE_ACCOUNT_ID` | Variable | The Cloudflare account that holds the Worker |
| `SITE_URL` | Variable | The Worker's `https://diartejmdev.….workers.dev` address |

The login came before any site content, and the deploy job stops if it's missing. Keep
Cloudflare's own Git integration off, or every merge deploys twice.

## What changes at launch

The deploy is built to keep the site private, so it needs these updates before the
site goes public:

- **Domain:** attach `diartejm.dev` to the Worker and redirect `www` to it. The deploy
  token can't do this, because it has no access to domains.
- **`SITE_URL`:** change it to `https://diartejm.dev`. `scripts/smoke.ts` only
  accepts the `workers.dev` address today, and the address check in `ci.yml` only
  knows the addresses that Wrangler reports.
- **Login:** remove it from the public address, and change the deploy and rollback
  checks that stop when the site isn't private.
- **Service token:** delete it and its two secrets once no check uses them.
- **Search engines:** remove `X-Robots-Tag: noindex` from `public/_headers`, and from
  the tests that expect it.
