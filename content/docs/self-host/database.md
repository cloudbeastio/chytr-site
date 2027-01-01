---
title: Database and Edge Functions
description: Intended commands to apply migrations and deploy Edge Functions on your project.
keywords: database, migrations, edge functions, postgres
section: self-host
order: 2
status: published
unlisted: false
---

# Database and Edge Functions

> **Pre-release.** The local install is verified through the first task on a clean stack: `supabase start`, `node scripts/setup.mjs` (asks for the first admin's email), sign in, and `task_create` from the session and over MCP. The hosted Supabase path (`supabase link`, `db push`, `functions deploy`) is not rehearsed; report anything that does not match these steps.

Apply the database before you deploy the app. The app calls RPCs that the migrations define.

## Link your project

From the repo root, point the CLI at the project you created. Do not use the `project_id` in `supabase/config.toml`: it is the placeholder `your-project-ref` and names the local stack only.

```bash
supabase link --project-ref <your-project-ref>
```

Always pass `--project-ref` with your own ref. `supabase link` stores it under `supabase/.temp/`, and later `db push` and `functions deploy` commands use it. Before you push anything, check which project the CLI is linked to (`supabase projects list` marks the linked one). Linking on a fresh project has not yet been rehearsed end to end.

## Apply migrations

```bash
supabase db push
```

The CLI applies `supabase/migrations` in filename order and records them in `supabase_migrations.schema_migrations`. That is the frozen baseline, `00000000000000_baseline.sql`, and then one `<version>_release_<line>.sql` file per release since v0.1.4 (see [Upgrading](/docs/self-host/upgrading)). A second `db push` reports `Local database is up to date` (or the remote equivalent). Do not edit a migration after it has been applied. Do not run dashboard DDL as a substitute.

The baseline needs the extensions listed in [Requirements](/docs/self-host/requirements). A local `supabase start` provides all of them.

## Local stack

Before the first `supabase start`, add the sign-in code to the email: create the template file and the `config.toml` lines in [Sign-in email must carry the code](/docs/self-host/app#sign-in-email-must-carry-the-code). Without them nobody can sign in, and adding them later needs a restart.

From the repo root, `supabase start` applies every file in `supabase/migrations` (the baseline, then the release files), then serves Auth, REST, and Edge Functions. It prints the API URL and the local keys. Put those in `apps/cockpit/.env.local`. A local run does not use `supabase link`, `supabase db push`, or `supabase functions deploy`. `functions deploy` needs a linked hosted project. The hosted link path above is still unrehearsed.

`supabase start` on a current CLI prints the keys as **Publishable** and **Secret**. Publishable is the value for `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Secret is the value for `SUPABASE_SERVICE_ROLE_KEY` and for the service-role calls in [First user](/docs/self-host/first-user).

If another local Supabase project is already running on the machine, `supabase start` stops with `Bind for 0.0.0.0:54322 failed: port is already allocated`. Either stop that project (`supabase stop --project-id <its id>`) or give this one its own `project_id` (the first setting in the file, any short name) and its own ports in your local copy of `supabase/config.toml` (`port` under `[api]`, `[db]`, `[studio]`, `[inbucket]` and `[analytics]`, plus `shadow_port` under `[db]`). The shipped file has no `[inbucket]` and no `[analytics]` section, so add each with `enabled = true` and a `port`. The defaults they replace are 54321 (API), 54322 (database), 54323 (Studio), 54324 (mail catcher) and 54327 (analytics); a start that gets past the database port can still stop on 54327.

Then use your ports wherever these pages use a default. Every `curl` example that names `http://127.0.0.1:54321` means the API URL that `supabase start` printed, the `psql` examples use the database port, and the sign-in email is at the mail catcher (Mailpit) URL from the same output. These settings do not change the app's own URL, `http://127.0.0.1:3000`. If port 3000 is taken too, see [If port 3000 is taken](/docs/self-host/app#if-port-3000-is-taken).

### The owner id

The baseline contains no real user id. About 30 functions and 12 column defaults assign one fixed owner id to records that agents and background jobs create. The setup command creates the first admin with that id, so those records belong to a real person. See [First user](/docs/self-host/first-user). Until the setup command has run, no user holds the id and writes that assign it fail on the owner foreign key.

**New project** from the UI goes through the project gate: it creates a pending `project_create` approval, and the project is written when that approval is approved. The gate lets the owner id through, which is now the first admin. Before v0.1.6 the first user had a different id and approving the card produced another pending card instead of the project. The approve step was not walked through the UI again on v0.1.6; report it if the project does not appear. The self-host seed registers the `projects_creation_gate` actor that the gate writes its card as, and creates the `Default` project that the first `task_create` uses.

`db push` does not run `supabase/seed.sql`. `supabase start` and `supabase db reset` do. The seed inserts the three domains, the `projects_creation_gate` actor and the actors that approval cards are written as. It also sets `feature.cockpit_four_destinations` and `feature.cockpit_task_first` to `true` in `app_settings`, so a new install starts on the New UI. It skips the default project until the first admin exists. The setup command (`node scripts/setup.mjs`) creates that person and then runs the same file again, which fills `public.projects` and `app_settings.default_project_id`. Neither `db push` nor the seed creates a user. See [First user](/docs/self-host/first-user).

## Background jobs

Search indexing, sync and workflow triggers run as scheduled jobs inside your database (`pg_cron`). The migrations ship the list of jobs. The setup command creates them. An install made with v0.1.7 or earlier has no jobs until you upgrade.

On a new install, the first-run setup does it:

```bash
node scripts/setup.mjs
```

On a local stack, `node scripts/upgrade.mjs` does it as its last step. After you upgrade a hosted project by hand, run:

```bash
SUPABASE_URL=https://<your-project-ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<key> node scripts/setup.mjs --jobs-only
```

All three are safe to repeat. A job you switched on or off stays that way.

Setup stores two values in Supabase Vault:

- `project_url`: the address the database calls Edge Functions on. On a local stack this is `http://api.supabase.internal:8000`, the API's name inside the stack's Docker network. Set `JOBS_PROJECT_URL` to use another address.
- `edge_cron_secret`: a random value that proves to a function that a job called it. The database makes it. It is never printed.

18 jobs start on: search indexing (every minute), ingestion, workflow triggers, the flow worker, Google sync, the lease and message sweeps, the missed routine check, and clean-up. None of them calls a paid model or sends anything. Google sync does nothing until a Google account is connected: [Google setup](/docs/self-host/google).

13 jobs start off. Turn one on when you have what it needs. All of them except the Notion sync can cost money, send email, post to X or hand addresses to Resend. The Notion sync needs a short setup first: [Turn on meeting sync](#turn-on-meeting-sync). So does the newsletter: [Newsletter setup](/docs/self-host/newsletter). And X posts: [X setup](/docs/self-host/x).

The list, and how to turn one on or let an agent ask you to, is in [Queues](/docs/features/queues#background-jobs-on-a-self-hosted-install).

Notes on accounts, contacts, deals and projects become searchable on their own. An activity becomes searchable only after it has a quality label. The job that writes that label, `routine-cb-activity-classifier`, starts off because it calls Anthropic.

### Turn on meeting sync

The Notion meeting sync starts off. To turn it on:

1. Create the first admin with `node scripts/setup.mjs`. Without one, the sync refuses to run.
2. In Notion, create an internal integration and connect it to your meetings database.
3. In chytr, open Integrations, then Notion. Save the integration's token and the link of the database.
4. Make sure the database has a text column named `Summary`. A `Date` column is optional. Column names are case-sensitive.
5. Do a dry run. Open Queues, find `notion-sync-poll` and choose Resume. chytr counts the notes it would save and saves none.
6. Confirm to turn the sync on. It then runs at the start of each hour.

An agent can do steps 5 and 6 and ask you to approve. The full list of columns and what each error message means are in [Notion meeting sync](/docs/features/meeting-pipeline#notion-meeting-sync).

## Edge Functions

Sign-in and the task board use Supabase Auth and PostgREST RPCs. They do not require an Edge Function. You deploy functions when you turn on the features that call them. 37 functions ship in this export.

> The Instagram and TikTok publishers and their MCP servers, the Notion marketing bridge, the analytics drain, and the chytr log ingest do not ship. Do not expect them to exist on your project.

**Waking agents starts off.** `ops-dispatch` calls an agent's address and `ops-heartbeat` runs the schedules. Both functions are in the release from v0.1.9; the job that calls them is switched off. A local stack already serves them. On a hosted project, deploy both. They do nothing until an admin turns on agent wake-ups. The other [background jobs](#background-jobs) do not depend on them. While wake-ups are off, an agent gets its work by asking for it over MCP.

An agent that runs in the cloud can only work on an install it can reach over the internet. An install on `127.0.0.1` needs an agent on the same computer. See [Connecting agents](/docs/features/agents#let-chytr-wake-your-agent).

### Authentication

Every function runs with `verify_jwt = false` in `supabase/config.toml`, so the Supabase gateway does not check a JWT. Each function authenticates its own callers. Deploy with `--no-verify-jwt` as well, so the setting holds even if a config block is missing:

```bash
supabase functions deploy <name> --no-verify-jwt
```

`functions deploy` needs a linked project. Without `supabase link` it stops with `Cannot find project ref. Have you run supabase link?`.

The auth modes in the table below are:

- **Service key.** `Authorization: Bearer <service key>`, compared in constant time against `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY` on projects that use the new key format). Only a bearer equal to that key is accepted. A hand-written token with a `service_role` claim is not.
- **Cron secret.** An `x-cron-secret` header, checked by calling the service-role-only RPC `edge_cron_secret_verify` against a value stored in Vault. Pg_cron and trigger calls send it. Functions that accept it also accept the service key.
- **Admin user.** A signed-in user JWT whose `user_profiles.is_admin` is true. Only some functions accept it, in addition to the machine modes.
- **User JWT.** A signed-in user, validated with `auth.getUser`.
- **PAT or OAuth.** A personal access token or an OAuth token for an MCP client.
- **HMAC.** A GitHub webhook signature.
- **Svix signature.** The signed webhook headers Resend sends, checked against the stored webhook secret.
- **Shared secret.** An `x-newsletter-signup-secret` header, compared in constant time against the stored signup secret.

A call that fails every mode gets a 401.

### Function reference

| Function | What it does | Kind | Auth | Secrets and config it reads |
|---|---|---|---|---|
| `mcp` | The MCP server: tools for tasks, approvals, entities, search, files, and more | User-facing | PAT or OAuth | `MCP_RESOURCE_URL`, `MCP_PUBLIC_ORIGIN`, `MCP_AUTH_SERVER`, `MCP_AUTO_ACTOR`, `COCKPIT_APP_URL`, `CHYTR_URL`, `CHYTR_API_KEY` (optional, best-effort) |
| `auth-pages` | Serves the sign-in, token, account, integrations, and MCP consent pages | User-facing | Public HTML; the pages call Supabase Auth | `AUTH_PAGES_HTML`, `PUBLIC_BASE_URL`, `SUPPORT_EMAIL` |
| `auth-token` | Password and email-code sign-in for the auth pages | User-facing | Public endpoint, validates credentials | none beyond platform keys |
| `auth-pat` | Creates and manages personal access tokens | User-facing | User JWT | `AUTH_ALLOWED_ORIGINS` |
| `oauth-integrations` | Provider connect for Google, GitHub, and X: start, callback, complete, disconnect | User-facing | User JWT; the provider callback is a bounce only | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`, `X_OAUTH_CLIENT_ID`, `X_OAUTH_CLIENT_SECRET`, `INTEGRATIONS_OAUTH_STATE_SECRET`, `OAUTH_INTEGRATIONS_REDIRECT_URI`, `OAUTH_UI_RETURN_ORIGINS`, `COCKPIT_ORIGIN`, `GOOGLE_OAUTH_SCOPES`, `X_OAUTH_SCOPES`, `GITHUB_OAUTH_SCOPES` |
| `cockpit-api` | chytr reads, notification resolve, and redirect info | User-facing | User JWT (OAuth client tokens are rejected) | platform keys |
| `search` | Semantic search over the RAG index | User-facing | User JWT (OAuth client tokens are rejected) | platform keys |
| `task-close-gate` | Checks linked pull requests, merges them, and closes a task | User-facing | User JWT | GitHub App values below |
| `github-repo-status` | Refreshes the cached repo, pull request, and branch state; archive action | User-facing and worker | User JWT, or cron secret or service key for reconcile. Archive needs a signed-in admin user | `GITHUB_ORG`, GitHub App values below |
| `github-webhook` | Receives GitHub App webhooks to keep the pull request cache current | Webhook | HMAC (`X-Hub-Signature-256`) | `GITHUB_WEBHOOK_SECRET` |
| `voice-pages` | Serves the voice agent page | User-facing | Public HTML | `AUTH_PAGES_HTML` |
| `voice-token` | Mints a short-lived PAT and an xAI client secret for the voice page | User-facing | User JWT | `XAI_API_KEY`, `XAI_SKILL_COLLECTION_ID` |
| `record-update` | chytr entity edits that write to a GitHub wiki repository and mirror to Postgres | User-facing | User JWT | GitHub OAuth values, `GITHUB_ORG` |
| `agent-bus` | HTTP facade for the agent message bus | Worker or client | Cron secret or service key. Reads and ack also accept an admin user | platform keys |
| `cb-activity-classifier` | Labels activities with a quality class and work type | Worker | Cron secret or service key | The stored Anthropic key (see Secrets), `ANTHROPIC_MODEL`, `CB_ROUTINES_REPO`, `CB_ROUTINES_REF`, `CB_ROUTINES_SKILL_BASE_URL` |
| `cb-activity-process` | Per-activity processing: links, merge proposals, signals | Worker | Cron secret or service key | The stored Anthropic key (see Secrets), `ANTHROPIC_MODEL`, `CB_ROUTINES_REPO`, `CB_ROUTINES_REF`, `CB_ROUTINES_SKILL_BASE_URL` |
| `decision-worker` | Drains the decision job queue | Worker | Cron secret or service key | The stored Anthropic key (see Secrets) |
| `enrichment-worker` | Drains the enrichment queue: link, enrich, web enrich, sentiment, scorecard | Worker | Cron secret or service key | `EXA_API_KEY`, `ENRICHMENT_WORKER_BATCH`, `CB_SCORECARD_ENABLED` |
| `extraction-route` | Runs extraction for one activity, called by a database trigger | Worker | Cron secret or service key | platform keys |
| `icp-scoring-worker` | Re-scores accounts against the active ICP version | Worker | Cron secret or service key | `XAI_API_KEY` |
| `ingestion-worker` | Drains the Gmail and Calendar ingestion queue | Worker | Cron secret or service key | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `INGESTION_WORKER_BATCH` |
| `google-sync` | Hourly poll that enqueues Gmail and Calendar ingestion per connection | Worker | Cron secret or service key | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` |
| `notion-sync` | Saves Notion meeting notes that have a summary and are not yet stored. Compares the full list on each run | Worker | Cron secret, service key, or admin user | `NOTION_INTEGRATION_TOKEN`, `NOTION_MEETING_NOTES_DB_ID`, `NOTION_MEETING_BLOCK_VERSION`, `MEETING_POLL_MODE`, `MEETING_POLL_DRY_RUN`, `MEETING_POLL_SETTLE_MINUTES`, `MEETING_POLL_MAX_SAVE_PER_TICK`, `MEETING_POLL_TIME_BUDGET_MS`, `MEETING_POLL_FETCH_BODY` |
| `rag-worker` | Chunks and embeds content into the RAG index | Worker | Cron secret or service key | `RAG_WORKER_BATCH` |
| `skill-sync` | Uploads skill markdown to an xAI collection | Worker | Cron secret or service key | `XAI_API_KEY`, `XAI_MANAGEMENT_API_KEY`, `XAI_SKILL_COLLECTION_ID`, `SKILL_SYNC_BATCH` |
| `pgflow-step-worker` | Executes workflow step tasks | Worker | Cron secret or service key | platform keys |
| `backfill-orchestrator` | Manual backfill of ingestion processing and embeddings | Operator | Service key | platform keys |
| `search-maintenance` | Daily, weekly, and monthly search index maintenance | Worker | Service key only | platform keys |
| `newsletter-subscribe` | Records a newsletter signup sent by your website's server, then adds the contact to the Resend segment and sends the welcome email | Server-to-server | Shared secret | `NEWSLETTER_SIGNUP_SECRET`, `RESEND_API_KEY` |
| `newsletter-list-sync` | Copies members of a newsletter campaign to its Resend segment and takes removed ones off. Sends no email | Worker | Cron secret or service key | `RESEND_API_KEY` |
| `newsletter-webhook` | Receives Resend webhooks and marks subscribers unsubscribed, bounced, or complained | Webhook | Svix signature | `RESEND_WEBHOOK_SECRET`, `RESEND_API_KEY` |
| `resend-publisher` | Sends approved, scheduled newsletter issues as Resend broadcasts | Worker | Cron secret or service key | `RESEND_API_KEY` |
| `ops-heartbeat` | Runs scheduled routines that are due and sends wakes that had to wait | Worker | Cron secret or service key. **Run tick now** needs a signed-in admin | platform keys |
| `ops-dispatch` | Wakes an agent: calls its saved address with the work item | Worker | Cron secret or service key | `MCP_RESOURCE_URL`, for Cursor Cloud agents. The agent's token comes from Vault |
| `x-publisher` | Publishes approved X posts that are due | Worker | Cron secret or service key | `X_OAUTH_CLIENT_ID`, `X_OAUTH_CLIENT_SECRET` |
| `mcp-x` | A second MCP server with nine tools that read X. It cannot post | User-facing | PAT or OAuth, with the scope `marketing:x:read` | `X_OAUTH_CLIENT_ID`, `X_OAUTH_CLIENT_SECRET`, `MCP_RESOURCE_URL`, `MCP_PUBLIC_ORIGIN`, `MCP_AUTH_SERVER` |
| `entity-extractor` | Retired. A no-op stub that returns `{"ok":true,"retired":true,"entities_linked":0}` | None | Service key | none |

Platform keys are `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, and `SUPABASE_DB_URL`. Supabase injects them into every function. You do not set them.

Notes on specific functions:

- **`record-update`** reads a wiki entity file from a GitHub repository with the signed-in user's GitHub OAuth token, patches it, commits it, and mirrors the change into Postgres. The repository name is fixed in code and the owner comes from `GITHUB_ORG`. A standalone install has no such repository, so do not deploy this function unless you maintain a repository with that layout. chytr does not need it to load.
- **`cb-activity-classifier` and `cb-activity-process`** fetch their prompt text as markdown from a GitHub repository at run time. A 404 or a network failure falls back to a bundled copy for known prompts. Set `CB_ROUTINES_SKILL_BASE_URL` to host the files yourself. Check this behavior on your project before trusting it.
- **`notion-sync`** defaults to a dry run that writes nothing. Saving a note does not start any agent work by itself; the job `meeting-extract-drain` does that, and it starts off. See Notion below.
- **`newsletter-subscribe`, `newsletter-webhook`, and `resend-publisher`** take the sender name, postal address and site in the email footer from **Settings → Organization**. A send is refused while the legal name or postal address is missing. The welcome email uses the copy stored on the newsletter campaign, or a neutral default.
- **`entity-extractor`** does nothing. Deploying it is harmless and unnecessary.

### What to deploy

A working install with sign-in, the task board, and agents over MCP needs these:

```bash
supabase functions deploy mcp auth-pages auth-token auth-pat cockpit-api --no-verify-jwt
```

Add the group for each feature you turn on:

| Feature | Functions |
|---|---|
| Search embeddings | `rag-worker`, `search` |
| Mail and calendar | `oauth-integrations`, `google-sync`, `ingestion-worker`, `cb-activity-classifier`, `cb-activity-process`, `decision-worker`, `enrichment-worker`, `extraction-route` |
| Provider connect in Settings | `oauth-integrations` |
| GitHub pull request tracking and task close | `github-webhook`, `github-repo-status`, `task-close-gate` |
| Notion meeting notes | `notion-sync` |
| Newsletter through Resend | `newsletter-subscribe`, `newsletter-list-sync`, `newsletter-webhook`, `resend-publisher` |
| Waking agents and running schedules | `ops-dispatch`, `ops-heartbeat` |
| X posts, and reading X from an agent | `oauth-integrations`, `x-publisher`, `mcp-x` |
| Voice | `voice-pages`, `voice-token`, `skill-sync` |
| Workflows | `pgflow-step-worker` |
| ICP scoring | `icp-scoring-worker` |
| Agent message bus | `agent-bus` |
| Operator tools | `backfill-orchestrator`, `search-maintenance` |

Deploy functions by name rather than all at once. A bare `supabase functions deploy` uploads every function under `supabase/functions`. That is the intended end state, but it has not been run against a clean project.

### How workers are scheduled

The setup command creates 31 background jobs (pg_cron). 18 start on, 13 start off. See [Background jobs](#background-jobs) for setup, `--jobs-only`, and the on/off lists.

Two mechanisms drive the workers:

- **Queue drains.** Database functions such as `util.process_rag_jobs`, `util.process_ingestion_jobs`, and `util.process_enrichment_jobs` read a pgmq queue and call the matching Edge Function through `util.invoke_edge_function`. The jobs `process-rag-jobs` and `process-ingestion-jobs` run every minute. An install first set up with v0.1.8 keeps running `process-ingestion-jobs` every 5 minutes. `process-enrichment-jobs` starts off; once on, it runs every 15 minutes.
- **Direct ticks.** pg_cron calls `util.invoke_edge_function('<name>', '<json body>'::jsonb)` on a cadence. For example, the job `google-sync-poll` calls `google-sync` every hour.

`util.invoke_edge_function` posts to `<project url>/functions/v1/<name>` with `net.http_post`. It builds the URL from a Vault secret named `project_url`, and it sends the cron secret in `x-cron-secret`. Both values live in Vault:

| Vault secret name | Purpose |
|---|---|
| `project_url` | Base URL of your project, `https://<your-project-ref>.supabase.co`, no trailing slash. On a local stack it is `http://api.supabase.internal:8000` |
| `edge_cron_secret` | Random value of at least 32 characters. `util.invoke_edge_function` sends it, and `edge_cron_secret_verify` compares it |

The setup command stores both in Vault. It creates `edge_cron_secret` if it is missing or shorter than 32 characters. You do not create either by hand. Check with `select name from vault.secrets`.

You never set the cron secret as an Edge Function secret. It is a database-side value. Each function asks the database whether the header matches, and keeps a positive answer in memory for five minutes. If the database is unreachable or the secret is missing, the function returns 401. A rotated value takes effect after the cache expires.

Jobs for the activity classifier, activity processor, decision worker, ICP scoring worker, enrichment, newsletter sender, newsletter list, X posts, agent wake-ups, escalation wake-ups, and meeting follow-ups ship and start off. The flow worker (pgflow) job starts on. Turning a job on from Queues also sets its `routine_config` row, so you do not add a row by hand.

`skill-sync` and `backfill-orchestrator` have no job in the list. To schedule something not in the list, call `cron.schedule` yourself. Do not reuse the name of a shipped job. For example, a daily skill sync at 06:00 UTC:

```sql
select cron.schedule(
  'my-skill-sync',
  '0 6 * * *',
  $$select util.invoke_edge_function('skill-sync', '{}'::jsonb, 180000);$$
);
```

### Secrets

Set function secrets with `supabase secrets set NAME=<value>`. Never commit a value.

Most provider secrets can also be stored in the app. The LLMs and Integrations screens write them for a user or for the workspace, and Vault holds the stored value. A function resolves a secret in this order: the signed-in user's value, the workspace value, the legacy Vault store, then the environment variable named below. An error in that lookup falls back to the environment. The Supabase platform keys are never resolved this way. They stay in the environment.

**The Anthropic key is the exception.** It has one home: **Organization → Administration → Integrations** (`/settings/integrations`), where it is stored in Vault. Functions do not read `ANTHROPIC_API_KEY` from the environment, so setting it as a function secret has no effect. Without a stored key, the activity pipeline and the decision worker report a missing key.

| Name | Used by | Required |
|---|---|---|
| `ANTHROPIC_MODEL` | `cb-activity-classifier`, `cb-activity-process` | Optional. Overrides the model |
| `XAI_API_KEY` | `voice-token`, `skill-sync`, `icp-scoring-worker` | Optional. Voice, skill sync, ICP scoring |
| `XAI_MANAGEMENT_API_KEY` | `skill-sync` | Optional |
| `XAI_SKILL_COLLECTION_ID` | `voice-token`, `skill-sync` | Optional. Plain env var only |
| `EXA_API_KEY` | `enrichment-worker` | Optional. Web enrichment |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | `oauth-integrations`, `google-sync`, `ingestion-worker` | Required for Google |
| `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET` | `oauth-integrations`, `record-update` | Optional. Per-user GitHub connect |
| `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID`, `GITHUB_APP_PRIVATE_KEY` | `github-repo-status`, `task-close-gate` | Optional. GitHub App |
| `GITHUB_WEBHOOK_SECRET` | `github-webhook` | Required if you deploy the webhook |
| `GITHUB_ORG` | GitHub functions | Optional config. Owner for repository lookups |
| `X_OAUTH_CLIENT_ID`, `X_OAUTH_CLIENT_SECRET` | `oauth-integrations`, `x-publisher`, `mcp-x` | Optional. See the X note below |
| `INTEGRATIONS_OAUTH_STATE_SECRET` | `oauth-integrations` | Required for any provider connect. Signs the OAuth state. **Generate** under OAuth signing on the Integrations screen makes one |
| `NOTION_INTEGRATION_TOKEN` (alias `NOTION_INTERNAL_TOKEN`) | `notion-sync` | Required for Notion |
| `NOTION_MEETING_NOTES_DB_ID` | `notion-sync` | Required for Notion. The id of your meeting-notes database |
| `RESEND_API_KEY` | `newsletter-subscribe`, `newsletter-list-sync`, `newsletter-webhook`, `resend-publisher` | Required for the newsletter |
| `RESEND_WEBHOOK_SECRET` | `newsletter-webhook` | Required if you deploy the webhook |
| `NEWSLETTER_SIGNUP_SECRET` | `newsletter-subscribe` | Required if you deploy the signup endpoint |
| `OAUTH_INTEGRATIONS_REDIRECT_URI` | `oauth-integrations` | Optional. Overrides the callback URL |
| `OAUTH_UI_RETURN_ORIGINS` | `oauth-integrations` | Optional. Extra allowed chytr origins, comma separated |
| `COCKPIT_ORIGIN` | `oauth-integrations` | Set this to your chytr origin. The default points at the original deployment |
| `COCKPIT_APP_URL` | `mcp` and shared links | Optional. Origin for chytr deep links. Falls back to `MCP_PUBLIC_ORIGIN` |
| `MCP_RESOURCE_URL`, `MCP_PUBLIC_ORIGIN`, `MCP_AUTH_SERVER` | `mcp` | Optional. Public URLs advertised to MCP clients |
| `MCP_AUTO_ACTOR` | `mcp` | Optional. `off` stops the server from inferring which agent runtime made a call |
| `AUTH_ALLOWED_ORIGINS` | `auth-pat`, `auth-token`, `voice-token` | Optional. CORS origins, comma separated |
| `AUTH_PAGES_HTML` | `auth-pages`, `voice-pages` | Optional. Set `true` with a custom domain to serve `text/html` |
| `PUBLIC_BASE_URL`, `SUPPORT_EMAIL` | `auth-pages` | Optional. Shown on the pages |
| `CB_ROUTINES_REPO`, `CB_ROUTINES_REF`, `CB_ROUTINES_SKILL_BASE_URL` | `cb-activity-classifier`, `cb-activity-process` | Optional. Where prompt markdown is fetched from |
| `CB_SCORECARD_ENABLED` | `enrichment-worker` | Optional. `true` turns on scorecard jobs |
| `RAG_WORKER_BATCH`, `INGESTION_WORKER_BATCH`, `ENRICHMENT_WORKER_BATCH`, `SKILL_SYNC_BATCH` | the matching worker | Optional. Batch sizes, capped at 50 |
| `MEETING_POLL_MODE`, `MEETING_POLL_DRY_RUN`, `MEETING_POLL_SETTLE_MINUTES`, `MEETING_POLL_MAX_SAVE_PER_TICK`, `MEETING_POLL_TIME_BUDGET_MS`, `MEETING_POLL_FETCH_BODY`, `NOTION_MEETING_BLOCK_VERSION` | `notion-sync` | Optional. Sync behavior |
| `GOOGLE_OAUTH_SCOPES`, `X_OAUTH_SCOPES`, `GITHUB_OAUTH_SCOPES` | `oauth-integrations` | Optional. Override the default scopes |

chytr loads without any of the optional ones. The related screens stay idle.

To list most of the names the functions read from the environment, search the tree:

```bash
grep -rhoE "Deno\.env\.get\(['\"][A-Z0-9_]+" supabase/functions | sort -u
```

## Integrations (optional)

Each integration is off until you configure it. Set a value either as a function secret or on the Integrations screen.

### Google (Gmail and Calendar)

The full steps, including which type of Google app to create, are in [Google setup](/docs/self-host/google). Sync was tested against a stand-in for Google, not a real Gmail account.

1. In Google Cloud, create an OAuth client of type Web application. Enable the Gmail API and the Google Calendar API.
2. Add the redirect URI. It is the `oauth-integrations` function URL, `https://<your-project-ref>.supabase.co/functions/v1/oauth-integrations`, unless you set `OAUTH_INTEGRATIONS_REDIRECT_URI`, in which case use that value exactly.
3. Set `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET`, plus `INTEGRATIONS_OAUTH_STATE_SECRET` (any long random string).
4. Set `COCKPIT_ORIGIN` to your chytr origin, or add it to `OAUTH_UI_RETURN_ORIGINS`. The connect flow only returns to an allowed origin.
5. Deploy `oauth-integrations`, then `google-sync`, `ingestion-worker`, and the processing workers. The jobs for `google-sync` and `ingestion-worker` start on. The jobs for the processing workers start off, because they call paid models; turn them on from Queues. See [Background jobs](#background-jobs).
6. Connect from Settings. The default scopes are `openid`, `email`, `profile`, and read-only access to Gmail and Calendar. Set `GOOGLE_OAUTH_SCOPES` to change them.

### GitHub App and webhook

The GitHub App keeps the pull request cache current and powers task close.

1. Create a GitHub App and install it on the organization or account that owns your repositories.
2. Set `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID`, and `GITHUB_APP_PRIVATE_KEY`. Set `GITHUB_ORG` to the owner name.
3. Set the app's webhook URL to `https://<your-project-ref>.supabase.co/functions/v1/github-webhook` and choose a webhook secret. Set the same value as `GITHUB_WEBHOOK_SECRET`. The function verifies the `X-Hub-Signature-256` HMAC and rejects a call without it.
4. Deploy `github-webhook`, `github-repo-status`, and `task-close-gate`.

### GitHub OAuth (per-user connect)

Create a GitHub OAuth App. Set its callback URL to the same `oauth-integrations` URL as for Google. Set `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET`. The default scopes are `repo` and `read:user`. Set `GITHUB_OAUTH_SCOPES` to change them.

### Notion

Setup steps are on this page under [Turn on meeting sync](#turn-on-meeting-sync). Columns and error messages are at [Notion meeting sync](/docs/features/meeting-pipeline#notion-meeting-sync).

Save the token and the database link on the Integrations screen under Notion. `NOTION_INTEGRATION_TOKEN` and `NOTION_MEETING_NOTES_DB_ID` as function secrets still work. A value saved on Integrations is used first. A local stack already serves `notion-sync`. On a hosted project, deploy it.

Turning on the `notion-sync-poll` job switches the sync on and schedules it hourly. It needs a passed check first. You do not add a `routine_config` row by hand.

A direct call is a dry run unless the body has `{"dry_run": false}`. A dry run works while the sync is off. A live call while it is off answers `{"skipped":true,"reason":"disabled"}` plus a message naming the job to turn on. For the other answers, see [Meeting sync answers](#meeting-sync-answers).

Each run compares every note that has a summary against the notes already stored and saves the missing ones. Saving a note does not create tasks. An older time-window mode is still reachable with `{"mode": "window"}`. Leave its `dispatch` switch off. To have an agent propose follow-up tasks from new notes, choose one under **Agent for meeting notes** on the Agents screen and turn on the job `meeting-extract-drain`; see [Meeting pipeline](/docs/features/meeting-pipeline).

### xAI voice

Deploy `voice-pages` and `voice-token`. Set `XAI_API_KEY`. Set `XAI_SKILL_COLLECTION_ID` if you use an xAI skill collection. `skill-sync` also needs `XAI_MANAGEMENT_API_KEY`. `voice-token` mints a short-lived token with read-mostly scopes for the voice page.

### LLM providers

Store the Anthropic key on the Integrations screen for the activity pipeline. It is not read from the environment. Set `XAI_API_KEY` if you use xAI routes. `EXA_API_KEY` enables web enrichment.

### X

`oauth-integrations` connects an account and needs `X_OAUTH_CLIENT_ID` and `X_OAUTH_CLIENT_SECRET`. From v0.1.9 the release has a publisher, `x-publisher`, but its job starts off, so connecting an account does not post anything. Once the job is on, it posts only what a signed-in admin approved. See [X setup](/docs/self-host/x).

### chytr log drain

The chytr log drain is not included. Its ingest function does not ship.

## Meeting sync answers

Create the first admin before you turn meeting sync on. Run `node scripts/setup.mjs` first (see [First user](/docs/self-host/first-user)).

When you call `notion-sync` yourself, it answers one of these:

| Answer | Meaning |
|---|---|
| HTTP 200, `"ok":true` | The run finished. Read `saved` and `errors` inside `report` |
| HTTP 200, `"skipped":true,"reason":"disabled"` | You asked for a live run while the sync is off. Turn on `notion-sync-poll` under Queues |
| HTTP 409, `"ok":false` | Something is missing: the first admin, the key, the database or a column. `message` says which |
| HTTP 500, `"ok":false` | The run did not finish, or at least one note was not saved. `message` holds the first error |

The 409 and 500 answers are recorded as failed runs. In v0.1.7 and earlier, a sync with no first admin saved nothing and still reported success.

## Integration pages

- [Supabase](/integrations/supabase)
- [Vercel](/integrations/vercel)
