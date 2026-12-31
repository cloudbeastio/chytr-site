---
name: Cursor (Grok Build)
title: "Cursor AI agents in chytr: connect Cursor (now Grok Build) to a self-hosted business OS over MCP"
description: Connect Cursor, now called Grok Build, to chytr with .cursor/mcp.json and its own key, and see what the Cursor Cloud settings do. The connection was tested on a clean install; a full task and Cursor Cloud are not tested yet.
summary: Cursor, now called Grok Build, connects to chytr over MCP with its own key, so you can hand it coding tasks. The connection is tested; a full task and Cursor Cloud are not tested yet.
order: 3
status: published
checked_on: v0.1.9
docs:
  - features/agents
  - features/integrations
  - features/api-keys
  - guides/connect-your-first-agent
---

# Cursor and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

Cursor was renamed Grok Build on 30 November 2026. chytr v0.1.9 still says Cursor on its screens, and the settings file is still `.cursor/mcp.json`, so this page uses both names.

There are two ways to use it with chytr. They use different keys, and you can use one without the other.

| | Part 1: Cursor on your computer | Part 2: Cursor Cloud |
|---|---|---|
| What it is | Cursor works on a task in the folder that holds your code | chytr starts an agent on Cursor's own computers when a task is ready |
| Credential | A chytr key (`cbpat_…`) that you give to Cursor | A Cursor API key that you save in chytr, plus a chytr key for the agent |
| Who starts it | You | chytr, once you turn on agent wake-ups |
| Tested for this page | The connection: yes. Doing a task: **not tested yet** | **Not tested yet** |

Checked on a new install of chytr v0.1.9 with the Cursor command line, build 2026.12.29. The screenshots are from that install, which uses the made-up company from the guides, Larkfield Studio.

## What it does in chytr

### Part 1: Cursor on your computer

Cursor connects to chytr's MCP server. It is meant to find the task assigned to it, claim it, change the code, post the result as a comment and check the task in. You read the result and close the task or send it back.

In our test Cursor's command line connected and listed 219 chytr tools. **A full task is not tested yet:** Cursor has not finished a task for this page, and we did not try the connection in the desktop app.

### Part 2: Cursor Cloud

**Not tested yet.** No cloud agent has run for this page. What follows comes from the release's code and docs, and from one check on our install.

When agent wake-ups are on and a task for a Cursor Cloud agent moves to Todo, chytr asks Cursor to start a cloud agent. It uses the key, repository and model you save on the Integrations screen. In our check no key was saved, and chytr refused the wake with "No Cursor key is saved. Add it under Integrations."

## What you need

For part 1:

- chytr running on the same computer as Cursor, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- Cursor or Grok Build, signed in with your own account. See the [Grok Build docs](https://docs.grok.com/build/agents-window/mcp).

For part 2, as well:

- chytr on a public `https://` address. A cloud agent cannot reach an install on `127.0.0.1`.
- A plan that includes cloud agents. Cursor's docs name Premium and higher, Teams, Enterprise and older paid plans, and say that Free and Plus do not include them.
- Your repository host, such as GitHub, connected to your Cursor account. See [Cloud Agents](https://docs.grok.com/build/agents-window/cloud-agent).

## Set it up

Steps 1 to 5 are part 1. Step 6 is part 2.

### 1. Register Cursor

Open **Organization → Workforce → Agents** (`/settings/agents`). Under **Create runtime**, enter the name `larkfield-cursor`, choose **Cursor Cloud (in-app)** and choose **Save runtime**. v0.1.9 has no kind for Cursor on your own computer. This one fits because it asks for no address and no token, and nothing starts in the cloud while wake-ups are off.

![The Agents page with larkfield-cursor saved](/integrations/cursor/agent-saved.png)

### 2. Give it a key

Open **Organization → Administration → API Keys** (`/settings/keys`). Name the token `larkfield-cursor` and pick how long it lasts; the form starts at 7 days. Untick the scopes that are already ticked, then tick only `tasks:read`, `tasks:write`, `work:read`, `work:write`, `comments:read` and `comments:write`. Choose **Create token** and copy the `cbpat_…` value. You see it once.

In your terminal:

```bash
export CHYTR_KEY=cbpat_paste_the_key_here
```

### 3. Connect Cursor

In the folder that holds your code, create the file `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "chytr": {
      "url": "http://127.0.0.1:3000/api/mcp",
      "headers": {
        "Authorization": "Bearer ${env:CHYTR_KEY}"
      }
    }
  }
}
```

Port 3000 is the default. If your install runs on another port, as ours did, use that one. `${env:CHYTR_KEY}` keeps the key itself out of the file, so the file is safe to commit.

If you have Cursor's older command line, `cursor-agent`, you can check the connection from the same terminal:

```bash
cursor-agent mcp enable chytr
cursor-agent mcp list-tools chytr
```

The second command prints `Tools for chytr (219)` and the list. This check worked without signing in to Cursor. If you use the newer `grok` command, it reads the same file; [AI agents](/integrations/ai-agents) shows its own check.

Cursor reads the key from the environment it was started in. If you use the desktop app, start it from a terminal where `CHYTR_KEY` is set. We have not tested that part.

**If it does not connect:**

| What you see | What it meant in our test |
|---|---|
| `Protected resource … does not match expected …` | `CHYTR_KEY` was not set in that terminal |
| The same message, or `requires authentication`, with the key set | An old command line. Build 2026.03.30 sent the text `${env:CHYTR_KEY}` instead of the key. Run `cursor-agent update` |

### 4. Assign a task

Open **Work** (`/tasks`) and choose **New**. Write a title and a description that says what to change and where the result goes. Tick **Human approval to close**, pick the project `Default` (a new install has this one), and choose `larkfield-cursor (cursor_cloud)` under **Assignee**. Choose **Create in backlog**.

Then open the task and choose **Actions → Override move → Todo → Confirm move**.

![The task in Todo, waiting for Cursor](/integrations/cursor/task-in-todo.png)

### 5. Start Cursor

**Not tested yet.** Claude Code finished a task with a prompt like this one on [the Claude page](/integrations/claude). We have not run it in Cursor.

Open the folder in Cursor and give the agent this prompt. If you chose another name in step 1, use that name in the first line:

```text
You are larkfield-cursor. Use the chytr MCP tools for everything about the task:
1. Call task_list with status "todo". Take the task assigned to you. Note its id,
   its assignee_id (that is your runtime id) and its work_item_id.
2. Call work_clock_in with that work_item_id and actor_runtime_id = your runtime id.
3. Call task_pickup with the same two values. Read the task and every comment on it.
4. If you will not open a pull request, call task_update with the task id and
   metadata {"work_kind": "non_code"}.
5. Do what the description asks. Post the result with comment_create
   (domain "shared", related to the task).
6. Call work_item_checkin with outcome "submitted", a one-line note, and evidence:
   {"pr_url": "<link>", "head_sha": "<commit>"} if you opened a pull request,
   otherwise {"no_pr": true, "summary": "<what you did>"}.
Pass actor_runtime_id on every call that writes. Do not set the task's status yourself.
```

Cursor's docs say that it asks before it uses an MCP tool, unless you changed that in its settings.

When an agent checks in, a card appears in **Inbox** (`/approvals`). Open the task, read the comment, then choose **Close task**, or **Send back** if it is not right.

### 6. Optional: Cursor Cloud

**Not tested yet.** We opened this form and turned wake-ups on, but no cloud agent has run.

Open **Organization → Administration → Integrations** (`/settings/integrations`). Under **Development**, find **Cursor Cloud** and choose **Manage**.

![The empty Cursor Cloud form on the Integrations screen](/integrations/cursor/cursor-cloud-form.png)

| Field | What goes in it |
|---|---|
| **User API key** | A key from [API Keys](https://grok.com/dashboard/api-keys) in your Cursor account. Agents run as you, on your plan |
| **Default repository** | The full address of the repository the agent starts in. **Always fill this in.** Left blank, v0.1.9 saves the sample address shown on the form |
| **Default model** | Optional. Blank uses your Cursor default |
| **Cloud MCP PAT** | A chytr key for the cloud agent, made as in step 2. Without it the agent starts with no key for chytr |

Then add a pickup routine for the agent and turn on **Agent wake-ups**. [Let chytr wake your agent](/docs/features/agents#let-chytr-wake-your-agent) has those steps. On the Agents page you can also set a repository for one agent, which is used instead of the default.

The **Last wake** column shows what happened. This is our check with no Cursor key saved:

![The Agents page: the last wake was refused because no Cursor key is saved](/integrations/cursor/wake-refused.png)

## What it can access

- **The chytr key does only what its scopes allow.** Cursor lists all 219 tools, but chytr refuses a call that the key has no scope for. With the six scopes above it can read and work tasks and comments.
- The key covers tasks in general, not only the ones assigned to Cursor. The prompt tells the agent which one to take.
- Cursor on your computer can also reach the files and commands you allow there. That is set in Cursor, not in chytr.
- **A cloud agent gets** the message about the task, the repository address, the model name, the address of your chytr MCP server and the Cloud MCP PAT. All of these are sent to Cursor. We read this in the release's code; no cloud agent has run.
- The Cursor API key and the Cloud MCP PAT are stored on the server in Supabase Vault and are not shown again.
- What the agent reads from a task goes to the company that runs its model.

## Limits

- **Cursor finishing a task is not tested yet**, on your computer or in the cloud. We tested the connection, the forms and one refused wake.
- **A new install does not start Cursor.** Agent wake-ups are off. Until you turn them on, you start Cursor yourself.
- **Wake-ups start a cloud agent, not the Cursor on your computer.** If you only use part 1, leave them off.
- **A cloud agent needs a public address.** It cannot call back to an install on `127.0.0.1`.
- From the release's code: a cloud agent starts from the branch `main`, and v0.1.9 has no setting for another branch. chytr does not tell Cursor to open a pull request by itself. Ask for one in the task.
- Cloud agents use your Cursor plan. chytr stops at 20 wakes a day for each agent unless you change the limit, and that limit does not cap what one run costs.
- We tested a local install only, not a hosted one.
- The chytr key stops working when its time is up. Create a new one and set `CHYTR_KEY` again.

## Related docs and guides

- [Connect your first agent](/docs/guides/connect-your-first-agent): the same loop with every call shown, and what to do when a step is refused.
- [Connecting agents](/docs/features/agents): agent kinds, wake-ups and how work arrives.
- [Integrations](/docs/features/integrations): the screen that holds the Cursor Cloud settings.
- [API keys](/docs/features/api-keys): keys and their scopes.
- [AI agents](/integrations/ai-agents): Claude, Grok Build and Grok bots side by side, with a task that Grok Build's `grok` command finished on v0.1.7.
- [All integrations](/integrations)

*Cursor, Grok and Grok Build are trademarks of their owners. chytr is an independent project and is not affiliated with or endorsed by any of them.*
