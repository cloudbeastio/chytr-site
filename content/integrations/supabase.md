---
name: Supabase
title: "Supabase for AI agents: run chytr, a self-hosted business OS, on your own Postgres"
description: How chytr uses Supabase (Postgres, Auth, row level security, Edge Functions, Vault and pgvector) to run AI agents with human approval, with setup steps run on a clean local install.
summary: The database, sign-in, row access rules, Edge Functions, Vault and search embeddings that chytr runs on. Local stack, steps run on a clean install.
order: 1
status: published
checked_on: v0.1.7
docs:
  - self-host/requirements
  - self-host/database
  - self-host/app
  - self-host/first-user
  - features/search
  - features/api-keys
  - guides/connect-your-first-agent
---

# Supabase and chytr

chytr is a source-available business OS for AI agents. People hand out tasks and approve results, agents do the work over MCP, and every decision is kept. chytr has no database or sign-in system of its own. It runs on one Supabase project that you own.

This page covers the local stack only: the Supabase CLI on your machine. The hosted setup has not been run end to end for this release, so it is not described here.

Checked on a new install of chytr v0.1.7 with Supabase CLI 2.75.0. The screenshots are from that install, which uses the made-up company from the guides, Larkfield Studio.

## What it does in chytr

| Supabase part | What chytr uses it for | What we saw on the new install |
|---|---|---|
| Postgres database | Every record: tasks, approvals, accounts, contacts, the audit trail | Postgres 17.6, 3 migrations applied, 202 tables in the `public` schema |
| Auth | Sign-in by a 6-digit code sent by email. No passwords. Sign-up is off; people are invited | The code arrived in the local mail catcher and signed the first admin in |
| Row access rules (row level security) | Each person and each API token sees only the rows it is allowed to | Row level security is on for all 202 tables, with 394 policies. A request with only the publishable key got an empty list of tasks |
| Edge Functions | The MCP server agents call, and the background workers | 32 functions served by the local stack. The `mcp` function answered with 206 tools |
| Vault | Keeps secrets inside the database: the two values workers need, and keys saved in the app | Empty on a new v0.1.7 install. We added the two worker values by hand (step 7). On v0.1.9 the setup command adds them |
| pgvector | Search embeddings, 384 numbers per chunk, made inside the `rag-worker` function. No outside embedding service | One note was indexed and found again by meaning (step 7) |
| Queues and cron (pgmq, pg_cron) | Background jobs wait in queues; cron starts the jobs on a schedule | 15 queues created. On v0.1.9 the setup command also created 31 cron jobs, 18 on and 13 off. v0.1.7 had none |

chytr is single tenant: one install serves one organization.

## What you need

- Docker or another Docker-compatible runtime, running. The first start downloads several GB of images.
- The Supabase CLI. This page used 2.75.0. Install steps are in the Supabase CLI docs: https://supabase.com/docs/guides/local-development/cli/getting-started
- Node.js 22 or newer, npm, git, and `psql`.
- The chytr repository at tag `v0.1.7`. See step 1 and [Requirements](/docs/self-host/requirements).
- No Supabase account and no cost for the local stack.

## Set it up

### 1. Get the code

