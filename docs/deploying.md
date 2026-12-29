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

## One-time setup

The order matters: the login exists before the site does.

1. **Create the Worker.** In Cloudflare, create a Worker named `diartejmdev` from the
   Hello World template. It holds no site content yet.
2. **Put it behind the login.** On the Worker's Access tab, protect all traffic and
   allow Cloudflare account members. Don't use the email domain option with a public
   email provider: it would let in everyone who uses that provider.
3. **Let the smoke test in.** In Zero Trust, create a service token. Add a policy for
   that token to the Worker's Access application, with the action Service Auth.
4. **Create the deploy token.** Create an account API token (not a user token) with
   the Workers Editor role on the `diartejmdev` Worker only.
5. **Save the settings in GitHub.** Create an environment named `preview`, limit it to
   the `main` branch, and add:

   | Name | Kind | Value |
   | --- | --- | --- |
   | `CLOUDFLARE_API_TOKEN` | Secret | The token from step 4 |
   | `ACCESS_CLIENT_ID` | Secret | The service token's client ID |
   | `ACCESS_CLIENT_SECRET` | Secret | The service token's client secret |
   | `CLOUDFLARE_ACCOUNT_ID` | Variable | The Cloudflare account ID |
   | `SITE_URL` | Variable | The Worker's `https://diartejmdev.….workers.dev` address |

Leave Cloudflare's own Git integration off, or every merge deploys twice.
