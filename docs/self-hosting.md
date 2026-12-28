# Self-hosting with Docker

BuddyBudget runs with one command on any machine with Docker (Linux, macOS, Windows with WSL2). The compose file starts the app, Postgres, Redis and a scheduler for the periodic jobs. You need no email server or external account to start. Personal mode opens one account automatically on this computer; server mode uses email and password.

> **Images**: every release publishes public images on ghcr.io for amd64, with the version tag and `latest`. arm64 images (Raspberry Pi, Apple silicon servers) are published only when the maintainers enable them (see the end of this page); until then, on arm64, build from source.

## Up and running

You need Docker with the Compose v2 plugin. The wizard uses Node.js 24 or later, or a temporary Node container when Node is unavailable. `--defaults` also requires `openssl`.

```bash
git clone https://github.com/YonderUrik/buddy-budget.git
cd buddy-budget
./scripts/selfhost-init.sh --start
```

Open <http://localhost:3000>. The migrations run on their own (`migrate` service) and the app is ready in about a minute (`docker compose ps` shows `healthy`).

Choose **Just me, on this computer** for automatic personal access, or **On a server or shared with others** for authenticated access. The wizard configures optional API keys, checks credentials without paid AI calls or test emails, saves private secrets atomically, and waits for readiness before showing the URL. OpenRouter enables the AI worker automatically. Settings shows which services are configured.

For unreleased code or an arm64 machine, use `./scripts/selfhost-init.sh --build`. Keep setup, API-key changes and startup in that same checkout. If a development server already uses port 3000, choose another local port in the wizard, such as 3100, and open the exact address printed by the launcher. With configuration already saved, use `./scripts/selfhost-start.sh --build`. Without a startup option, the installer saves configuration only. `--defaults` saves a minimal server configuration without prompts.

In server mode the first page is «Crea il primo account» ("Create the first account"): name, email, password (at least 10 characters). That account is yours. After it, nobody else can sign up unless you allow it (below). Onboarding then asks for country, language and currency.

Behind a domain, select server mode and enter its HTTPS address in the wizard (see «HTTPS and domain»).

Personal mode requires a fresh database or the existing personal owner, `APP_BIND=127.0.0.1`, and a matching loopback HTTP address. It rejects foreign hosts, origins and cross-site requests. To move that account to server mode, rerun setup, select server, and enter a real owner email. Data and the account ID are preserved; automatic sessions are revoked. If password login is enabled, set the owner password with `docker compose run --rm migrate pnpm auth:reset-password you@example.com` before signing in.

## Accounts

One install can hold several people. Each account has its own data (accounts, transactions, investments, settings) and nobody sees anyone else's. An account shared by several people (a household) does not exist yet.

| You want to | Do this |
|---|---|
| Add one person without opening signups (recommended) | `docker compose run --rm migrate pnpm auth:create-user name@example.com Name`. It prints a password: give it to them, they sign in and change it in Impostazioni → Account → Password |
| Let people sign up by themselves | `ALLOW_SIGNUPS=true` in `.env`, then `docker compose up -d`. The sign-in page then offers «Crea un account» to anyone who can reach the app: when everyone is in, empty the line and run `docker compose up -d` again |
| Reset a forgotten password (no email service) | `docker compose run --rm migrate pnpm auth:reset-password name@example.com` (prints a new password and signs the account out everywhere) |
| Change your password | Impostazioni → Account → Password (at least 10 characters) |
| Delete an account | The person does it from Impostazioni → Zona pericolosa |

With an email service configured, «Password dimenticata?» on the sign-in page emails a reset link instead, and the emailed sign-in link is offered next to the password. `AUTH_PASSWORD=false` turns password sign-in off (emailed link only, needs email).

## Local Docker testing

Use this workflow when someone needs to try a change in a browser before release. If you are preparing the preview for a tester, set up the account and verify the workflow yourself before handing it over.

### Start a preview of the checkout