The chytr repository is not open to everyone yet. [Ask for early access](/#early-access) to get it, then clone the repository. [Requirements](/docs/self-host/requirements) lists the versions you need.

```bash
cd chytr
git checkout v0.1.7
```

### 2. Add the sign-in code to the email

Supabase's default sign-in email has only a link, and chytr signs in with a code. Create `supabase/templates/magic_link.html` containing `<p>Your chytr sign-in code: {{ .Token }}</p>` and add to the end of `supabase/config.toml`:

```toml
[auth.email.template.magic_link]
subject = "Your chytr sign-in code"
content_path = "./supabase/templates/magic_link.html"
```

If another local Supabase project is already running on the machine, give this one its own ports in `supabase/config.toml` first; [Database and Edge Functions](/docs/self-host/database) lists the ports. We did that on our machine; the commands below use the defaults.

### 3. Start the stack

Run `supabase start` from the repository root. It applies the three migration files, runs the seed and serves Auth, the REST API and the Edge Functions. On our machine, with the images already downloaded, it took about 30 seconds. It ends by printing the Project URL (`http://127.0.0.1:54321`), the database URL, the mail catcher (Mailpit) URL (`http://127.0.0.1:54324`), and two keys named Publishable and Secret. Keep that output.

### 4. Create the first admin

```bash
node scripts/setup.mjs --email owner@larkfield.example
```

Use your own address. The command creates the user, makes them the owner and creates the `Default` project. Its output ends with:

```text
setup: done. First admin and owner: owner@larkfield.example
setup: sign in at /login with that address and the one-time code from the email.
```

Do not add the first user by hand in Supabase Studio. The first admin needs a fixed id that only the setup command sets. [First user](/docs/self-host/first-user) covers the owner in more detail.

### 5. Build and start the app

Create `apps/cockpit/.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<the Publishable key>
SUPABASE_SERVICE_ROLE_KEY=<the Secret key>
COCKPIT_APP_URL=http://127.0.0.1:3000
```

Then:

```bash
cd apps/cockpit
npm install
npm run build
npm run start
```

Open `http://127.0.0.1:3000/login`, enter the email, choose **Send code**, read the code in Mailpit at `http://127.0.0.1:54324`, enter it, choose **Verify**. You land on Home. In this release some of the app's own screens still show an older name.

![The chytr sign-in page asking for an email](/integrations/supabase/sign-in.png)

![Home on a new install, signed in as the first admin](/integrations/supabase/home.png)

### 6. Check that an agent can reach it

In the app open **Organization → Administration → API Keys** (`/settings/keys`), name a token, make sure `tasks:read` and `tasks:write` are ticked, choose **Create token** and copy the `cbpat_…` value. It is shown once. Keep it in your shell as `CHYTR_KEY`, then:

```bash
curl -s -X POST http://127.0.0.1:3000/api/mcp \
  -H "Authorization: Bearer $CHYTR_KEY" \
  -H "content-type: application/json" \
  -H "accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"task_create","arguments":{"title":"Write a welcome note for new clients","assignee_type":"user","assignee_id":"<your user id>"}}}'
```

`<your user id>` is the first admin's user id. The setup command printed it on the line `setup: user id: ...`. The reply starts `{"jsonrpc":"2.0","id":1,"result":` and holds the new task with `"status":"backlog"`. The task shows on **Work** (`/tasks`) in Backlog.

![The Work board with the task an agent created over MCP](/integrations/supabase/first-task.png)

### 7. Optional: turn on search by meaning

**On v0.1.9, skip this step.** The setup command stores both values and creates a job that indexes every minute.

Workers are called from the database, which reads two values from Vault. A new v0.1.7 install has neither. In `psql` (database URL from step 3):

```sql
select vault.create_secret(encode(gen_random_bytes(24), 'hex'), 'edge_cron_secret', 'x-cron-secret for Edge Functions');
select vault.create_secret('http://kong:8000', 'project_url');
```

On the local stack `project_url` is `http://kong:8000`, the address of the API gateway as the database container sees it, not `127.0.0.1`. Then, after a record has been queued for indexing, drain the queue once by hand:

```sql
select util.process_rag_jobs();
```

In our run one note went from the `rag_jobs` queue to one row in `rag_chunks` with a 384-number embedding within a few seconds, and the MCP tool `rag_search` (the token needs the `rag:read` scope) found it from the question "who wants online appointment requests". On v0.1.7 nothing drains the queue on a clock; see Limits.

## What it can access

- chytr uses the whole project. Every record it keeps is in your Postgres.
- The app in the browser uses the Publishable key plus the signed-in person's session, so row access rules apply.
- The app server and the workers use the Secret key, which bypasses row access rules. Keep it on the server; never put it in a `NEXT_PUBLIC_` variable.
- Agents never get a Supabase key. They get a chytr token (`cbpat_…`) limited to the scopes you tick. See [API keys](/docs/features/api-keys).
- Keys for other services, saved on the Integrations screen, are stored in Vault and are write-only from the app. This needs chytr v0.1.8 or newer. The rest of this page was run on v0.1.7.

![The Integrations screen on a new install, with nothing configured](/integrations/supabase/integrations-screen.png)

## Limits

- Local stack only. The hosted path (`supabase link`, `supabase db push`, `supabase functions deploy`) was not run for this page, and the self-host docs say it has not been rehearsed.
- Some background jobs start off. On v0.1.9, 18 of the 31 jobs run from the start, search indexing among them. The other 13 are off until you turn them on, such as waking agents, posting to X and sending newsletters; [Background jobs](/docs/self-host/database#background-jobs) has the details. Until you [turn on agent wake-ups](/docs/features/agents#let-chytr-wake-your-agent), agents get work by asking for it over MCP. v0.1.7 has no scheduled jobs at all.
- A new note is not indexed for search until it has been given a quality label, which is the job of a worker that needs an Anthropic key. In our run we set the label by hand to test indexing.
- The search box at the top of the app looks up names and short ids. It did not find the note by meaning; `rag_search` over MCP did.
- Local keys and the local database are for testing. `supabase stop` keeps your data; `supabase stop --no-backup` deletes it.

## Related docs and guides

- [Requirements](/docs/self-host/requirements): versions, extensions and what a new install does not include.
- [Database and Edge Functions](/docs/self-host/database): migrations, ports, every function and how workers are scheduled.
- [App and environment](/docs/self-host/app): the app's variables and the sign-in email.
- [First user](/docs/self-host/first-user): the owner, tokens and the first MCP call.
- [Search](/docs/features/search): what is indexed and the search tools.
- [API keys](/docs/features/api-keys): tokens and scopes for agents.
- [Connect your first agent](/docs/guides/connect-your-first-agent): the next thing to do.
- [Vercel](/integrations/vercel): host the app on Vercel, with a hosted Supabase project.
- [All integrations](/integrations)

*Supabase is a trademark of Supabase Inc. chytr is an independent project and is not affiliated with or endorsed by Supabase.*
