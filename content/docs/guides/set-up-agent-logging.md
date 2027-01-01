---
title: Set up agent logging
description: Send every Claude Code session to your Logs page, linked to the task it worked on. What gets recorded, the key, the hooks, and what to check when nothing shows up.
keywords: agent logs, logging, claude code hooks, session log, agent_logs write, COCKPIT_URL, COCKPIT_INGEST_PAT, hook tools
section: guides
group: Start here
order: 2
status: published
unlisted: false
features:
  - features/logs
  - features/api-keys
  - features/work-items
  - features/tasks
---

# Set up agent logging

This guide makes your Claude Code sessions show up in chytr. You create a key that can only write logs, add two files to a repository, and run one session on a task. Then you open **Logs** and find the session, every tool it used, and the task it worked on.

It uses the same made-up company as the other guides, **Larkfield Studio**. Its names are in [larkfield.json](/docs/guides/larkfield.json). If you have not connected an agent yet, do [Connect your first agent](/docs/guides/connect-your-first-agent) first.

Checked on a new install of chytr v0.1.10 with Claude Code 2.1.358. The screenshots are from that install.

**Cursor: coming soon.** This guide covers Claude Code only.

## What you end up with

- A key called `logs-claude-code` that can write logs and do nothing else.
- Two repositories, `larkfield-site` and `brambleby-site`, that report every Claude Code session.
- One session in **Logs**, linked to the task "Add opening hours to the Larkfield site".

## What you need

- chytr v0.1.10 or newer, running, and a user who can sign in. See [Requirements](/docs/self-host/requirements). Earlier releases do not include the hook files.
- A copy of the chytr release on your computer. You copy two files from it. The steps assume it sits next to your repository, in `../chytr`.
- Claude Code, signed in, and connected to chytr as on the [Claude page](/integrations/claude).
- `jq` and `curl` on the computer where Claude Code runs. Without them the hook does nothing and does not tell you.

## Steps

### 1. Know what gets recorded

Read this before you turn it on. Claude Code runs a small script, called a hook, when a session starts, after each tool it uses, and when the session stops. The script sends that event to your own chytr install, at the address you set in step 3, and nowhere else.

| Recorded | Not recorded |
|---|---|
| Commands Claude runs, and their output | The prompts you type |
| Files it reads and edits, **with their contents** | Claude's messages along the way. Only the last reply of each turn is kept |
| Calls to chytr and other MCP tools, with the answers | The content of an event over 64 KB. chytr keeps its name and size only |
| The last reply of each turn, and the prompts Claude writes for its subagents | |
| The repository name, the folder path on your computer, the model and the times | |

**A secret that Claude reads can end up in the log.** chytr blanks out keys whose format it knows, such as its own `cbpat_` keys and those from GitHub, AWS, Slack and Anthropic. It cannot recognize the rest. In our test Claude read a file with two made-up secrets. The `cbpat_` one was blanked out. The other, `DEMO_KEY=…`, was stored as it was.

The **Logs** page shows event names, tools and times. The contents are in your chytr database, where the install's owner and admins can read them. We found no job in this release that deletes old events.

### 2. Make a key that can only write logs

Open **Organization → Administration → API Keys** (`/settings/keys`). Under **Issue new token**:

1. Name it `logs-claude-code`. The name shows next to every event, so make one key per agent.
2. Pick how long it lasts. We chose 30 days. When it runs out, logging stops without a warning.
3. Leave every permission set unticked.
4. Under **Extra freeform scopes**, untick the five that start ticked (`accounts:read`, `activities:read`, `contacts:read`, `mentions:read` and `rag:read`) and tick only `agent_logs:write`. It is near the bottom, under **Other**.
5. Choose **Create token** and copy the `cbpat_…` value. It is shown once.

![The scope list on the API Keys form with only agent_logs:write ticked](/docs/guides/set-up-agent-logging/key-scope.png)

Do not reuse the key your agent works with. This one sits in a settings file, and if it leaks, all anyone can do with it is add log lines.

### 3. Turn on the hooks

Go to your repository and copy the two files from the chytr release:

```bash
cd larkfield-site
mkdir -p scripts/agent-hooks .claude
cp ../chytr/scripts/agent-hooks/agent-log.sh scripts/agent-hooks/
cp ../chytr/.claude/settings.json .claude/
```

If the repository already has a `.claude/settings.json`, do not overwrite it. Skip the last command and copy the `"hooks": { … }` block from the release's file into yours, next to the settings you already have.

Keep the key out of git:

```bash
echo ".claude/settings.local.json" >> .gitignore
```

Now create `.claude/settings.local.json` with the two settings:

```json
{
  "env": {
    "COCKPIT_URL": "https://chytr.example.com",
    "COCKPIT_INGEST_PAT": "cbpat_paste_your_key_here"
  }
}
```

`COCKPIT_URL` is the address you open chytr at, with nothing after the host. For an install on your own computer that is `http://127.0.0.1:3000`, or the port you chose. If the file already exists, add the `env` part to it.

Commit `.claude/settings.json`, `.gitignore` and `scripts/agent-hooks/agent-log.sh`. Anyone who clones the repository then has the hooks. They stay silent until that person adds their own two settings.