1. Use the root of the checkout or worktree that contains the change. Start Docker and check `docker ps` and `docker compose ls`. On Windows with Docker Desktop, run the shell commands below from WSL2 with Docker integration, or from Git Bash with access to the Docker CLI.
2. In a fresh preview checkout, generate a private `.env` from `deploy/selfhost/env.example` with `./scripts/selfhost-init.sh --defaults` (requires `openssl`). The command leaves an existing `.env` untouched; reuse it only if it belongs to this preview. Never copy a production configuration or database, and leave external service credentials empty unless the test specifically requires them.
3. Edit the preview's `.env`. Pick a free high port and a project name unique to this preview; the values below are examples. Keep Postgres and Redis on the Compose network. Use the same Compose project and checkout for every command in this procedure. Run from a shell without conflicting exported Compose or app variables, which take precedence over `.env`.

   ```dotenv
   COMPOSE_PROJECT_NAME=bb-preview-my-change
   APP_BIND=127.0.0.1
   APP_PORT=11439
   APP_URL=http://localhost:11439
   SELFHOST_AUTH_MODE=server
   AUTH_PASSWORD=true
   ALLOW_SIGNUPS=
   ```

4. Build and verify readiness. The launcher uses `docker-compose.yml` and `deploy/selfhost/compose.build.yml` to build the production app and migrator from this checkout, apply migrations, and wait for the services. A published `latest` image does not include unreleased code. If two previews share the Docker engine, coordinate their source build/start operations: separate Compose projects isolate containers and volumes, but the build override uses shared local image tags.

   ```bash
   ./scripts/selfhost-start.sh --build
   docker compose ps
   curl --fail --show-error http://localhost:11439/api/health/ready
   ```

   Use the URL printed by the launcher (with your actual port) in both the readiness check and the browser. `localhost` and `127.0.0.1` are different login origins. The link is for a browser on the Docker host; a remote sandbox's loopback URL is not usable on the tester's computer.

### Create the tester's account

For onboarding or a clean account, create the first account in the browser («Crea il primo account») or run the supported CLI, which prints the generated password once:

```bash
docker compose -f docker-compose.yml -f deploy/selfhost/compose.build.yml \
  run --rm migrate pnpm auth:create-user preview.tester@example.com "Preview Tester"
```

For quick sample transactions, finish onboarding and choose «Esplora con dati d'esempio» in Panoramica. For the fuller Giulia Demo dataset, use the following **instead of creating an account**, on a fresh, migrated preview database. The seed creates `giulia.demo@example.com` without a password; the standard password reset command sets one and closes any old sessions:

```bash
docker compose -f docker-compose.yml -f deploy/selfhost/compose.build.yml \
  run --rm migrate pnpm demo:seed
docker compose -f docker-compose.yml -f deploy/selfhost/compose.build.yml \
  run --rm migrate pnpm auth:reset-password giulia.demo@example.com
```

Do not reseed a database the tester is already using. For a particular case not covered by the sample data, prepare it with the app or a supported import using fictitious data. Use the self-hosted account commands for credentials; `SELFHOST_OWNER_EMAIL` does not set a password, and the preview does not need SQL edits to authentication tables.

### Verify, hand over and clean up

1. Sign in with the tester's actual credentials in a fresh browser session. Navigate from Panoramica to the changed section and exercise the requested interaction with the prepared data. Confirm it is interactive and check for browser errors; an HTTP 200 or the readiness probe alone does not verify the workflow.
2. Give the tester the exact clickable URL, test email, temporary password privately, and concise steps that identify what to open and what to expect. Keep the stack running while the tester needs it. If the tester asked to review before a PR is opened, wait for their approval.
3. When review is finished, run `./scripts/selfhost-uninstall.sh` from the same checkout with the same project setting. It removes the preview's containers and network while keeping its Postgres volume and `.env`. Do not purge data without explicit approval or stop other Compose projects.

