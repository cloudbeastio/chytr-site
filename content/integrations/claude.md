---
name: Claude
title: "Claude AI agents in chytr: connect Claude Code to a self-hosted business OS over MCP"
description: Connect Claude Code to chytr over MCP with its own key, hand it a task and approve the result, with steps run on a clean install. Also where an Anthropic API key goes and which chytr features use it; that part is not tested yet.
summary: Claude Code claims a task over MCP, does it and checks it in; you approve the close. Also where an Anthropic API key goes, for chytr's own Claude features; that part is not tested yet.
order: 2
status: published
checked_on: v0.1.9
docs:
  - features/agents
  - features/llms
  - features/api-keys
  - guides/connect-your-first-agent
---

# Claude and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

Claude can work with chytr in two separate ways. They use different credentials and are billed separately, and you can use one without the other.

| | Part 1: Claude as an agent | Part 2: Claude as a model |
|---|---|---|
| What it is | Claude Code, on your computer, works on tasks you assign to it | chytr's own features, such as Goose, send questions to a Claude model |
| Credential | A chytr key (`cbpat_…`) that you give to Claude Code | An Anthropic API key that you save in chytr |
| What you pay for | Your Claude plan or Console account, billed by Anthropic | API use, billed by Anthropic |
| Tested for this page | Yes | **Not tested yet** |

Checked on a new install of chytr v0.1.9 with Claude Code 2.1.358. The screenshots are from that install, which uses the made-up company from the guides, Larkfield Studio.

## What it does in chytr

### Part 1: Claude as an agent

Claude Code connects to chytr's MCP server. It finds the task assigned to it, claims it, does the work, posts the result as a comment and checks the task in. You read the result and close the task or send it back.

In our run Claude Code claimed "Explain the Care plan to Tumbledown Cycles", wrote the reply, posted it on the task and checked in. That took about 16 seconds from the moment we sent the prompt. The model was Claude Sonnet 5.5.

### Part 2: Claude as a model

**Not tested yet.** We opened the screen where the key goes and did not save a key, so no chytr feature has called Claude for this page. The list below comes from the release docs.

| Feature | What it uses Claude for | On a new install |
|---|---|---|
| Goose, the bar at the bottom of every page | Answers questions from your records and notes | Needs the key |
| Deck chat and graph chat | Chat on those screens | Needs the key |
| The job `routine-cb-activity-classifier` | Labels new activities by how useful they are | Off, and needs the key |
| The job `routine-cb-activity-process` | Pulls people, companies and next steps out of labelled activities | Off, and needs the key |
| The job `routine-decision-worker` | Runs the decision flows you switched on, when their model is Claude | Off, and needs the key |

## What you need

For part 1:

- chytr running on the same computer as Claude Code, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- Claude Code, signed in. It needs a Claude subscription, a Claude Console account or a supported cloud provider. See Anthropic's [Claude Code quickstart](https://code.claude.com/docs/en/quickstart).

For part 2:

- An Anthropic API key from the [Claude Console](https://platform.claude.com).

## Set it up

Steps 1 to 6 are part 1. Step 7 is part 2.

### 1. Register Claude

Open **Organization → Workforce → Agents** (`/settings/agents`). Under **Create runtime**, enter the name `larkfield-claude`, choose **Claude CCR**, and fill in an endpoint URL and a bearer token. The form requires both, but chytr calls them only when agent wake-ups are on. Until then any `https://` address and any text will do. Choose **Save runtime**.

![The Agents page with larkfield-claude saved](/integrations/claude/agent-saved.png)

### 2. Give it a key

Open **Organization → Administration → API Keys** (`/settings/keys`). Name the token `larkfield-claude` and pick how long it lasts; the form starts at 7 days. Untick the scopes that are already ticked, then tick only `tasks:read`, `tasks:write`, `work:write`, `comments:read` and `comments:write`. Choose **Create token** and copy the `cbpat_…` value. You see it once.

In your terminal:

```bash
export CHYTR_KEY=cbpat_paste_the_key_here
```

### 3. Connect Claude Code

Make an empty folder for this work and add chytr to it as an MCP server:

```bash
mkdir larkfield && cd larkfield
claude mcp add --transport http chytr http://127.0.0.1:3000/api/mcp \
  --header "Authorization: Bearer $CHYTR_KEY"
claude mcp get chytr
```

The last command shows `Status: ✔ Connected`. Port 3000 is the default. Our test install ran on another port; if yours does too, use it here.

The server is added for this folder only. Claude Code saves the key in its own settings file on your computer, `~/.claude.json`.

### 4. Assign a task

Open **Work** (`/tasks`) and choose **New**. Write a title and a description that says where the result goes, for example "Post the reply as a comment on this task." Tick **Human approval to close**, pick the project `Default` (a new install has this one), and choose `larkfield-claude (claude_ccr)` under **Assignee**. Choose **Create in backlog**.

Then open the task and choose **Actions → Override move → Todo → Confirm move**.

![The task in Todo, waiting for Claude](/integrations/claude/task-in-todo.png)

### 5. Start Claude

Nothing has happened to the task so far. In the same folder, start Claude Code:

```bash
claude --allowedTools mcp__chytr
```

`--allowedTools mcp__chytr` lets Claude use the chytr tools without asking you each time. Leave it out if you want to approve each call. The first time, Claude Code also asks whether you trust the folder.

Give it this prompt. If you chose another name in step 1, use that name in the first line:

```text
You are larkfield-claude. Use only the chytr MCP tools:
1. Call task_list with status "todo". Take the task assigned to you. Note its id,
   its assignee_id (that is your runtime id) and its work_item_id.
2. Call work_clock_in with that work_item_id and actor_runtime_id = your runtime id.
3. Call task_pickup with the same two values. Read the task and every comment on it.
4. If the task is not a code change, call task_update with the task id and
   metadata {"work_kind": "non_code"}.
5. Do what the description asks. Post the result with comment_create
   (domain "shared", related to the task).
6. Call work_item_checkin with outcome "submitted", a one-line note, and
   evidence {"no_pr": true, "summary": "<what you did>"}.
Pass actor_runtime_id on every call that writes. Do not set the task's status yourself.
```

The task moves to **Doing** when Claude claims it and to **Review** when it checks in. Keep line 4 of the prompt: chytr treats an agent's task as a code change unless told otherwise, and then refuses a check-in with no pull request. [Connect your first agent](/docs/guides/connect-your-first-agent#the-check-in-is-refused-with-pr_gate_blocked) shows that refusal.

If Claude Code says there is a problem with the selected model, choose another with `/model` and send the prompt again. That happened to us, because the model saved in our settings had been retired.

### 6. Approve the close

Open **Inbox** (`/approvals`). The card shows Claude's note. Choose **Open task in drawer** to read the comment, then choose **Close task** and confirm, or **Send back** if it is not right.

![The close card in the Inbox, with the note from Claude](/integrations/claude/close-card.png)

![The activity on the finished task, with the reply Claude wrote](/integrations/claude/task-done.png)

### 7. Optional: save an Anthropic key for chytr's own features

**Not tested yet.** We opened this form and did not save a key.

Open **Organization → Administration → Integrations** (`/settings/integrations`). Under **AI models**, find **Anthropic** and choose **Add API key**. The form says that chytr checks a new key with Anthropic and does not store one that is rejected. Paste the key and choose **Verify & save**.

This is the only place for the key. Setting `ANTHROPIC_API_KEY` in the environment has no effect.

![The empty Anthropic key form on the Integrations screen; the status is Not configured](/integrations/claude/anthropic-key-form.png)

The background jobs stay off after you save a key. [Background jobs](/docs/self-host/database#background-jobs) shows how to turn them on.

## What it can access

- **The agent key does only what its scopes allow.** With the five scopes above, Claude can read and work tasks and comments. When we used the same key to list approvals, chytr answered `insufficient_scope`.
- The key covers tasks in general, not only the ones assigned to Claude. The prompt tells Claude which one to take.
- Everything Claude writes carries the name of its agent, `larkfield-claude`.
- Claude Code runs on your computer and can also reach the files and commands you allow there. That is set in Claude Code, not in chytr.
- What Claude reads from a task is sent to Anthropic, or to the cloud provider you use for Claude.
- **The Anthropic key is stored on the server**, in Supabase Vault, and is not shown again. Agents never get it.

## Limits

- **A new install does not start Claude.** Agent wake-ups are off, so you start Claude Code yourself. Our task waited in Todo for about eight minutes, until we did.
- **Waking Claude was not tested for this page.** chytr can call a Claude Code routine once you [turn on wake-ups](/docs/features/agents#let-chytr-wake-your-agent). A routine runs in Anthropic's cloud, so it cannot reach an install on `127.0.0.1`.
- **Claude as a model is not tested yet.** We have not run Goose, the chats or the background jobs with a key for this page.
- Anthropic bills API use to the account that owns the key. It is separate from what you pay for Claude Code.
- We tested a local install only, not a hosted one.
- The chytr key stops working when its time is up. Then create a new one, run `claude mcp remove chytr`, and add the server again.
- One claim lasts thirty minutes unless Claude extends it. If Claude stops halfway, move the task back to Todo the same way as in step 4 and start Claude again.

## Related docs and guides

- [Connect your first agent](/docs/guides/connect-your-first-agent): the same loop with every call shown, and what to do when a step is refused.
- [Connecting agents](/docs/features/agents): agent kinds, wake-ups and how work arrives.
- [LLMs](/docs/features/llms): the models chytr's own features call.
- [API keys](/docs/features/api-keys): keys and their scopes.
- [AI agents](/integrations/ai-agents): Claude next to the other agents you can assign a task to.
- [All integrations](/integrations)

*Claude and Claude Code are trademarks of Anthropic. chytr is an independent project and is not affiliated with or endorsed by Anthropic.*
