# System overview

BuddyBudget is one Next.js App Router application that turns a user's bank data, investment transactions, debts and pension snapshots into one net worth figure and the screens around it. The browser talks only to Route Handlers under [`app/api/`](../../app/api/). These read and write Postgres through Drizzle and use Redis for ephemeral state. Pages under [`app/`](../../app/) compose React components from [`components/`](../../components/). Domain logic and pure calculations live in [`lib/`](../../lib/). The marketing site is a separate static project in [`landing/`](../../landing/). Deployment manifests are in the separate `buddy-budget-infra` repository.

> This is a living document: it describes the code as it is. Change it in the same PR that changes the behaviour it describes.

## 1. Overview

| Stage | Input | Output | Code |
|---|---|---|---|
| Edge gate | Every request except static assets | Redirect, 401/403, or pass-through | [`proxy.ts`](../../proxy.ts) `proxy` |
| Page render | Route under `app/(app)` or `app/(auth)` | Server-rendered shell + client components | [`app/(app)/layout.tsx`](../../app/(app)/layout.tsx), [`app/(auth)/layout.tsx`](../../app/(auth)/layout.tsx), [`app/layout.tsx`](../../app/layout.tsx) |
| Client data | User interaction | `fetch` to `/api/*`, cached by TanStack Query | [`lib/queries/`](../../lib/queries/), [`components/query-provider.tsx`](../../components/query-provider.tsx) |
| Route handler | HTTP request | JSON response | `app/api/**/route.ts`, wrapped by [`lib/observability/with-route.ts`](../../lib/observability/with-route.ts) `withRoute` |
| Validation | JSON body | Typed input or 400 | [`lib/validation/`](../../lib/validation/) (zod) |
| Domain logic | Typed input, rows | Rows to write, views to return | `lib/<feature>/`, pure engines in [`lib/calc/`](../../lib/calc/) |
| Persistence | Drizzle queries | Postgres rows | [`lib/db/client.ts`](../../lib/db/client.ts), [`lib/db/schema/`](../../lib/db/schema/) |
| Ephemeral state | Jobs, caches, rate limits, heartbeats | Redis keys with TTL | [`lib/redis/client.ts`](../../lib/redis/client.ts) |
| Background work | `after()`, CronJobs, CSV worker | Data written later | [background-jobs.md](background-jobs.md) |
| Signals | Every route and job | JSON logs, Prometheus metrics, Umami events | [`lib/observability/`](../../lib/observability/), [`lib/analytics/`](../../lib/analytics/) |

```text
 browser ── HTTPS ──► Cloudflare Tunnel ──► Traefik ──► app pod (Next.js standalone, 2-4 replicas)
                                                          │  proxy.ts → page or route handler
                                                          ├──► Postgres (CloudNativePG)   via postgres.js + Drizzle
                                                          ├──► Redis                       via ioredis
                                                          └──► external: GoCardless, Yahoo and other price sources,
                                                               Resend or SMTP, OpenRouter, Logo.dev, Umami
 k8s CronJobs ── curl + CRON_SECRET ──► /api/cron/*
 csv-worker pod ── polls personal_import_jobs in Postgres
 ArgoCD PreSync Job ── pnpm db:migrate ──► Postgres, before each rollout
```

## 2. Principles

**P1 — Route Handlers only, no Server Actions.** All writes go through `app/api/**/route.ts`. The client calls them with `fetch` inside TanStack Query hooks in `lib/queries/`.

**P2 — Every route is wrapped by `withRoute` with a static name.** All 118 `route.ts` files export their methods as `withRoute("<resource>.<action>", handler)`. The name becomes a metric label, so it never contains ids.

**P3 — Every query is scoped by the session user.** Authenticated handlers call `auth.api.getSession`, return 401 without a session, call `bindRequestUser(session.user.id)`, and filter by `userId`. `sessionOrUnauthorized` in [`lib/account/route-session.ts`](../../lib/account/route-session.ts) packages the same three steps.

**P4 — Derived figures are computed, not stored.** Positions, schedules and projections are recalculated from transactions, events and assumptions by pure functions in `lib/calc/` and feature folders. Stored history (net worth snapshots, prices) is either a daily record or a cache that can be rebuilt.

**P5 — Schema changes only through committed migrations.** `drizzle-kit generate` writes SQL into [`lib/db/migrations/`](../../lib/db/migrations/). Production applies them with a separate migrator image before the new app version starts.

**P6 — Ephemeral or cross-pod state goes to Redis, never to pod memory.** Job progress, cron heartbeats, rate-limit counters and provider caches are Redis keys. Pods can be replaced at any time.

**P7 — Country and language are independent.** `productCountry` decides which financial features exist. `language` changes only text and number formatting. One central function, `isCountryPathAvailable`, gates routes for both pages and APIs.

**P8 — Optional integrations degrade, they do not break.** [`lib/env.ts`](../../lib/env.ts) requires only `DATABASE_URL`, `REDIS_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_URL` and `CRON_SECRET`. Without Google the Google button is hidden, without an email service sign-in uses a password (see §4.3), without GoCardless only manual accounts and imports exist, without `DATA_ENCRYPTION_KEY` fields are stored in plain text.

## 3. Data model

The schema is split by area in [`lib/db/schema/`](../../lib/db/schema/) and re-exported from [`index.ts`](../../lib/db/schema/index.ts). User-owned tables have a `user_id` referencing `auth_user` with `on delete cascade`. Two references use `set null` instead: `bank_connection_attempts.user_id`, kept to count GoCardless slots after a deletion, and `instruments.created_by_user_id`. Tables shared across users (instruments and their prices, FX rates, inflation and interest rates) have no owner.

| Schema file | Tables | Domain doc |
|---|---|---|
| `auth.ts` | `auth_user`, `auth_session`, `auth_account`, `auth_verification` | this page, §4.3 |
| `accounts.ts`, `transactions.ts`, `budgets.ts` | `accounts`, `transactions`, `budgets` | [bank-sync-and-imports.md](bank-sync-and-imports.md) |
| `bank-connections.ts` | `bank_connections`, `bank_account_links`, `bank_connection_attempts`, `gocardless_token` | [bank-sync-and-imports.md](bank-sync-and-imports.md) |
| `categories.ts`, `categorization-*.ts` | `categories`, `categorization_rules`, `categorization_suggestions`, `categorization_runs`, `categorization_run_items` | [categorisation.md](categorisation.md) |
| `investments.ts` | `instruments`, `instrument_symbols`, `instrument_prices`, `user_instrument_prices`, `fx_rates`, `investment_portfolios`, `investment_transactions`, `investment_plans`, `inflation_index`, `instrument_profiles`, `user_instrument_breakdowns`, `investment_targets`, `interest_rates`, `user_instrument_settings`, `investment_tax_carryforwards`, `instrument_dividends`, `user_dismissed_dividends`, `user_watchlist_items`, `user_price_alerts` | [investments.md](investments.md), [market-data.md](market-data.md), [taxes.md](taxes.md) |
| `broker-statements.ts`, `broker-import-accounts.ts`, `import-format-profiles.ts`, `personal-imports.ts` | `broker_statements`, `broker_import_accounts`, `import_format_profiles`, `personal_formats`, `personal_parsers`, `personal_import_jobs`, `personal_import_receipts` | [bank-sync-and-imports.md](bank-sync-and-imports.md) |
| `debts.ts` | `debts`, `debt_events` | [debts.md](debts.md) |
| `pension.ts` | `pension_funds`, `pension_snapshots` | [pension.md](pension.md) |
| `net-worth-snapshots.ts` | `net_worth_snapshots` | [net-worth.md](net-worth.md) |
| `analytics.ts`, `goals.ts`, `financial-plans.ts` | `analytics_assumptions`, `goals`, `goal_sources`, `financial_plans` | [analytics-and-goals.md](analytics-and-goals.md) |
| `subscriptions.ts`, `notifications.ts` | `subscriptions`, `notification_preferences`, `notification_log` | [background-jobs.md](background-jobs.md) for the notifications cron |

`auth_user` carries the app's own profile fields, declared to better-auth as `additionalFields` with `input: false` so that `/api/auth/update-user` cannot set them: `productCountry` (default `IT`), `language` (default `it`), `currency` (default `EUR`), `onboardingCompleted`, `homePage`, `hideAmounts`, `deletionScheduledAt`, `legalAcceptedAt`, `legalAcceptedVersion`.

Redis holds no data that cannot be lost. The key families are listed in §4.6.

## 4. How it works

### 4.1 Component layers

```text
app/                     layer 3  routes: pages and layouts orchestrate the layers below
components/domain/<x>/   layer 2  financial UI, one folder per feature, each with an index.ts barrel (27 folders)
components/layout/       layer 2  shell, sidebar, bottom nav, mobile top bar; barrel index.ts
components/motion/       shared   animated number, text morph, animated list, MotionProvider
components/ui/           layer 1  shadcn primitives on @base-ui/react
lib/                     no React components except providers/contexts (localization, analitiche, pension)
```

The dependency direction is enforced by convention, not by a lint rule. As of today `components/layout/` imports no domain component, and nothing under `components/` or `lib/` imports from `app/`. `components/ui/` is not dependency-free: `button.tsx` uses `components/motion/text-morph`, `dialog.tsx`, `alert-dialog.tsx` and `popover.tsx` use `lib/motion/sheet` (bottom sheets on the phone), `popover.tsx` uses `lib/hooks/use-media-query`, and `chart.tsx` uses `lib/localization/provider`.

Providers mounted in [`app/layout.tsx`](../../app/layout.tsx), outermost first: `LocalizationProvider` (profile from `getLocaleProfile`), `QueryProvider` (one `QueryClient` per browser session, default options), `ThemeProvider` (`next-themes`, class strategy, system default), `MotionProvider`. The Umami script is loaded from `/stats/script.js`.