If a preview fails, check `docker compose ps -a` and `docker compose logs --tail=50 app migrate postgres redis`. For a stuck build or a failing Docker API, check Docker Desktop's engine and memory before retrying; run only one heavy build at a time and coordinate any engine restart or resource change with the user, as it can affect other stacks. For a page stuck compiling under `next dev`, hand over the prebuilt production preview above. If dates disagree near midnight, check the browser and app container time zones before diagnosing an application issue: use a matching browser time zone for automation, or pass `TZ` to the `app` service through a local Compose override for a manual preview (`.env` alone does not inject it).

## What works without external services

Everything that is about your data: accounts and transactions, categories and rules, budgets, CSV import from IBKR, DEGIRO, Trade Republic and Fineco, investments with prices from free sources, debts, pension, goals and analytics. The `cron` service updates prices and net worth snapshots at 06:30, 17:30 and 22:30 UTC.

| Integration | Variables in `.env` | Without it |
|---|---|---|
| Email (any SMTP server, or Resend) | `SMTP_URL` + `EMAIL_FROM`, or `RESEND_API_KEY` + `EMAIL_FROM` | No emails: no reset or sign-in links, no price alerts, summaries or reminders. Everything else works |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | The Google button is not shown |
| AI (OpenRouter) | `OPENROUTER_API_KEY`, and `COMPOSE_PROFILES=ai` for the CSV import worker | No category suggestions, no «Chiedi all'AI» in «Cerca» (the rules still read sentences), no import of other banks' CSVs (the broker exports above still import) |
| Banks (GoCardless) | `GOCARDLESS_SECRET_ID`, `GOCARDLESS_SECRET_KEY` (new connections open by default; `BANK_CONNECTIONS_OPEN=false` allows only renewals) | No linked bank accounts: manual accounts and CSV import |
| Interactive Brokers (Flex Web Service) | `DATA_ENCRYPTION_KEY` (tokens are stored encrypted); open by default, `IBKR_FLEX_CONNECTIONS_OPEN=false` hides it. The `cron` service syncs connections hourly, each about once a day | No automatic IBKR sync: upload the Activity Statement CSV from «Importa un file» |
| In-app reports | `SUPPORT_EMAIL_TO` (needs email) | «Scrivici» answers that reports are off on this install |

Every OpenRouter request asks for zero data retention endpoints only (`provider.zdr`), so a model with no such endpoint fails instead of falling back to one that keeps data. You can also turn ZDR on for all models in your OpenRouter account (Settings → Privacy); the two combine, either one is enough.

GoCardless stopped accepting new Bank Account Data sign-ups in July 2025: bank sync works only if you already have keys.

**SMTP examples** (special characters in the password must be URL-encoded, `@` → `%40`):

```
SMTP_URL=smtps://you%40gmail.com:app-password@smtp.gmail.com:465
SMTP_URL=smtp://user:password@smtp.example.com:587
EMAIL_FROM=BuddyBudget <budget@example.com>
```

After changing `.env`, run `docker compose up -d`: the boot line `app.instance.configured` in `docker compose logs app` shows what is on, e.g. `self-hosted password=on link=email google=off email=smtp signups=first-account`.

Not part of a self-hosted install: the read-only public demo, deleting accounts unused for 90 days, product analytics, and the Terms of the hosted service (whoever runs the install is responsible for it).

## HTTPS and domain