**For a Claude Code cloud session**, the script and `settings.json` come with the repository, but `settings.local.json` does not. Put `COCKPIT_URL` and `COCKPIT_INGEST_PAT` in the cloud environment's **Environment variables**, one `NAME=value` per line, and add your chytr host to its **Allowed domains**. chytr needs a public `https://` address for this. We did not test a cloud session; these settings come from Anthropic's [cloud environments](https://code.claude.com/docs/en/cloud-environments) page. On our own computer, the hooks did work with the two settings as plain environment variables and no `settings.local.json`.

### 4. Send a test event

Still in the repository folder:

```bash
curl -s -w ' %{http_code}\n' -X POST "$(jq -r .env.COCKPIT_URL .claude/settings.local.json)/api/v1/ingest" \
  -H "Authorization: Bearer $(jq -r .env.COCKPIT_INGEST_PAT .claude/settings.local.json)" \
  -H 'Content-Type: application/json' -d '{"event_type":"setup_check"}'
```

```text
{"ok":true,"followup_message":null,"conversation_id":null,"cbmain_stamped":true} 200
```

`200` means the address and the key are right. For any other answer, see "When a step is rejected or stuck" below.

### 5. Run a session on a task

In **Work** (`/tasks`), create a task for your agent and move it to **Todo**, as in step 3 of [Connect your first agent](/docs/guides/connect-your-first-agent). Ours:

| Field | Value |
|---|---|
| Title | `Add opening hours to the Larkfield site` |
| Description | `Add one line at the bottom of index.html: We are open Monday to Friday, 9 to 5. Change nothing else.` |
| Assignee | `larkfield-helper (claude_ccr)` |

Start a **new** Claude Code session in the repository folder, so that it loads the hooks. Claude Code may ask whether you trust the folder. Give it the prompt from step 5, "Start Claude", on the [Claude page](/integrations/claude). Ours claimed the task, edited the file and checked in after about 16 seconds.

You do not tell chytr which task the session belongs to. When the agent claims the task with `work_clock_in` or `task_pickup`, chytr sees that call in the log and links the whole session to it, including the events before the claim.

### 6. Find the session in Logs

Open **Logs** (`/logs`) and choose the **Hook tools** tab. **Recent events** lists what just happened, newest first:

![Recent events: the task session, a session in a second repository, and the test event](/docs/guides/set-up-agent-logging/recent-events.png)

Scroll down to **Sessions**. Each row is one Claude Code session. The **Work item** column is the link to the task:

![Two sessions in the list. The first has a work item, the second has a dash](/docs/guides/set-up-agent-logging/sessions.png)

Choose **Open** to see the session's events. Choose the link under **Linked work item**, and then the task under **Belongs to**.

### 7. Add a second repository

Repeat step 3 in the other repository. You can use the same key, because the repository name is recorded with every event. The name comes from the repository's `origin` remote.

We did this in `brambleby-site` and asked Claude Code one question, with no task. It is the second row in the picture above: logged, with a dash under **Work item**.

## When a step is rejected or stuck

The hook never stops a Claude Code session and never prints an error. That is on purpose, but it means a broken setup looks like nothing at all. We caused each problem below on our install. Every time, Claude Code finished its work as normal.

### Nothing shows up

Run the test event from step 4. The answer tells you where to look:

| Answer | What it means |
|---|---|
| `"ok":true` and `200` | The address and the key are right. The hooks are not loaded; see below. |
| `"error":"unauthorized"` and `401` | The key does not have `agent_logs:write`, or it is mistyped, expired or revoked. Make a new one as in step 2. |
| `000` | Nothing answers at that address. Check `COCKPIT_URL`, and that chytr is running. |
| `"error":"rate_limited"` and `429` | Too many refused tries from your computer. Wait five minutes, then use the right key. |

### The test event works but sessions do not show up

Claude Code did not load the hooks. We found two ways to get there:

- `.claude/settings.json` is missing from the repository. `settings.local.json` holds the key, but the hooks are in `settings.json`.
- Claude Code was started in a subfolder. Start it in the folder that holds `.claude`.

Type `/hooks` in Claude Code to see which hooks are loaded. After a change, start a new session.

### One of the two settings is missing or wrong

- With only `COCKPIT_URL` set and no key, the script sends nothing.
- With a path in `COCKPIT_URL`, such as `https://chytr.example.com/api/v1/ingest`, nothing arrives. Use the host only. A slash at the end does no harm.

### The session is there, but Work item shows a dash

The session did not claim a task. This happened to us when we started Claude Code before the task was in **Todo**: it found nothing to do and stopped. Check that the task is in **Todo** and assigned to your agent, then start a new session.

## Finished result

One session, from start to finish, with its task:

![The session's events, from session_start to session_end, with the linked work item above them](/docs/guides/set-up-agent-logging/session-drawer.png)

Read it from the bottom up: the session starts, finds the task, claims it, reads and edits the file, checks in and ends. When a task comes back wrong, this is where you see what the agent did.

To stop logging, delete the two settings. To stop it everywhere at once, revoke the key on the **API Keys** page.

## Features used

- [Logs](/docs/features/logs): the Hook tools tab, with events, tools and sessions.
- [API keys](/docs/features/api-keys): the write-only key and how to revoke it.
- [Work items](/docs/features/work-items): the claim that links a session to its task.
- [Tasks](/docs/features/tasks): the board where you hand out the work.