[`app/(app)/layout.tsx`](../../app/(app)/layout.tsx) adds `PrivacyProvider` (hide amounts, initial value from `session.user.hideAmounts`), `OverviewSectionsProvider` (the sections of Panoramica, §4.21), `QuickReportProvider` (the «Scrivici» — "Write to us" — support sheet), `BackHistoryRecorder`, `AttentionShell` (sidebar and bottom nav; no count badge on Liquidità since 2026-10-19, transactions to decide show only inside the section), `DemoBannerContainer`, `StartProgressWatcher` (the «done, next» toast of the first steps, §4.12), `VisitHeartbeat` (the visit behind «Dall'ultima visita», §4.17), and the global `SyncProgressIndicator` with `PersonalImportIsland`.

On desktop the sidebar ([`components/layout/sidebar.tsx`](../../components/layout/sidebar.tsx)) is a column of separate cards ("islands"): the menu, and at the bottom a one-row account card (avatar and first name opening the account menu, which also holds the e-mail and the build version, plus the eye that hides the amounts, «Scrivici» and collapse buttons). The summary modules it used to carry (net worth, due dates, FIRE, watchlist) are sections of Panoramica since 2026-12-31 (§4.21). The active item is a yellow pill that slides between items (`layoutId`); on hover a grey pill slides behind the list with `HoverHighlight` from `components/motion` (`stretch`: the leading edge arrives first and pulls the trailing one, never taller than 1.4 times the item; it jumps without motion under reduced motion). The same highlight replaces the per-row hover in the other vertical lists of links (Impostazioni index, Investimenti positions and titles, Analisi categories, language chooser, instrument search). The phone drawer, used only when the bottom bar is off, keeps the single full-height panel.

### 4.2 Request lifecycle

1. **[`proxy.ts`](../../proxy.ts)** runs on every path except static assets (`_next/static`, `_next/image`, icons, manifest, brand and instrument icons). In order:
   - `/login` with a valid session redirects to `safeRedirectPath(?redirect)`.
   - Public prefixes pass: `/login`, `/reimposta-password`, `/api/auth`, `/api/health`, `/api/legal`, `/api/cron`, `/api/metrics`, `/api/email`, `/disiscrizione`, `/_next`, `/favicon.ico`. Cron and metrics routes check their own bearer token.
   - No session: APIs get 401, pages redirect to `/login?redirect=<path>`.
   - `deletionScheduledAt` set: only `/account-disattivato` and `POST /api/user/reactivate` are reachable; other APIs get 403.
   - Onboarding done but legal version outdated (`needsLegalAcceptance`): only `/accetta-termini` and the APIs for acceptance, export and account deletion are reachable. Self-hosted installs and the read-only public demo accounts never get this gate (`accountGate` in [`lib/account/gates.ts`](../../lib/account/gates.ts)).
   - Onboarding not done: pages redirect to `/onboarding`.
   - `isCountryPathAvailable(productCountry, pathname)` false: APIs get 403 `{ code: "country_feature_unavailable" }`, pages redirect to `/country-unavailable`.
2. **`withRoute(name, handler)`** creates the request context (`requestId` from a valid `x-request-id` header or a new UUID, `route`, `method`), runs the handler, turns an uncaught exception into a generic 500, logs `http.request.completed` or `http.request.failed`, records `buddybudget_http_requests_total` and the duration histogram, and returns `x-request-id`. Error responses get a stable `code` when the handler set none (`withErrorCode` in [`lib/http/api-error.ts`](../../lib/http/api-error.ts): a JSON body with `error` gets the generic code of its status, `bad_request`, `not_found`, `conflict`…, an empty 4xx body becomes `{ code }`, 401 stays empty) and the `error` message in the user's language. Routes set specific codes with `apiError(status, code, message)` and `validationError(zodError)` (`validation_failed` + `field`); the closed list is `API_ERROR_CODES`.
3. **The handler** reads the session, calls `bindRequestUser` (the log field `user` is `hashUserId(id)`, an HMAC with `LOG_HASH_SECRET`), optionally checks `rejectIfDemoActive`, parses the body with a zod schema from `lib/validation/`, runs Drizzle queries filtered by `userId`, and returns `Response.json`. 14 handlers for country-gated areas (goals, pension, sidebar FIRE, tax carry-forwards, analytics) are also wrapped in `withCountryGuard` from [`lib/localization/guard.ts`](../../lib/localization/guard.ts), which repeats the proxy check.
4. **The client** uses a hook from `lib/queries/<area>.ts`. Mutations call `track(<event>)` from `lib/analytics` on success and invalidate the query keys they change. The keys shared by more than one mutation live in [`lib/queries/invalidation.ts`](../../lib/queries/invalidation.ts): `BALANCE_CHANGED_QUERY_KEYS` (accounts, net worth history, sidebar summary, goals) is what any balance change makes stale, and `ACCOUNT_DELETED_QUERY_KEYS` adds the ledger views (transactions, attention, budget month, bank capacity) because the delete route drops the account's transactions in the same database transaction. Both go through `invalidateKeys`, which marks inactive queries stale too, so a view the user is not on yet is correct when they reach it.

Worked example. A user with `productCountry = "DE"` requests `GET /api/pension`. The proxy finds a session, onboarding done, legal version current, then `isCountryPathAvailable("DE", "/api/pension")`: the path is not one of the dedicated planning routes, and `/api/pension` is in the blocked prefix list, so the response is 403 `country_feature_unavailable`. The same user requesting `/investimenti/tasse` passes, because `isPlanningAvailable("DE", "tax")` is `true`.

### 4.3 Authentication

[`lib/auth/index.ts`](../../lib/auth/index.ts) configures better-auth with the Drizzle adapter on the four `auth_*` tables.

| Aspect | Behaviour |
|---|---|
| Methods | Chosen per instance by `authMethods()` in [`lib/instance/config.ts`](../../lib/instance/config.ts) and passed to the browser by `InstanceProvider` (root layout). Email and password (`AUTH_PASSWORD`; default on when `SELF_HOSTED=true` or when no email transport exists; at least `PASSWORD_MIN_LENGTH` = 10 characters, no email verification). Magic link (plugin `magicLink`, 10 minutes) whenever emails can be sent, and as the only method when password is off. Google OAuth only when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. The hosted version: magic link + Google. For the native apps, a 6-digit emailed code (plugin `emailOTP`, `SIGN_IN_OTP_EXPIRES_MINUTES` = 10, stored hashed, 3 attempts; `POST /api/auth/email-otp/send-verification-otp` then `POST /api/auth/sign-in/email-otp`), sent with `sendEmail()` and refused for unknown addresses while signups are closed |
| Native sessions | Plugin `bearer`: `Authorization: Bearer <token>` works wherever `getSession` runs; sign-in responses return the token in `set-auth-token` |
| Signups | `ALLOW_SIGNUPS`; default open on the hosted version, first account only when self-hosted. Enforced in the `user.create.before` hook for every method (and before sending a magic link to an unknown address) by `canCreateAccount()` in [`lib/auth/signup-gate.ts`](../../lib/auth/signup-gate.ts); refusals return `SIGNUPS_CLOSED` and count as `auth_events_total{event="signup_refused"}`. The login page opens on «Crea il primo account» while no account exists |
| Password reset | With email: better-auth's `requestPasswordReset` emails a 30-minute link to `/reimposta-password`; sessions are revoked on reset. Without email: `pnpm auth:reset-password <email>` ([`lib/db/user-admin.ts`](../../lib/db/user-admin.ts), run in the `migrate` image) prints a new password and deletes the sessions; `pnpm auth:create-user` adds an account while signups are closed. Adding a password to a link/Google account (`POST /api/user/password`) needs a recent sign-in |
| Email | `sendEmail()` in [`lib/email/send.ts`](../../lib/email/send.ts) for every email of the app: Resend when `RESEND_API_KEY` is set, otherwise SMTP from `SMTP_URL` (nodemailer); sender `EMAIL_FROM` (or the older `RESEND_FROM`). Errors come back as a short type, never the provider's message. Without a transport and with password off, `logMagicLink` writes the link to the server log. A failed send throws, so the UI does not claim the email was sent |
| Self-hosted | `SELF_HOSTED=true` (set by `docker-compose.yml`) also skips the Terms acceptance (onboarding and proxy gate), the Umami script and, without `SUPPORT_EMAIL_TO`, the in-app reports. The boot line `app.instance.configured` lists the active methods |
| Sign-in codes | Outside production, when no email transport exists or the send fails, `logDevOtp` writes the code in the `auth.otp.dev_code` event (field `devCode`); in production the code is never logged (`auth.otp.undeliverable` / `auth.otp.failed`). Metrics `auth_events_total{event="otp_sent"\|"otp_failed"}` |
| Last method | Plugin `lastLoginMethod` sets a cookie the login page reads |
| Sessions | `expiresIn` 7 days, `updateAge` 1 day (`SESSION_EXPIRES_IN_DAYS`, `SESSION_UPDATE_AGE_DAYS`) |
| OAuth tokens | `encryptOAuthTokens: true` (encrypted with `BETTER_AUTH_SECRET`); account linking enabled |
| Hooks | Session create: IP truncated (`truncateIp`), `auth_events_total{event="sign_in"}`, `touchLastActive`. Session update: `touchLastActive` (feeds the inactive-accounts cron). User create: default categories inserted |
| Rate limiting | better-auth's built-in limiter. `app/api/auth/[...all]/route.ts` counts its 429 responses as `auth_events_total{event="rate_limited"}` and wrong passwords as `password_sign_in_failed`. No Redis storage is configured for it |

### 4.4 Postgres, Drizzle and migrations

[`lib/db/client.ts`](../../lib/db/client.ts) creates one `postgres.js` client and one Drizzle instance with the full schema. `resolveDbSsl` ([`lib/db/ssl.ts`](../../lib/db/ssl.ts)) forces `ssl: "require"` in production unless the URL sets `sslmode` explicitly.

Migration flow:

| Step | Command or component | Detail |
|---|---|---|
| Generate | `pnpm db:generate` | `drizzle-kit generate` from `lib/db/schema/index.ts` into `lib/db/migrations/` ([`lib/db/drizzle.config.ts`](../../lib/db/drizzle.config.ts)) |
| Apply locally and in CI | `pnpm db:migrate` | [`lib/db/migrate.ts`](../../lib/db/migrate.ts) runs Drizzle's `migrate`; CI runs it before the test shards |
| Apply in production | `migrator` Docker target | Image `buddy-budget-migrate`, run by the ArgoCD `PreSync` hook Job `buddy-budget-migrate` (infra `argocd/manifests/app/migration-job.yaml`, `backoffLimit: 2`). The rollout waits for it |
| Apply in self-hosting | `migrate` service in [`docker-compose.yml`](../../docker-compose.yml) | Same image; the app depends on it |
| Baseline | `pnpm db:mark-baseline` | One-off: inserts the baseline row into Drizzle's journal on an existing database ([`lib/db/baseline.ts`](../../lib/db/baseline.ts)) |

The journal ([`meta/_journal.json`](../../lib/db/migrations/meta/_journal.json)) lists 40 migrations, from `0000_baseline` to `0040`. The number 0030 is not used; the journal, not the file numbering, is authoritative.

### 4.5 Field encryption

[`lib/crypto/field-encryption.ts`](../../lib/crypto/field-encryption.ts) encrypts selected text columns with AES-256-GCM and the 32-byte key `DATA_ENCRYPTION_KEY` (base64). The column type `encryptedText` ([`lib/db/schema/encrypted-text.ts`](../../lib/db/schema/encrypted-text.ts)) is a Drizzle custom type: the database column stays `text`, `toDriver` calls `sealForDb`, `fromDriver` calls `openFromDb`.

```text
stored = "enc:v1:" + base64( iv[12 bytes] | authTag[16 bytes] | ciphertext[n bytes] )
write:  key set   → encrypt (an already encrypted value is returned unchanged)
        key unset → plain text
read:   no "enc:v1:" prefix → returned as is
        prefix, key set     → decrypt
        prefix, key unset   → throw
```

Worked example. A 5-byte description becomes 12 + 16 + 5 = 33 bytes, which is 44 base64 characters, so the stored value is 7 + 44 = 51 characters long. The IV is random, so the same text gives a different value each time.

Encrypted columns (also the list in `ENCRYPTED_COLUMNS` of [`lib/db/encrypt-fields.ts`](../../lib/db/encrypt-fields.ts)): `transactions.description`, `transactions.raw_description`, `transactions.note`, `debt_events.note`, `investment_transactions.note`, `investment_tax_carryforwards.note`, `gocardless_token.access_token`, `goals.name`, `import_format_profiles.metadata`. These columns must not be filtered, sorted or grouped in SQL. Existing plain rows are encrypted by `pnpm db:encrypt-fields` (count only) and `pnpm db:encrypt-fields --execute`; in the cluster these are two suspended CronJobs run by hand.

Two other encryption mechanisms exist and are separate: personal CSV files and previews use `PERSONAL_CSV_ENCRYPTION_KEY` with the owner id as additional authenticated data ([`lib/personal-import/crypto.ts`](../../lib/personal-import/crypto.ts)), and Google OAuth tokens are encrypted by better-auth.

### 4.6 Redis

One `ioredis` client with `lazyConnect` ([`lib/redis/client.ts`](../../lib/redis/client.ts)). `REDIS_URL` is required; the module throws at import without it.

| Use | Key families | Code |
|---|---|---|
| Sync job state and per-account locks | `sync-job:*`, `sync-jobs:*`, `sync-lock:*` | [`lib/sync-jobs/redis-store.ts`](../../lib/sync-jobs/redis-store.ts) |
| Cron heartbeats and running-job index | `ops:heartbeat:cron:*`, `ops:sync-jobs:running` | [`lib/observability/redis-ops-store.ts`](../../lib/observability/redis-ops-store.ts) |
| GoCardless API rate limits | per external account and endpoint | [`lib/gocardless/redis-rate-limit-store.ts`](../../lib/gocardless/redis-rate-limit-store.ts) |
| Market data: backfill state, provider daily budget, Yahoo session and cooldown, search caches, crypto catalog, fundamentals cache, attempt markers | `market:*` | [`lib/market-data/redis-stores.ts`](../../lib/market-data/redis-stores.ts), [`lib/market-data/fundamentals.ts`](../../lib/market-data/fundamentals.ts), [`lib/market-data/runtime.ts`](../../lib/market-data/runtime.ts) |
| AI commentary cache and per-user cooldown | `market:commentary:*`, `market:commentary-cooldown:*` | [`app/api/instruments/[id]/commentary/route.ts`](../../app/api/instruments/[id]/commentary/route.ts) |
| Investment history fingerprint (skip recompute when nothing changed) | `net-worth:investments:fingerprint:*` | [`lib/net-worth/redis-history-state.ts`](../../lib/net-worth/redis-history-state.ts) |
| Merchant and instrument logo caches | domain cache per name | [`lib/categorization/merchant-logo/redis-store.ts`](../../lib/categorization/merchant-logo/redis-store.ts), [`lib/investments/logos/redis-logo-store.ts`](../../lib/investments/logos/redis-logo-store.ts) |
| Per-user quotas | `client-errors:*`, `support:report:*` | [`lib/client-errors/quota.ts`](../../lib/client-errors/quota.ts), [`lib/support/send.ts`](../../lib/support/send.ts) |
| «Chiedi all'AI» in «Cerca»: per-user and service counters, 24-hour answer cache | `commands:ai:*` | [`lib/commands/guard.ts`](../../lib/commands/guard.ts) |
| Readiness | `PING` | [`app/api/health/ready/route.ts`](../../app/api/health/ready/route.ts) |

Account reset deletes the user's sync-job keys and investment fingerprint ([`lib/account/lifecycle.ts`](../../lib/account/lifecycle.ts)).

### 4.7 Observability in short

| Signal | Mechanism | Code |
|---|---|---|
| Logs | One JSON line per event, `event` in `domain.object.outcome` form, fields restricted to the closed `LogFields` type, errors passed through `redactText`; `console.*` is blocked by ESLint | [`lib/observability/logger.ts`](../../lib/observability/logger.ts), [`redact.ts`](../../lib/observability/redact.ts) |
| Request context | `requestLogger()` inherits `requestId`, `route`, `user` | [`request-context.ts`](../../lib/observability/request-context.ts) |
| Metrics | prom-client registry with prefix `buddybudget_`, `record*` functions with closed label enums; Redis-backed gauges read at scrape | [`metrics.ts`](../../lib/observability/metrics.ts), [`scrape-deps.ts`](../../lib/observability/scrape-deps.ts) |
| Scrape | `GET /api/metrics` with `Bearer <METRICS_TOKEN>`; 404 when the token is not configured | [`app/api/metrics/route.ts`](../../app/api/metrics/route.ts) |
| Uncaught render errors | `onRequestError` logs `next.request_error` with the route template | [`instrumentation.ts`](../../instrumentation.ts) |
| Boot | `register` validates the env with `parseServerEnv` and logs `app.process.started` | [`instrumentation.ts`](../../instrumentation.ts) |
| Probes | `/api/health` (liveness), `/api/health/ready` (Postgres `select 1` and Redis `PING`, 2 s timeout each) | [`lib/health/readiness.ts`](../../lib/health/readiness.ts) |
| Product events | `track()` to self-hosted Umami, event names in the closed `ProductEvents` interface | [`lib/analytics/track.ts`](../../lib/analytics/track.ts) |

### 4.8 Localization

[`lib/localization/`](../../lib/localization/) separates two settings stored on `auth_user`:

| Setting | Values | Decides |
|---|---|---|
| `productCountry` | `IT`, `DE`, `OTHER` | Which financial models and routes exist (`FINANCIAL_COUNTRIES` in [`financial-country.ts`](../../lib/localization/financial-country.ts), `PLANNING_AVAILABILITY` in [`planning-availability.ts`](../../lib/localization/planning-availability.ts)) |
| `language` | `it`, `en`, `de`, `fr` | Text and formatting locale (`it-IT`, `en-GB`, `de-DE`, `fr-FR`) |

`OTHER` is every country whose rules the app does not model: it gets everything except the pension and the investment taxes tab (cash, investments and income before tax, debts, net worth, Analitiche with goals and the FIRE module). Allowed pairs (`COUNTRY_LANGUAGES`): `IT` with `it` or `en`, `DE` with `en` or `de`, `OTHER` with any language (French only there, since neither the Italy nor the Germany product is offered in French). `resolveProfile` maps unknown stored values to `IT`/`it`, and a `DE` or `OTHER` account with an unsupported language to `en`.

**Proposed profile (signed out, onboarding not finished)**: `getLocaleProfile` in [`server.ts`](../../lib/localization/server.ts) calls `proposedProfile` with three inputs, in this order:

1. The `bb-language` cookie (picked by hand on the sign-in page, or written by the provider): it wins for the language.
2. The visitor's country, `detectCountry(headers)`: the `CF-IPCountry` header Cloudflare adds in front of the hosted service (`XX` and `T1` ignored). Italy, San Marino and the Vatican get Italian; Germany, Austria and Liechtenstein German; France and Monaco French; Luxembourg French or German, Belgium English or French, Switzerland German, Italian or French, following the browser; every other country English. The landing has no French yet, so French visitors see it in English and land in French from sign-in on; French has no public demo, so they open the English one. The product country is `IT` or `DE` for those two, `OTHER` for the rest.
3. Without a country (self-hosted, local development) the browser's `Accept-Language` decides, as before (`detectLanguage`).

Example: a visitor in the US with an Italian browser and no cookie lands on the sign-in page in English and, after onboarding, has `productCountry = OTHER`, `language = en`; picking «Italiano» on the sign-in page gives `OTHER`/`it`. The same rule picks the language of the sign-in email for a new address (`magicLinkLanguage`) and the public demo (`pickPublicDemoProfile`: `US` → the `OTHER`/`en` demo). Once onboarding is done, the saved account values win and travelling never changes them: the country only changes in Impostazioni.

Country capabilities today:

| Capability | IT | DE | OTHER |
|---|---|---|---|
| Taxes engine (`features.taxes`) | Yes | No | No |
| Pension (`/pensione`, `/api/pension`) | Yes | No | No |
| Italian loss carry-forward (`/api/investments/tax-carryforwards`) | Yes | No | No |
| Investment taxes tab (`/investimenti/tasse`) | Italian | German screen (`PLANNING_AVAILABILITY.tax`), Italian subpages closed | No (with `/api/financial-planning`) |
| Income tab (`/investimenti/proventi`) | Italian, net of Italian tax | German screen (`PLANNING_AVAILABILITY.income`) | Italian screen before tax: `buildIncomeView(..., { taxes: false })` gives every rate 0, no estimated withholding, gross amounts only, no tax fields in the instrument settings |
| Analitiche, goals, FIRE (`features.retirement`) | Yes | Yes, as for `OTHER` | Yes, without capital gains tax and stamp duty: `buildAnalyticsBase({ capitalGainsTax: false })` gives every position a 0 rate, and the «sell everything today» card, its toggle in the assumptions and the stamp duty lines are not shown |
| Inflation | Yes (area `IT`) | Yes (area `DE`) | No |
| Stamp duty rate on investments | 0.2% | 0 | 0 |
| Dedicated German screens: pension, retirement, simulations | n/a | Hidden (`false` in `PLANNING_AVAILABILITY`); Analitiche uses the shared screens instead | No |

`isCountryPathAvailable` is the single route policy: the proxy redirects a blocked page to `/country-unavailable` (and answers 403 `country_feature_unavailable` to an API, logging `country.feature.blocked`), `withCountryGuard` repeats the check in handlers. Navigation does not hide blocked sections: `withCountryLocks` in [`components/layout/country-locks.ts`](../../components/layout/country-locks.ts) marks them `locked`, so Pensione stays in the sidebar and in «Altro», dimmed with a «Presto» badge, and open `/country-unavailable`, which says what the country lacks (`COUNTRY_UNAVAILABLE_NOTES`); the tap sends `country_feature_requested` to Umami to count the demand. Investment tabs of a blocked route are left out. Other gates (a subscription plan) can add their own `NavLock` on the same items: an item keeps the first lock, and the country lock comes first because no plan unlocks rules the app does not have.

The landing does the same on its own: nginx turns `CF-IPCountry` into a short `bb-country` cookie (never for crawlers), and a pre-paint script sends a visitor outside Italy from an Italian page to its English counterpart (unless they picked a language) and hides the pension blocks outside Italy and the tax blocks for countries without tax rules (see [`landing/`](../../landing/)).

Strings: Italian is the source language. `translate(language, source)` in [`messages.ts`](../../lib/localization/messages.ts) looks the Italian source string up in [`catalogs/en.json`](../../lib/localization/catalogs/en.json) [`catalogs/de.json`](../../lib/localization/catalogs/de.json) and [`catalogs/fr.json`](../../lib/localization/catalogs/fr.json) (German and French fall back to English, then to the source) and fills `{name}` placeholders. Server code uses `getTranslator()`; client code uses `useLocalization()` from [`provider.tsx`](../../lib/localization/provider.tsx). User-entered names and imported descriptions are never translated. German planning models live in [`lib/financial-planning/`](../../lib/financial-planning/).

### 4.9 Feature catalog

[`lib/features/catalog.ts`](../../lib/features/catalog.ts) is the single list of product features: `FEATURES` entries with `id`, `area` (one of `FEATURE_AREAS`), `name`, `description`, `status` (`live`, `new`, `soon`) and an optional `appPath`. The landing keeps a generated copy in [`landing/content/catalog.generated.ts`](../../landing/content/catalog.generated.ts), written by `pnpm sync:features` in `landing/`; the landing CI job runs `pnpm check:features` and fails if the copy differs. [`lib/features/catalog.test.ts`](../../lib/features/catalog.test.ts) checks unique ids and names, consistent counts, and that every sidebar entry in `NAV_ITEMS` has a catalog entry with the same status.

### 4.10 Landing

[`landing/`](../../landing/) is a separate Next.js project with its own `package.json`, lockfile, tests and Dockerfile. It builds with `output: "export"` and is served by nginx on port 3000 ([`landing/nginx.conf`](../../landing/nginx.conf)), which also serves a Markdown version of each page when the request sends `Accept: text/markdown`. It shares no runtime code with the app: it reads the generated catalog copy and screenshots in `landing/public/screens/`, downloaded from the `screenshots` branch (`pnpm screens:pull`, see [`docs/landing-screens.md`](../landing-screens.md)). CI builds and deploys it as its own image (`buddy-budget-landing`).

### 4.11 Mobile and PWA

The app is a responsive web app. Native iOS/Android clients are delivered separately and use the same API with `Authorization: Bearer` sessions (better-auth `bearer` plugin, email OTP sign-in). For them the server also computes views the web computes in the browser, with the same functions (`lib/views`): `GET /api/overview`, `GET /api/liquidity/month`, `GET /api/liquidity/analysis`, `GET /api/investments/{view,performance}`, the Italian `GET /api/investments/{income,taxes}` and `POST /api/investments/taxes/simulate-sale`, `GET /api/pension/view`, `GET /api/analytics/base`, `GET /api/debts?include=insights`, the German plan's results (`GET /api/financial-planning?include=results`, `POST /api/financial-planning/results`), the public `GET /api/meta` (bundle constants and country capabilities) and `GET /api/whats-new`, `GET /api/accounts?include=trend,health`, the paged `GET /api/transactions?limit&cursor` (`lib/liquidity/transactions-list.ts`), and default category names localized in `GET /api/categories`.

The native spending widgets read one light call, `GET /api/widgets/spending?today=YYYY-MM-DD` (`lib/views/widget-spending.ts`, loader `widget-spending.server.ts`, `Cache-Control: private, no-store`). It reuses Panoramica's and Liquidità · Budget's calculations on one transaction read: `today.spent` and `week.spent` (Monday of the device day's week through today) are `computeSummary` effective expenses, so «Dividi» amounts and fully excluded transfers do not count; `month` is `computeMonthPace` with the gap and tone of `paceGap` (`lib/overview/voice.ts`: no tone within ±5% of the usual, at least 1 unit, the same rule as the Panoramica line); `budget` is `buildBudgetMonth` for the current month (carried leftover and one-month amounts included, null without a budgeted category), with `perDay` = left / days to the month's end including today (null when nothing is left) and `progress` = spent / available (1 when a 0 budget has spending). `lastMovement` is the latest non-zero movement up to today outside `trasferimento` categories, by date, then creation time, then id, with Movimenti's cleaned `description` as `merchant` and its merchant logo path as `logoUrl`. Example: on Wednesday 14 October with 18 € and 30 € spent today, 102 € on Monday and 80 € by the 14th of September as the only history, the widget says today 48 €, week 150 €, month 150 € against a usual 80 € (+70 €, `neg`); with a 300 € groceries budget and a 5 € purchase dated the 20th, budget spent is 155 € (the budget month counts the whole month), 145 € left, 8.06 € a day for the 18 remaining days. The route logs `widgets.spending.served` with `budget: boolean`.

| Aspect | Behaviour | Code |
|---|---|---|
| Install | Web manifest with `display: "standalone"`, 192 and 512 px icons (any and maskable); `appleWebApp.capable` in metadata | [`app/manifest.ts`](../../app/manifest.ts), [`app/layout.tsx`](../../app/layout.tsx) |
| Offline | None: no service worker is registered | [`app/manifest.ts`](../../app/manifest.ts) |
| Install tracking | `PwaInstallTracker` sends `pwa_installed` on the browser's install event | [`components/analytics/pwa-install-tracker.tsx`](../../components/analytics/pwa-install-tracker.tsx) |
| Navigation | Bottom bar under 768 px: a floating rounded capsule inset from the edges and from the side and bottom safe areas, in a «Liquid Glass» style (translucent `--glass` fill over a 40 px blurred, more saturated backdrop, hairline edge, light on the top edge; opaque `--sidebar` where `backdrop-filter` is missing), active tab on a translucent pill with the brand teal icon, three sections (Panoramica, Liquidità, Investimenti) and «Altro» ("More", Debiti and the rest), with the yellow round «Aggiungi» beside the capsule, as tall as it and shrinking with it (§4.18); while the page scrolls down (past the first 48 px, after 16 px in one direction) the capsule drops from 64 to 48 px and the labels fold away (one 280 ms iOS-like ease, `BAR_RESIZE_TRANSITION`; the text fades, blurs and sinks as its line closes and comes back once the bar has grown), and it grows back on any scroll up of 16 px, at the top and on every page change (`nextCompactState` in `lib/navigation/compact-on-scroll.ts`, read once per frame by `useCompactOnScroll` from `<main>` and the document; the bounce at the bottom of the page changes nothing, reduced motion switches size without the spring, and the content keeps the full bar's space so nothing jumps); mobile top bar with the back button: a 44 px row padded below the notch/camera cutout (`env(safe-area-inset-top)`, 0 in a browser tab) that folds away with the same scroll state and transition while reading down the page, leaving only the status bar strip | [`components/layout/bottom-nav.tsx`](../../components/layout/bottom-nav.tsx), [`use-compact-on-scroll.ts`](../../components/layout/use-compact-on-scroll.ts), [`mobile-topbar.tsx`](../../components/layout/mobile-topbar.tsx), [`mobile-more-menu.tsx`](../../components/layout/mobile-more-menu.tsx) |
| Dialogs | Popovers, dialogs and alert dialogs render as draggable bottom sheets on the phone | [`lib/motion/sheet.ts`](../../lib/motion/sheet.ts), `components/ui/{dialog,alert-dialog,popover}.tsx` |
| Safe areas | `viewportFit: "cover"` | [`app/layout.tsx`](../../app/layout.tsx) |
| Window | Only `<main>` scrolls (`overflow: hidden` on html and body). iOS still scrolls the window to show a field above its keyboard and can leave it there once the keyboard closes, with the top bar and part of the page out of view and nothing the user can scroll back; `useWindowAtTop` in the shell puts the window back at 0,0 whenever it moved and no text field is focused (on window scroll, focus leaving a field and keyboard resize) | [`components/layout/use-window-at-top.ts`](../../components/layout/use-window-at-top.ts) |

### 4.12 First steps after onboarding

Onboarding ends on Panoramica. Until the user has data, Panoramica shows «Primi passi» ([`components/domain/start/`](../../components/domain/start/), [`lib/start/`](../../lib/start/)).

| Piece | How it works | Where |
|---|---|---|
| Steps asked | `startStepsFor(focus)`: account first, target last (category budget where Analitiche is hidden), the others from the onboarding answer «Cosa vuoi tenere sotto controllo?» (`auth_user.start_focus`). No answer = account, import, investment, target. The pension step is dropped where `/pensione` is hidden | [`lib/start/steps.ts`](../../lib/start/steps.ts) |
| Done or not | `GET /api/start` checks real data only (non-demo account, any non-demo transaction: bank sync, CSV import or typed by hand, investment operations, debts, pension funds, budgets, goals or saved Analitiche assumptions); `completed` covers the user's own steps: done or skipped. Skipped steps are in `auth_user.start_skipped` (`PATCH /api/start {step, skipped}`; the account step cannot be skipped); the block offers «Non mi serve» and the list «Rimetti» | [`lib/start/status.ts`](../../lib/start/status.ts) |
| Next step | The first step not done in a filled block with one action; sample data beside it while nothing real exists; the rest as a list | [`start-checklist.tsx`](../../components/domain/start/start-checklist.tsx) |
| Done, next | `StartProgressWatcher` (app layout) compares the steps with those seen on this device (localStorage) and shows a toast with the next step, or the «done» line on the block in Panoramica. Every successful mutation, finished import and finished sync refetches the steps while incomplete, and so does a 15 s poll while the tab is visible | [`start-progress-watcher.tsx`](../../components/domain/start/start-progress-watcher.tsx), [`lib/start/progress.ts`](../../lib/start/progress.ts), [`query-provider.tsx`](../../components/query-provider.tsx) |
| Empty tabs | Movimenti, Analisi and Abbonamenti without accounts show what they will hold and «Aggiungi un conto» | [`liquidity-no-accounts.tsx`](../../components/domain/liquidity/liquidity-no-accounts.tsx) |

Example: a user answers «Mutuo e prestiti» only. The steps are account, loan, target. After adding a current account in Liquidità a toast says «Conto aggiunto · Prossimo passo: Aggiungi il mutuo o un prestito» with a button that opens the loan form in Debiti (`/debiti?aggiungi=debito`, §4.18). If they then skip the loan and the target, the checklist is complete and disappears.

### 4.13 Hide amounts

The eye in the sidebar (and in «Altro» on the phone) hides every figure about the user's money. The choice is saved on the profile (`auth_user.hide_amounts`) and read on the server, so the first render is already masked.

| Piece | How it works | Where |
|---|---|---|
| Mask switch | `PrivacyProvider` calls `setAmountsMasked` during render, in the browser only (on the server the flag would be shared between users), and sets `<html data-privacy>`; `PrivacyBoundary` remounts the page when the choice changes, so strings formatted earlier are redone | [`privacy-provider.tsx`](../../components/privacy-provider.tsx) |
| Amounts | `formatCurrency` (and everything built on it: `localizedFormats`, `formatSignedCurrency`, `formatPrice`) returns `AMOUNT_MASK` («••••») | [`lib/format.ts`](../../lib/format.ts) |
| Rolling numbers | `AnimatedNumber` with a currency `format` shows the mask (`isAmountsMasked`) | [`animated-number.tsx`](../../components/motion/animated-number.tsx) |
| Numbers without a currency | `privateNumberFormat(locale, options)` for quantities held, prices paid, fees and figures read from an import file: an `Intl.NumberFormat` whose `format` returns the mask | [`lib/format.ts`](../../lib/format.ts) |
| Charts | Recharts charts and hand-drawn SVG charts marked `data-amount-chart` are blurred by CSS and stop reacting to the pointer | [`globals.css`](../../app/globals.css) |
| Guard | ESLint, in `app/**/*.tsx` and `components/**`: `new Intl.NumberFormat` with `style: "currency"` and any `toLocaleString` are errors, so a new figure cannot skip the mask. A fixed sample (the language chooser) disables the rule on that line with the reason | [`eslint.config.mjs`](../../eslint.config.mjs) |

What stays visible: percentages and ratios (returns, weights, Sharpe), counts, dates, public market data about a company (market cap, financial statements, TER), sample figures in tours and previews, and values already typed into a form field.

Example: with amounts hidden, Liquidità reads «Hai •••• su 4 conti» and an investment operation «•••• × •••• EUR · commissioni ••••», while «+9,2% sul costo» stays.

### 4.14 Route groups

| Group | Path | Shell | Contents |
|---|---|---|---|
| `app/(app)` | `/`, `/panoramica`, `/liquidita` (+ `analisi`, `conti`, `categorie`, `regole`, `abbonamenti`), `/categorizza`, `/conti/collega/[connectionId]`, `/investimenti` (+ `operazioni`, `performance`, `diversificazione`, `proventi`, `tasse`, `rendiconti`, `rendiconti/importazioni`, `titoli`, `titoli/[id]`), `/pensione` (+ `andamento`, `dati`, `proiezione`, `scenari`), `/debiti` (+ `finanziamenti`, `simulatore`), `/analitiche` (+ `costi`, `crescita`, `prelievi`, `rischio`, `simulazione`, `obiettivi`, `obiettivi/[id]`), `/importazioni`, `/impostazioni`, `/aiuto`, `/country-unavailable`, `/style-guide` | `AttentionShell` with sidebar, bottom nav, sync panel | Authenticated product screens |
| `app/(auth)` | `/login`, `/reimposta-password`, `/onboarding`, `/accetta-termini`, `/account-disattivato` | `AuthFrame` with the language picker; preview panel hidden on `/onboarding` | Sign-in, onboarding and account gates |
| `app/disiscrizione` | `/disiscrizione` | Root layout only | Public email unsubscribe page |
| `app/api` | `/api/*` (118 handlers in 28 top-level folders) | None | Route Handlers, including `/api/cron/*` and `/api/auth/[...all]` |
| Root files | `manifest.webmanifest`, `robots.txt`, `icon.svg`, `global-error.tsx` | n/a | Metadata routes and the global error boundary |

Permanent redirects in [`next.config.ts`](../../next.config.ts) keep old paths working: `/spese`, `/transazioni`, `/movimenti` → `/liquidita`; `/cash-flow` → `/liquidita/analisi`; `/categorie` → `/liquidita/categorie`; `/movimenti/{analisi,categorie,regole}` → `/liquidita/...`; `/conti` → `/liquidita/conti`. The same file sets security headers (HSTS, `nosniff`, `X-Frame-Options: DENY`, referrer and permissions policies) and `output: "standalone"`.

### 4.15 Map of `lib/`

| Folder | Responsibility |
|---|---|
| `account/` | Account lifecycle: export, reset, deactivation and deletion, inactivity policy, sessions, last activity, `route-session` helpers |
| `analitiche/` | Analitiche ("Analytics") assumptions, data period, scenarios, simulations, plan |
| `analytics/` | Umami `track()` and the `ProductEvents` type, opt-out |
| `app-version/` | Build version, commit and time baked into the bundle |
| `attention/` | Counts and labels for items that need the user's attention (shown inside Liquidità) |
| `auth/` | better-auth server config, client, sign-in and reset emails, signup gate, returning-user memory |
| `instance/` | Hosted or self-hosted, sign-in methods (`instanceConfig`, `InstanceProvider`) |
| `calc/` | Pure calculation engines (cash flow, expenses, returns, FX, FIRE, Monte Carlo, amortisation, early repayment, debt plan, pension, net worth, costs) |
| `categories/` | Default categories, spending groups (Dovute/Volute/Te futuro/Saltuarie — needs, wants, future you, occasional), seeding, picker |
| `categorization/` | Rules, merchant names and keys, AI suggestions, auto-apply at 70%, recategorise, merchant logos |
| `client-errors/` | Browser error reports and their per-user quota |
| `commands/` | Sentences typed in «Cerca»: rule parser (it/en/de), AI fallback, its limits and cache (§4.19) |
| `cron/` | `isAuthorizedCronRequest` |
| `crypto/` | Field encryption |
| `db/` | Drizzle client, schema, migrations, migration and maintenance scripts |
| `debts/` | Debt data loading, events, views, forms |
| `email/` | Shared email HTML template and `sendEmail()` (Resend or SMTP) |
| `dev/` | Guards for dev-only tools (local database, test addresses) |
| `env.ts`, `format.ts`, `utils.ts` | Env validation, number/date formatting, class-name helper |
| `features/` | Feature catalog |
| `financial-planning/` | German tax, income, pension and AVD models |
| `goals/` | Savings goals: data, plan, views |
| `gocardless/` | GoCardless client, sync, scheduler, eligibility, rate limits, capacity, cleanup, consent notices |
| `health/` | Readiness checks |
| `http/` | Request helpers for route handlers: same-origin check for cookie writes, stable API error codes |
| `hooks/` | Small client hooks (media query, persisted flags, element width, bottom bar preference) |
| `imports/` | Format metadata learned from imports |
| `investments/` | Positions, returns, allocation, exposure, dividends, alerts, broker imports, instrument icons and logos |
| `legal/` | Legal document links, version, acceptance |
| `liquidity/` | Liquidità ("Cash") view helpers: split, day groups, account series, spend curve, paged and filtered transaction feed, links that open Movimenti filtered |
| `llm/` | OpenRouter decision client used by categorisation, and `OPENROUTER_PRIVACY`, the zero data retention routing every OpenRouter request sends (a test fails if a caller leaves it out) |
| `localization/` | Country and language profile, route policy, translation catalogs, formatting |
| `market-data/` | Price, FX, inflation, rate, profile and dividend providers and their stores |
| `motion/` | Springs, dialog origin, bottom-sheet gestures |
| `navigation/` | Back-button history and logical parents |
| `net-worth/` | Daily snapshots, history rebuilds, scheduler |
| `notifications/` | Digest and alert emails, preferences, unsubscribe tokens, cron run |
| `observability/` | Logger, metrics, `withRoute`, ops store, redaction, user hashing |
| `overview/` | Panoramica ("Overview") header lines: one short line on the month against the usual («Ottobre: 2662 € spesi, +880 € sul solito», gap in red above / green below) and one on the instalment due within 14 days |
| `pension/` | Pension fund data, limits, import, context |
| `personal-import/` | AI-assisted personal CSV import queue and worker |
| `queries/` | TanStack Query hooks per area (client only) |
| `quick-add/` | What «Aggiungi» offers: actions by section and frequency, country gating, `?aggiungi=` links (§4.18) |
| `redis/` | Redis client |
| `search/` | «Cerca»: matching, static index of pages, settings and actions, per-user server search (§4.19) |
| `release/` | Test that keeps package versions aligned |
| `sidebar/` | Loaders of `/api/sidebar/*` (summary, deadlines, FIRE: Panoramica sections and mobile apps), island style, bottom bar key |
| `charts/` | Pure geometry of the hand-drawn line charts (ticks, labels that do not overlap) |
| `start/` | «Primi passi» ("First steps") checklist and demo data |
| `subscriptions/` | Recurring charge detection views |
| `support/` | Support reports and their sending |
| `sync-jobs/` | Background sync job store, runner, views |
| `validation/` | zod schemas for API inputs |
| `views/` | Server-computed views for the native apps (Overview, Liquidità month and analysis, Investimenti tabs, Pensione, account extras): pure builders over the web's own calc functions, loaders in `views/server`, zod response schemas |
| `whats-new/` | «Novità» ("What's new") entries |

### 4.16 Architecture documents by domain

| Area | Document |
|---|---|
| Background jobs, crons, CSV worker | [background-jobs.md](background-jobs.md) |
| Investments: positions, returns, risk | [investments.md](investments.md) |
| Prices, FX, inflation, rates, profiles | [market-data.md](market-data.md) |
| Italian and German taxes | [taxes.md](taxes.md) |
| Pension funds and TFR | [pension.md](pension.md) |
| Debts and amortisation | [debts.md](debts.md) |
| Net worth snapshots and history | [net-worth.md](net-worth.md) |
| GoCardless sync, CSV and broker imports | [bank-sync-and-imports.md](bank-sync-and-imports.md) |
| Categories, rules, AI suggestions | [categorisation.md](categorisation.md) |
| Analitiche, FIRE, goals | [analytics-and-goals.md](analytics-and-goals.md) |

### 4.17 «Dall'ultima visita» (since your last visit)

When a returning user opens Panoramica and something happened while they were away, a label under the page title (the same place as «Novità», §4.12) names it, and a tap opens the whole summary with one button per line ([`components/domain/welcome/`](../../components/domain/welcome/), [`lib/welcome/`](../../lib/welcome/)). It never interrupts: no toast, no overlay. It is shown once per visit and never to a user on their first visit, so it does not compete with «Primi passi».

| Piece | How it works | Where |
|---|---|---|
| Visit | `VisitHeartbeat` (app layout, outside `AttentionShell`, so the section transition never remounts it) posts `POST /api/visits` on load, when the tab or installed app comes back to the foreground and every 5 minutes while visible. One conditional UPDATE on `auth_user` (migration 0046): a heartbeat more than 30 minutes after the last one (`app_seen_at`) starts a visit (`visit_started_at = now`) and moves the old `app_seen_at` into `visit_since_at`; heartbeats within a minute only read. The first heartbeat ever has no `visit_since_at`, so nothing is said. A heartbeat that starts a visit invalidates the summary query | [`lib/welcome/visit.ts`](../../lib/welcome/visit.ts), [`visit.server.ts`](../../lib/welcome/visit.server.ts), [`visit-heartbeat.tsx`](../../components/domain/welcome/visit-heartbeat.tsx) |
| Summary | `GET /api/welcome` (read by the label, so only on Panoramica) records the visit first (so it never reads the previous visit's state), then counts (counts only: no amounts or names) in the away window `(visit_since_at, visit_started_at]`: movements created (any source), price alerts triggered, subscription price rises first seen after the previous visit. What waits is current state: movements in the fallback category (the «Da decidere» count of Liquidità), detected subscriptions not yet confirmed, file imports stopped on rows to check (`review_failed`, not expired). `summary` is null when nothing happened while away (what waits alone is not news: the same backlog is not repeated at every visit, Liquidità and Categorizza show it), on the first visit, once shown in this visit, and for the shared demo account | [`lib/welcome/summary.server.ts`](../../lib/welcome/summary.server.ts), [`app/api/welcome/route.ts`](../../app/api/welcome/route.ts) |
| Once per visit | When the label appears the client sends `PATCH /api/welcome {shown: true}` (`welcome_shown_at`): no label again while it is later than `visit_started_at`, on any device or after a reload. In the open app the summary stays in the query cache, so the label is still there when the user comes back to Panoramica, until they follow one of its lines | same, [`welcome-chip.tsx`](../../components/domain/welcome/welcome-chip.tsx) |
| Label and summary | The label is the first thing that happened, with «e altro» when the summary has more lines: «12 movimenti nuovi e altro». A tap opens «Dall'ultima visita» (popover on desktop, bottom sheet on the phone) with one row per line: what happened («12 movimenti nuovi», «Vedi») and what waits («7 movimenti senza categoria», «Decidi» to Categorizza; «Controlla» Abbonamenti; «Apri» the import). No amounts, so nothing for «Nascondi importi» to mask | [`welcome-lines.ts`](../../components/domain/welcome/welcome-lines.ts), [`welcome-chip.tsx`](../../components/domain/welcome/welcome-chip.tsx) |
| Signals | Logs `app.visit.started` (`trigger`, `ageDays` away), `welcome.summary.built` (`count` happened, `pending` waiting), `welcome.toast.shown` (the label was shown; the event keeps its old name so Loki queries keep working); Umami `welcome_summary_shown`, `welcome_summary_opened` (`happened`, `waiting`), `welcome_summary_item_clicked` (`item`). No metric: no background work | [`lib/analytics/track.ts`](../../lib/analytics/track.ts) |

Example: Daniele closes the app on Thursday at 18:40. The bank sync adds 12 movements overnight (4 without a category) and his Ferrari alert at 380 € goes off. On Friday at 9:00 he opens the app on Liquidità: nothing appears there. When he goes to Panoramica, under the title he sees «● 12 movimenti nuovi e altro»; the tap opens the four lines and «Decidi» takes him to Categorizza, after which the label is gone. A reload at 9:10 shows nothing; after a pause of more than 30 minutes, a new label comes only if something new happened while he was away, not because the same 7 movements still wait.

Until 2026-10-26 this was a toast on every page, which on the phone covered the bottom bar and came back at every section change (the section transition remounted it and it read the cached summary again).

### 4.18 «Aggiungi» (add anything from anywhere)

One button adds anything the app holds, from any page: there are no add buttons in the section headers. The shell draws it and the domain decides what it opens: `AppShell` takes a generic `ShellAction` ([`components/layout/shell-action.ts`](../../components/layout/shell-action.ts)), `AttentionShell` passes «Aggiungi», and `QuickAddProvider` (app layout, [`components/domain/quick-add/`](../../components/domain/quick-add/)) opens the chooser and the forms.

| Piece | How it works | Where |
|---|---|---|
| Button | Phone: a yellow round button beside the bottom capsule (64 px, 48 px while the bar is compact); Debiti moves to «Altro» so every label fits. Tablet and desktop: a grey pill «Aggiungi» with a yellow disc under the logo, a yellow round button when the sidebar is collapsed. With the bottom bar turned off, the pill sits at the top of the drawer | [`bottom-nav.tsx`](../../components/layout/bottom-nav.tsx), [`sidebar.tsx`](../../components/layout/sidebar.tsx) |
| What it offers | `quickAddMenu(country)`: nine actions in two tiers by how often people add them. `frequent`: a movement, an investment operation, transactions from a file, the broker statement. `occasional` («Ogni tanto»): an account, a subscription, a mortgage or loan, the pension fund, a savings goal. An action whose page the country lacks is left out (`isCountryPathAvailable`: no pension fund outside Italy). The order is fixed and never depends on the page, so everything is always in the same place | [`lib/quick-add/actions.ts`](../../lib/quick-add/actions.ts) |
| Chooser | «Cosa vuoi aggiungere?». Below 768 px a bottom sheet of tiles: the frequent ones as two big pairs (typed by hand, then from a file) with a yellow disc and one line each, the occasional ones three per row, smaller. From 768 px a list: frequent rows with one line, occasional rows on one compact line with their section; opened from the sidebar it sits next to the button over a lightly dimmed page, from a link it is centred. Both layouts are rendered and CSS shows one | [`quick-add-chooser.tsx`](../../components/domain/quick-add/quick-add-chooser.tsx), [`quick-add-provider.tsx`](../../components/domain/quick-add/quick-add-provider.tsx) |
| Forms | Movement, account, subscription, operation, broker statement and loan open the sections' own dialogs over the current page (`AddTransactionDialog`, `AddAccountDialog`, `AddSubscriptionDialog`, `RegisterOperationDialog`, `InvestmentImportDialog`, `AddDebtDialog`), loaded with `next/dynamic` at the first pick. They sit outside every section's layout, so they get what they need through props and never call a section's actions hook (`useInvestmentsActions`, `useDebtsActions`, `useLiquidityActions` throw there): the broker statement's «Gestisci importazioni» arrives as `onManageImports` and opens `ImportManagementDialog`, mounted here too. Transactions from a file go to `/importazioni`, the pension fund to `/pensione/dati`, a goal to `/analitiche/obiettivi?nuovo=1` | [`quick-add-forms.tsx`](../../components/domain/quick-add/quick-add-forms.tsx) |
| Links | `?aggiungi=<form>` on any app address opens that form once the page is loaded, `?aggiungi=1` the chooser (`quickAddHref`); the parameter is then removed, so a reload does not reopen it. Used by the loan step of «Primi passi» and the «Novità» entry | [`lib/quick-add/actions.ts`](../../lib/quick-add/actions.ts) |
| Signals | Umami `quick_add_opened` (`source`: `barra`, `sidebar`, `link`; `area`: the section, `panoramica` or `altro`) and `quick_add_chosen` (`action`, `source`, `here`: whether the action belongs to the section the user is in). Saving goes through the forms' existing events and logs. No metric: no background work | [`lib/analytics/track.ts`](../../lib/analytics/track.ts) |

Example: on Investimenti → Titoli on the phone, the user taps the yellow + beside the bar. The sheet shows «Un movimento» and «Un'operazione» as the first pair; they tap «Un'operazione» and «Registra operazione» opens over Titoli. Umami gets `quick_add_opened {source: barra, area: investimenti}` and `quick_add_chosen {action: operazione, source: barra, here: true}`.

### 4.19 «Cerca» (search, sentences and questions)

One panel finds anything the user has, turns a typed sentence into a filled «Aggiungi» form and answers questions about the user's own money, from a total («quanto ho speso da Netflix nel 2026?») to an analysis the AI reads and the server computes («quanto spendo in media al mese al supermercato?», «in quale mese ho speso di più?»), and answers «how do I…» questions from our own help articles («come importo un csv?»). `SearchProvider` (app layout, [`components/domain/search/`](../../components/domain/search/)) owns the panel; the matching lives in [`lib/search/`](../../lib/search/) and the sentence reading in [`lib/commands/`](../../lib/commands/).

| Piece | How it works | Where |
|---|---|---|
| Opening | Desktop: a field at the right of the page title. Phone: pulling the page down from the top (a hint follows the finger, `usePullDown`), or the «Cerca» field heading «Altro». Anywhere: ⌘K / Ctrl K and «/» (not while typing in a field); `?cerca=<text>` links open it prefilled (the «Novità» entry), then the parameter is removed. Desktop shows a centred frosted panel, the phone a full-screen sheet with the last five picks (kept in `localStorage`, never amounts nor answers) and examples before typing. On the phone the field sits at the top of the full-screen sheet, under the status bar, so iOS never has to move the page to show it above the keyboard; the list under it gets a bottom padding as tall as the part of the sheet the keyboard covers (`visualViewport`), and that padding is the only thing that follows the keyboard. Touches on the blurred cover and on the field cannot pan the page (`touch-action: none`), and the list is always one pixel taller than its box, so a drag on a short list scrolls the list (`overscroll-behavior: contain`), never the page. Only the arrow keys scroll the list (within the list, never the window), and closing blurs the field at once, so the keyboard leaves with the panel | [`search-provider.tsx`](../../components/domain/search/search-provider.tsx), [`spotlight.tsx`](../../components/domain/search/spotlight.tsx), [`use-pull-down.ts`](../../components/layout/use-pull-down.ts) |
| Pages, settings, actions | A static index of screens, settings and «Aggiungi» actions, matched in the browser at every keystroke (Italian title, translated title and extra keywords such as «dark» or «csv»), so it answers offline. Pages the country lacks are left out (`isCountryPathAvailable`). Filter chips narrow to Movimenti, Investimenti, Impostazioni or Aggiungi | [`static-index.ts`](../../lib/search/static-index.ts), [`use-spotlight.ts`](../../components/domain/search/use-spotlight.ts) |
| The user's data | From two characters, 180 ms after the last keystroke, `GET /api/search?q=` (at most 80 characters). One query per group, all filtered by `user_id`, in parallel, each with its own limit (movements 5, securities 4, accounts, categories and subscriptions 3, debts, goals and pension funds 2). Plain names match with `ILIKE`; movement descriptions and notes and goal names are encrypted (§4.5), so the last 24 months of movements are read newest first, at most 6,000 (`MOVEMENT_SCAN_LIMIT`), decrypted and matched in Node; a typed amount («13,99») is matched exactly in SQL over all history. The same merchant many times is one row with a count. Movement and subscription rows carry the merchant logo Movimenti shows (`withMerchantLogos`, the signed `logoPath`), securities their mark (`InstrumentIcon`); the round icon stays when there is none | [`lib/search/server.ts`](../../lib/search/server.ts), [`app/api/search/route.ts`](../../app/api/search/route.ts) |
| Ranking and highlight | Accent- and case-insensitive: 3 when the text starts with the query, 2 when a word does, 1 inside a word; every word of the query must match. The best named hit (score 3, never a movement or an action) goes on top, then one block per kind in a fixed order (movements first, pages and actions last), so blocks never swap while the server answers; matched letters are bold | [`normalize.ts`](../../lib/search/normalize.ts), [`groups.ts`](../../lib/search/groups.ts) |
| Destinations | One movement opens its detail over the current page (`MovementDetailDialog`). The same merchant many times opens Movimenti with that text, an account with its chip, a category filtered: `?testo=`, `?conto=`, `?categoria=` (`movementsLink`), with `?periodo=anno|mese&data=` for the period of an answer, applied once by `LiquidityShell` and then removed from the address, scrolling to the list for text, category and period. «Aggiungi» actions open their form, everything else goes to its page | [`lib/liquidity/links.ts`](../../lib/liquidity/links.ts), [`liquidity-shell.tsx`](../../components/domain/liquidity/liquidity-shell.tsx) |
| Sentences | `parseCommand` reads Italian, English and German whatever the app language, in the browser at every keystroke: a verb or noun (comprato, sold, bezahlt, stipendio, Gehalt…), the numbers in the sentence's own format (amount, or quantity and price with «a», «at», «zu», «per»), a currency word, a date (ieri, last monday, 12. Oktober, 15/09, never in the future) and what is left as the subject. A bare amount with a currency and a name («Netflix 13,99 €») is a guessed spending. Questions are never read as something to add: those about the user's data get an answer (next row), the others stay searches. The draft is shown as «Da aggiungere» and fills the movement or operation form (`prefillFor`); for an operation the subject is looked up among the securities the user has traded, watches or created, and kept only if the name starts with it. Nothing is saved without the user's tap | [`lib/commands/parse.ts`](../../lib/commands/parse.ts), [`command-card.tsx`](../../components/domain/search/command-card.tsx) |
| Questions | `parseDataQuestion` reads, in the three languages: a total (a direction word such as speso, entrate, spent, ausgegeben; a calendar year or month, «quest'anno», «last month», «letzten Monat», this year when none; what is left as the words to look for, empty for all movements), a balance («saldo Fineco», empty for all accounts), the net worth, the portfolio or one holding («quanto vale Apple»), the next instalment. Any other number makes it something to add. The server (`searchEverything`) answers it first, then searches the words it names. Totals use the effective amount after «Dividi» (`amount - excluded_amount`, transfers excluded in full count nothing), as Movimenti: words that name one of the user's categories («ristoranti», «bar») sum that category in SQL over the whole period; other words are matched like the Movimenti text filter (inside the description or the note) on the decrypted movements of the 24-month window, and an answer whose period starts earlier says «solo gli ultimi 24 mesi». Balance, net worth, portfolio and instalment reuse the sidebar's loaders (`liquidity`, `loadSidebarSummary`, `loadSidebarDeadlines`), a past net worth the Panoramica history (`loadNetWorthSnapshotRows`), so the figures match those screens. The row («Netflix · 2026», «10 movimenti», −139,90 €) is written in the user's language by `answerTitle`/`answerLine` and opens Movimenti with the words or the category and the period, the account, Investimenti, the security, the loan | [`question.ts`](../../lib/commands/question.ts), [`answers.ts`](../../lib/search/answers.ts), [`answer-text.ts`](../../lib/search/answer-text.ts) |
| «Chiedi all'AI» | Offered when the rules found nothing (or only guessed), when the text reads as a question (`isQuestion`: a question mark, a question word such as «quanto», «mostra», «show», «zeige», or analysis words without an amount) and, for a question the rules answered, once that answer has no figure, with at least 3 words and 10 characters. For a question the row comes first as «Chiedi all'AI di fare i conti», so Enter asks; the rules leave to it every question with analysis words (`needsAnalysis`: media, quante volte, più, per categoria, rispetto a, average, times, most, Durchschnitt…). `POST /api/commands/interpret` refuses, in order: invalid sentences (over 160 characters, no letters), the public demo, users without the AI consent («Assistente AI», shared with category suggestions), a missing key or model. Then a 24-hour cache per user, sentence and day; then the counters on Redis (`commands:ai:*`): 10 per hour and 40 per day per user, 3,000 per day for the service, fail closed. The model (`COMMANDS_MODEL`, else `OPENROUTER_MODEL`) gets only the sentence, today's date and the language, through OpenRouter with zero data retention, 8 s timeout, JSON answer checked against a schema: either a record (the date kept within the last year and never ahead, the subject cleaned of markup and links), a help answer (next rows) or a question (`type`, direction, words, year and month, a past day for the net worth; or an analysis, next row), cleaned the same way (a year from 2000 to today, a future month falls back to the last one with that name). The model never sees a figure: the route computes the answer with `answerQuestion` on the user's rows and returns the row; the cache keeps the draft or the question, never the figure. The sentence is never logged | [`app/api/commands/interpret/route.ts`](../../app/api/commands/interpret/route.ts), [`guard.ts`](../../lib/commands/guard.ts), [`ai.ts`](../../lib/commands/ai.ts) |
| Analyses | The model fills one closed query (`AnalysisQuery`, [`analysis-schema.ts`](../../lib/commands/analysis-schema.ts), checked by zod and cleaned by `cleanAnalysis`): a measure (sum, average per movement, day, week, month or year, median, count, largest, smallest, list), a direction (spending, income, net), filters (words, a category, a spending group, an account, amounts above or below, weekdays or weekends), a period (the last 12 whole months and this one when none, «all» for the whole history, clamped to 2000–today), a split (category, group, merchant, account, month, week, weekday, year) with an order and at most 10 rows, and a comparison (previous period, a year before). It never writes SQL nor sees a figure. `answerAnalysis` matches the words to the user's own rows after the model is done: a category by its name in any language (default categories through their key) and, failing that, by the words of its description («supermercato» → Spesa); words left over by name only, so a merchant never becomes a category; an account by name (unknown: no figure, said on the card). Without words it reads only plain columns (date, effective amount, category, account) over any period, at most 60,000 movements (`ANALYSIS_ROW_LIMIT`); with words or a split by merchant it decrypts within the search window (24 months, 6,000 movements) and the card says «solo gli ultimi 24 mesi»; a list decrypts only the movements it shows. The pure engine ([`analysis-engine.ts`](../../lib/search/analysis-engine.ts)) computes the figure, the rows and the comparison: time splits are chronological bars (more than 36 months become years), name splits are ranked with «Altri» for the rest, an average per month divides by the months from the first movement the user has. The card ([`analysis-card.tsx`](../../components/domain/search/analysis-card.tsx)) shows what the figure is, the figure, how it was made, the change, the split, bars or movements, and «Cosa ho capito» as chips, so a wrong reading shows at a glance; Enter opens Movimenti on the same filter and period, each row its own part or the movement | [`lib/commands/analysis.ts`](../../lib/commands/analysis.ts), [`lib/search/analysis.ts`](../../lib/search/analysis.ts), [`analysis-text.ts`](../../lib/search/analysis-text.ts) |
| Help questions | A «how do I / what is» question (`isHelpQuestion`: «come», «posso», «perché», «dove», «cos'è», «how», «can I», «why», «wie», «kann ich», «was sieht»…, never «quanto», «how much», «wie viel») is answered from the help articles ([`lib/help/articles.ts`](../../lib/help/articles.ts), 25 curated questions with their answer, page or «Aggiungi» form and keywords, the same list the Aiuto page shows as its FAQ). In the browser `matchHelp` scores each article by the question's topic words found in its Italian and translated question and its keywords, give or take an ending (all but the last two letters shared), each word weighing less the more articles share it, keeps those at least half as good as the best (at most 3) and drops those about a screen the country lacks; they show as «Dalla guida» with the first answer open. When the rules find none, or for any help question the user asks the AI for, the row reads «Chiedi all'AI» with «Ti risponde con le parole della guida»: the model gets the sentence and, in the system prompt, every article as «id: question → answer», and returns `{"help":{"answer","articles"}}`, an answer of at most three sentences written only from those articles in the app's language and the ids it used. The server keeps only known ids available in the user's country (`cleanHelpIds`), strips control characters, markup and links from the text and cuts it at 420 characters on a sentence; without a known id it answers «none» («Nella guida non c'è una risposta: scrivici da Aiuto»). The card ([`help-card.tsx`](../../components/domain/search/help-card.tsx)) says «Scritta dall'AI con la guida», shows the text, then the articles it came from (a tap opens one in place), «L'AI può sbagliare: sotto trovi le risposte della guida», the article's page or form («Vai alla pagina», «Apri il modulo», also on Enter) and «Non è quello che cercavi? Scrivici» (`/aiuto?da=cerca`). The model never sees the user's data here either: no figure, no movement, no setting | [`lib/help/`](../../lib/help/), [`use-spotlight.ts`](../../components/domain/search/use-spotlight.ts) |
| Signals | Logs `search.query.completed` (`count`, `durationMs`, `outcome: capped` when the scan hit its cap, `kind` of the question answered), `commands.ai.interpreted` (`outcome`, `question` when the model read one, `help` when it answered from the guide), `commands.ai.refused` (service ceiling, Redis down), `commands.ai.failed`, `search.analysis.completed` (`kind` = measure and split, `outcome`: found, empty, capped, missing_account, `count`, `durationMs`). Metrics `buddybudget_search_queries_total{movements,answer}`, `buddybudget_search_duration_seconds`, `buddybudget_command_ai_requests_total{outcome}`, `buddybudget_command_ai_request_duration_seconds`, `buddybudget_search_analyses_total{measure,group_by,outcome}`, `buddybudget_search_analysis_duration_seconds`; dashboard row and two alerts in the infra repo (runbook `cerca-ai.md`). Umami `search_opened` (`source`), `search_result_opened` (`group`, `position`, `length`), `search_command_opened` (`kind`, `source`, `complete`), `search_ai_asked` (`outcome`), `search_answer_shown` (`kind`, `source`: once per kind per opening), `search_analysis_shown` (`measure`, `groupBy`, `compare`, `found`), `search_help_shown` (`id` of the first article, `source`: rules or AI; `search_answer_shown` with `kind: aiuto` too) | [`metrics.ts`](../../lib/observability/metrics.ts), [`track.ts`](../../lib/analytics/track.ts) |

Example: on Investimenti the user presses ⌘K and types «netflix». The static index finds nothing; the server finds 13 movements «Netflix» in the last two years and the subscription, so the panel shows «Netflix · 13 movimenti» (Enter opens `/liquidita?testo=Netflix`, scrolled to the list) and «Netflix · Abbonamento». They clear the field and type «comprato 3 Apple a 50 € oggi»: the rules read a purchase of 3 at 50 EUR today of «Apple», Apple is among their securities, and the first row is «Da aggiungere: Acquisto · Apple · 3 × 50 €»; Enter opens «Registra operazione» over Investimenti with those values. With «ieri benzina venti euro» the rules find no verb and no number, so «Chiedi all'AI» appears; one tap sends only that sentence and opens the movement form with 20 € «Benzina» yesterday, and asking the same again within the day answers from the cache.

Example (a question): in October 2026 the user types «soldi spesi su Netflix nel 2026». The rules read a total of spending, period 2026-01-01 to 2026-12-31, words «netflix»; no category is called Netflix, so the server decrypts the movements since October 2024 (the window), keeps those of 2026 whose description contains «netflix» (ten charges of 13,99 €), and answers «Netflix · 2026 · 10 movimenti · −139,90 €» with the Netflix logo, above the usual «Netflix · 13 movimenti» row. Enter opens `/liquidita?testo=netflix&periodo=anno&data=2026-01-01`: Movimenti on the year 2026 filtered on «netflix», the same ten movements. «quanto ho speso al bar quest'anno» matches the category «Ristoranti & Bar» and sums it in SQL; «quanto ho buttato in pizza la scorsa estate» is not read by the rules (no direction word), so «Chiedi all'AI» appears; the model returns `{"question":{"type":"totale","direction":"uscite","subject":"pizza","year":2026}}` and the server computes the total as above.

Example (an analysis): on 3 November 2026 the user types «quanto spendo in media al mese al supermercato?». The rules see «media» and leave it to the AI; the first row is «Chiedi all'AI di fare i conti», and Enter sends only the sentence. The model returns `{"question":{"type":"analisi","measure":"media","per":"mese","direction":"uscite","category":"supermercato"}}`; `cleanAnalysis` sets the period from 2025-11-01 to 2026-11-03. No category is called «supermercato», but Spesa's description starts with «Supermercato, alimentari…», so the server sums Spesa in SQL columns only: 4.180 € over 12,1 months since the first movement of the period, and the card reads «Spesa al mese · in media · 345 € · 96 movimenti, su 12 mesi», with a bar per month (the highest in yellow) and the chips «Uscite · Spesa · Ultimi 12 mesi». A tap on the October bar opens Movimenti on Spesa in October 2026.

Example (a help question): the user types «come importo un csv?». `isHelpQuestion` sees «come»; `matchHelp` finds «importo» and «csv» in the article `import-csv` (keywords «csv», «estratto conto»…) and nothing half as good elsewhere, so the card «Dalla guida» shows its answer, and Enter opens «Importa un file» (the article's `quickAdd`). For «perché alcuni movimenti non contano nelle spese?» the rules no longer read a total of spending (`isHowToQuestion`: «perché», «come faccio», «how do I», «warum»… never open a question about figures) and find two articles, «Dividi» and transfers, each covering part of it; a tap on «Chiedi all'AI» returns `{"help":{"answer":"Un movimento non conta nelle spese quando ha la categoria «Trasferimenti tra i miei conti» o quando con «Dividi» ne hai escluso una parte…","articles":["giroconti","dividi"]}}`, and the card shows that text with the two articles under it.

### 4.20 AI applications (MCP)

`/api/mcp` serves AI applications such as Claude, off unless `MCP_ENABLED=true`. The app is its own OAuth server (`@better-auth/mcp`); applications identify themselves with a Client ID Metadata Document.

- **Permissions**: `finance:read` is required, `finance:write` is optional and can be refused on the consent page. The endpoint reads the consent at every call, so revoking takes effect at once; write tools need the scope in both the token and the consent.
- **Tools**: the five summaries in `lib/mcp/server.ts` reuse the loaders in `lib/views`. All the others are declared in `app/api/mcp/tools/`, one file per area, and call the app's route handlers in process through `callRoute`. A new tool is an entry in one of those files; it holds no business logic.
- **Identity**: `runAsMcpUser` sets the user for the duration of the call and a better-auth hook returns it from `getSession`. The session is dated 1970, so routes that need a recent sign-in refuse.
- **Not offered**: sign-in, sessions, wiping data, bank and broker connections, imports, consents.

Tests: `app/api/mcp/route.test.ts`. Decisions: `docs/decisioni/2026-12-28-mcp-read-only-oauth.md`, `docs/decisioni/2026-12-28-mcp-write-tools.md`.

### 4.21 Panoramica: the chart and the sections the user chooses

Panoramica always shows the net worth with its chart ([net-worth.md](net-worth.md) §4.9). Everything under or beside it is a section the user adds, removes and orders with «Personalizza».

| Piece | How it works | Where |
|---|---|---|
| Sections | Closed list `OVERVIEW_SECTION_IDS`: `month`, `investments`, `accounts`, `dues`, `goals`, `budget`, `fire`, `composition`, `holdings`, `watchlist`. Default: month, investments (only with investments), accounts. `fire` and `goals` are not offered where the country hides them | [`lib/overview/sections.ts`](../../lib/overview/sections.ts) |
| Saved choice | `auth_user.overview_sections` (`text[]`, migration 0058). `null` = never touched, so the default can still change; an empty list = only the chart. Read in the app layout, so the first render is already right; unknown ids are ignored. Saved with `PATCH /api/user/settings {overviewSections}` | [`sections.server.ts`](../../lib/overview/sections.server.ts), [`overview-sections-provider.tsx`](../../components/overview-sections-provider.tsx) |
| Saving | Optimistic, a failed save goes back and says so in the panel. In the public demo the choice lives only in the page (writes are refused there) | same |
| Panel | From 1024 px a side panel that narrows the page (`--page-panel` on `<html>`, read by `<main>`), so each change shows live; below, a dialog, on the phone a bottom sheet. Switches, arrows and, on desktop, a drag handle. Opened by the button, from Impostazioni, from «Cerca» or with `/panoramica?personalizza=1` | [`customise-panel.tsx`](../../components/domain/overview/customise-panel.tsx), [`customise-list.tsx`](../../components/domain/overview/customise-list.tsx), [`customise.tsx`](../../app/(app)/panoramica/customise.tsx) |
| Layout | `layoutOverviewSections` puts the first sections beside the chart when they fit its height, the others in two columns; an odd last one takes the whole row | [`page.tsx`](../../app/(app)/panoramica/page.tsx) |
| Data | One container per section with its own queries: a section that is not on the page loads nothing | [`overview-section.tsx`](../../app/(app)/panoramica/overview-section.tsx) |
| Signals | Log `user.overview_sections.updated` (`count`); Umami `overview_customise_opened` (`from`), `overview_section_changed` (`section`, `action`, `count`), `overview_sections_reset`, `overview_section_clicked` (`section`) | [`lib/analytics/track.ts`](../../lib/analytics/track.ts) |

Example: Anna has the default page and turns on «Prossime rate», then moves it to the top. The saved list is `["dues","month","investments","accounts"]`; on her phone the page already opens in that order.

## 5. Limits and out of scope

- The layer rule is a convention; no lint rule enforces it, and `components/ui/` depends on `components/motion/` and `lib/`.
- No offline support and no push notifications: the PWA is installable only.
- «Dall'ultima visita» is a toast that leaves after 10 seconds: what waits stays where it lives (Liquidità, Abbonamenti, Importazioni). Bank connections about to expire keep their own banner, upcoming instalments «Prossime rate».
- better-auth's rate limiter is not backed by Redis, so its counters are per pod.
- `resolveDbSsl` can throw on multi-host Postgres URLs, and the migrator image does not force TLS (CLAUDE.md "Known technical debt").
- better-auth writes its internal errors to the console, outside `logger`.
- The "hide amounts" mask covers what goes through `lib/format` (§4.13); text the server renders (emails) and form fields keep the real value. The lint guard does not see `lib/` helpers that build their own strings.
- No Content Security Policy header is set (comment in `next.config.ts`).
- «Aggiungi» tiers are fixed for everyone: they do not learn from what each user adds most. Empty states keep their own add buttons, and so do actions tied to a row (renewing a bank connection, an operation on one security).
- The visitor's country comes only from Cloudflare (`CF-IPCountry`, the zone's IP geolocation): without it (self-hosted, local development) the browser language decides, as before. A country is a guess from the IP address, so a VPN or travel can propose the wrong language; the user's choice always wins and is kept.
- `OTHER` is one bucket: the app does not store which country it was, so adding a country's rules later means asking those users to pick it in Impostazioni.
- «Cerca» reads movement text only in the last 24 months and at most 6,000 movements per search (amounts over all history); older text is found with the search in Movimenti over a longer period. Answers to questions with words have the same window (said on the row); those for a category or for all movements cover any period. Periods are calendar years and months only: «last summer» or «the last three months» go to the AI, which answers for the calendar year they fall in. The question rules use the server's day. Sentences are read in Italian, English and German only; other languages need «Chiedi all'AI». Securities not yet in the user's list are not looked up on the market. Analyses compute only the closed measures, splits and comparisons of `AnalysisQuery` (no percentiles, trends or forecasts, no investments, debts or pension); the link to Movimenti keeps the period only when it is one calendar year or month, and one filter (category, else account, else words); a category is matched by name or by the words of its description, so a word that fits neither is looked for in the movements' text.
- Help answers come only from the 25 articles in `lib/help/articles.ts`: a question they do not cover gets «Scrivici», never an answer made up from elsewhere. The articles are written by hand, so a change to a screen they name has to update them (they quote button and screen names). The AI's text is not checked sentence by sentence against the articles: the prompt forbids anything they do not state and the card always shows the articles under it, saying the AI can be wrong.
- Only strings passed through `translate` (server `getTranslator`, client `useLocalization`) change with the language; anything rendered as a literal stays Italian.

## 6. Tests

Tests run with Vitest against `DATABASE_URL` (a migrated database; CI runs `pnpm db:migrate` first, then two shards). Files ending in `.integration.test.ts` use the real database.

| File | Asserts |
|---|---|
| [`proxy.test.ts`](../../proxy.test.ts) | Deactivated, legal acceptance and onboarding gates, their order, allowed APIs |
| [`lib/observability/with-route.test.ts`](../../lib/observability/with-route.test.ts) | `x-request-id` handling, generic 500, quiet success, 429 as warn, static metric name, immutable redirect headers, user binding |
| [`lib/env.test.ts`](../../lib/env.test.ts) | Required and optional variables, names-only error message |
| [`lib/crypto/field-encryption.test.ts`](../../lib/crypto/field-encryption.test.ts) | Round trip with random IV, plain passthrough, no double encryption, failure without or with a wrong key, key length |
| [`lib/db/encrypt-fields.test.ts`](../../lib/db/encrypt-fields.test.ts), [`encrypt-fields.integration.test.ts`](../../lib/db/encrypt-fields.integration.test.ts) | Backfill of plain rows, idempotence |
| [`lib/db/ssl.test.ts`](../../lib/db/ssl.test.ts), [`baseline.test.ts`](../../lib/db/baseline.test.ts) | TLS resolution, baseline marking |
| [`lib/localization/config.test.ts`](../../lib/localization/config.test.ts), [`completeness.test.ts`](../../lib/localization/completeness.test.ts), [`guard.test.ts`](../../lib/localization/guard.test.ts) | Allowed country/language pairs, German route policy, catalog parity and interpolation, guard behaviour |
| [`lib/features/catalog.test.ts`](../../lib/features/catalog.test.ts) | Catalog integrity and sidebar consistency |
| [`lib/quick-add/actions.test.ts`](../../lib/quick-add/actions.test.ts) | «Aggiungi» tiers and order, no pension fund outside Italy, form or page for every action, `?aggiungi=` links, closed areas for the events |
| [`lib/search/server.integration.test.ts`](../../lib/search/server.integration.test.ts), [`search.test.ts`](../../lib/search/search.test.ts) | Each user sees only their own data, where results land, exact amounts, the 24-month window and the scan cap; answers: a merchant over a year, a month after «Dividi» without full transfers, a category in SQL, a period older than the window, balances only of one's own accounts; matching, amounts typed by people, static index by country |
| [`lib/commands/parse.test.ts`](../../lib/commands/parse.test.ts), [`guard.test.ts`](../../lib/commands/guard.test.ts), [`ai.test.ts`](../../lib/commands/ai.test.ts) | Sentences in three languages, numbers and dates, questions never read as something to add; per-user, daily and service limits, fail closed; the cache of drafts and questions (old entries too); the model's record, question or help answer validated and cleaned (unknown articles dropped, markup and links removed, length cut) |
| [`lib/help/match.test.ts`](../../lib/help/match.test.ts) | Help questions told apart from questions about figures in three languages, matching whatever the ending or language, at most three answers, articles closed in the country left out, every article translated |
| [`lib/search/analysis-engine.test.ts`](../../lib/search/analysis-engine.test.ts), [`analysis.integration.test.ts`](../../lib/search/analysis.integration.test.ts) | Every measure and split, chronological series and the 36-bucket fold, «Altri», comparisons, averages per time unit from the first movement, effective amounts and transfers; on the real database: only the user's own movements, a category found by its description, an unknown account with no figure |
| [`lib/commands/question.test.ts`](../../lib/commands/question.test.ts), [`lib/search/answer-text.test.ts`](../../lib/search/answer-text.test.ts) | Totals, balances, net worth, portfolio and instalment questions in three languages, plain searches left alone; the words of each answer row |
| [`components/layout/use-window-at-top.test.ts`](../../components/layout/use-window-at-top.test.ts) | Which focused elements hold the keyboard open, when the window goes back to the top |
| [`lib/format.test.ts`](../../lib/format.test.ts) | Currency formatting, the hide-amounts mask on `formatCurrency` and `privateNumberFormat` |
| [`lib/cron/auth.test.ts`](../../lib/cron/auth.test.ts) | Bearer check for crons and metrics |
| [`lib/health/readiness.test.ts`](../../lib/health/readiness.test.ts) | Readiness timeouts and per-dependency status |

## 7. Related

- Sibling architecture docs: [background-jobs.md](background-jobs.md), [investments.md](investments.md), [market-data.md](market-data.md), [taxes.md](taxes.md), [pension.md](pension.md), [debts.md](debts.md), [net-worth.md](net-worth.md), [bank-sync-and-imports.md](bank-sync-and-imports.md), [categorisation.md](categorisation.md), [analytics-and-goals.md](analytics-and-goals.md)
- Documentation index: [`docs/README.md`](../README.md); self-hosting: [`docs/self-hosting.md`](../self-hosting.md); releases: [`docs/rilasci.md`](../rilasci.md)
- Decisions: [`2026-10-12-cifratura-campi.md`](../decisioni/2026-10-12-cifratura-campi.md), [`2026-10-13-paese-prodotto-e-lingua.md`](../decisioni/2026-10-13-paese-prodotto-e-lingua.md), [`2026-10-14-pianificazione-finanziaria-germania.md`](../decisioni/2026-10-14-pianificazione-finanziaria-germania.md), [`2026-10-10-self-hosting-docker.md`](../decisioni/2026-10-10-self-hosting-docker.md), [`2026-10-15-english-as-repo-language.md`](../decisioni/2026-10-15-english-as-repo-language.md), [`2026-10-25-cerca.md`](../decisioni/2026-10-25-cerca.md), [`2026-10-26-cerca-sul-telefono.md`](../decisioni/2026-10-26-cerca-sul-telefono.md); earlier decisions in [`decision-log.md`](../decision-log.md)
- Specs: [`2026-07-03-tech-stack-architecture-design.md`](../superpowers/specs/2026-07-03-tech-stack-architecture-design.md), [`2026-09-27-osservabilita-app-fase-a-design.md`](../superpowers/specs/2026-09-27-osservabilita-app-fase-a-design.md)


## Guided self-hosting and personal access

The self-host installer saves private configuration atomically, activates the CSV worker profile when OpenRouter is configured, and starts services only on request. The launcher waits for readiness before showing the public URL and instructions derived from the running container. Main's password login, SMTP/Resend transport and signup restrictions remain the defaults for server installations.

Personal access is opt-in (`SELF_HOSTED=true`, `SELFHOST_AUTH_MODE=local`) and requires a loopback binding and matching HTTP app/auth URLs. Startup creates one fixed owner under a Postgres transaction/advisory lock and rejects a database with other users. A Better Auth plugin creates a signed normal session after Host, Origin and Fetch-Site checks; unauthenticated APIs still return 401. Interactive auth methods are disabled and account controls omit password/session management. Returning to server mode preserves the owner and categories while revoking automatic sessions; password access can be provisioned with the existing account administration command.

Configuration status in Settings contains booleans only, never secrets. Notifications use the configured SMTP or Resend transport and require a recipient in personal mode. Uninstall preserves data by default; purge requires explicit confirmation. Logs: `selfhost.local_request.rejected` (warn, `reason` = `config`/`host`/`origin`/`cross_site`/`endpoint`), `selfhost.local_session.created` (hashed `user`) and `selfhost.local_owner.created`/`mode_changed`/`unchanged` at startup (`phase` = access mode). The mode marker row in `auth_account` (`selfhost-mode`) is bookkeeping and is left out of the linked sign-in providers. Regression coverage lives in `scripts/selfhost/verify.mjs`, `lib/selfhost/`, local auth plugin/owner tests and `proxy.test.ts`.