The compose file publishes the app only on `127.0.0.1`. To use it from other devices, put it behind a reverse proxy with HTTPS and set `APP_URL=https://budget.example.com` in `.env`, then `./scripts/selfhost-start.sh`. Use server mode for network access. Sign-in works only from the address in `APP_URL`. Example with [Caddy](https://caddyserver.com) (automatic certificate), `Caddyfile`:

```
budget.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Traefik, nginx or a tunnel (Cloudflare Tunnel, Tailscale) work just as well, forwarding to `127.0.0.1:3000` with the `X-Forwarded-*` headers.

On a home network without a domain: `APP_BIND=0.0.0.0` and `APP_URL=http://<the machine's IP>:3000`, and always open the app at that address.

## Updating

```bash
git pull                 # new compose file and scripts, if any
docker compose pull
docker compose up -d
```

The migrations run before the app. To pin a version, set `BUDDYBUDGET_VERSION=0.79.0` in `.env` ([releases](https://github.com/YonderUrik/buddy-budget/releases)). Take a backup before updating.

## Uninstall or start over

`./scripts/selfhost-uninstall.sh` removes the containers and network while keeping the database and `.env`. Restart with `./scripts/selfhost-start.sh` (add `--build` for this checkout).

`./scripts/selfhost-uninstall.sh --purge` also deletes the database volume and `.env` after you type `DELETE`. Back up first. `--purge --yes` is an explicit unattended deletion. Source files, `.env.local`, images, build cache and other Compose projects are retained. If Docker removal fails, configuration is kept.

## Backup and restore

All data is in the Postgres volume `postgres-data`.

```bash
# backup (compressed, restorable on any Postgres 17)
docker compose exec -T postgres pg_dump -U buddybudget -Fc buddybudget > buddybudget-$(date +%F).dump

# restore onto an empty instance (after `docker compose up -d postgres`)
docker compose exec -T postgres pg_restore -U buddybudget -d buddybudget --clean --if-exists < buddybudget-2026-10-10.dump
```

Schedule the backup with the system `cron` and copy the files off the machine. Keep `.env` too: losing `BETTER_AUTH_SECRET` only signs everyone out. If you set `DATA_ENCRYPTION_KEY` (descriptions and notes encrypted in the database, optional), keep it apart from the backups: without it they cannot be read. Data saved before setting it is encrypted with `docker compose run --rm migrate pnpm db:encrypt-fields --execute`. In the app, Impostazioni → Esporta i dati downloads a readable ZIP of your data.

## External Postgres

Remove the `postgres` service and its `depends_on`, and put your database URL in `DATABASE_URL` (in `x-app-env` and in the `migrate` service). With TLS use `?sslmode=require`; without `sslmode` the app requires TLS.

## Building from source

```bash
docker compose -f docker-compose.yml -f deploy/selfhost/compose.build.yml up -d --build
```

The build downloads the fonts from Google, so it needs internet access.

## Common problems

- **`POSTGRES_PASSWORD is missing`**: there is no `.env`; run `./scripts/selfhost-init.sh`.
- **`app` stays `unhealthy`**: `docker compose logs app`. A line listing invalid variables names them (for example `APP_URL` without `http://`, or `SMTP_URL` not starting with `smtp://`/`smtps://`).
- **Sign-in fails with "invalid origin" or loops back to the login**: the address in the browser is not `APP_URL` (different host, port, or `http` instead of `https`).
- **Locked out with no email service**: `docker compose run --rm migrate pnpm auth:reset-password you@example.com`.
- **«Su questa installazione non si possono creare nuovi account»**: signups are closed after the first account; see «Accounts».
- **No emails arrive**: `docker compose logs app | grep email` shows the error type (`smtp_EAUTH` = wrong user or password, `smtp_ECONNECTION` = wrong host or port).
- **Prices not updating**: `docker compose logs cron`; the jobs run at the UTC times above.

## For those who publish the images (maintainers)

The images are on GitHub Container Registry (`ghcr.io/yonderurik/buddy-budget`, `buddy-budget-migrate`, `buddy-budget-csv-worker`): free, no pull limits for public packages, same permissions as the repo. Why: `docs/decisioni/2026-10-10-self-hosting-docker.md`.

Every release publishes amd64 images with the version tag and `latest`. To also publish arm64:

1. Repo → Settings → Secrets and variables → Actions → **Variables** → `SELFHOST_IMAGES` = `true`. From the next release the images are multi-architecture (arm64 built with QEMU, slower CI), with SBOM.
2. Keep the packages public (profile → Packages → package → Package settings → *Change visibility* → **Public**); a new package starts private.
3. Check: `docker pull ghcr.io/yonderurik/buddy-budget:latest` while logged out, and `docker buildx imagetools inspect` for both architectures.

Deleting the variable goes back to amd64 only.
