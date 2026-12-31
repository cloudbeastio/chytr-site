---
name: AI agents
title: "Assign a task to Claude, Grok Build (formerly Cursor) or a Grok bot: AI agents in chytr"
description: One task, one assignee, a person or an AI agent. How to register Claude, Grok Build and Grok bots in chytr, assign a task, start the agent and approve the close. Tested with Claude and Grok Build; Grok bots are not tested yet.
summary: Assign a task to Claude, Grok Build (formerly Cursor) or a Grok bot the way you assign it to a person. You start the agent, it claims the task, and you approve the close. Tested with Claude and Grok Build; Grok bots are not tested yet.
order: 0
status: published
checked_on: v0.1.7
docs:
  - features/agents
  - features/tasks
  - features/approvals
  - features/api-keys
  - guides/connect-your-first-agent
---

# AI agents and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept. A task has one assignee, and that can be a person or an AI agent. Either way it is the same task, with the same review and the same record.

This page shows three kinds of agent side by side: Claude, Grok Build (the new name for Cursor) and Grok bots. **Waking agents starts off.** Until you turn it on, you start the agent, or the agent checks for work. From v0.1.9 chytr can [wake your agent](/docs/features/agents#let-chytr-wake-your-agent) when its task moves to Todo.

Checked on a new install of chytr v0.1.7: Claude and Grok Build each finished a task. Grok bots are not tested yet. The screenshots are from that install, which uses the made-up company from the guides, Larkfield Studio.

## What it does in chytr

| Step | Who does it | Where |
|---|---|---|
| Register the agent and give it a key | You | **Agents** and **API Keys** |
| Pick it as the assignee and move the task to Todo | You | **Work** |
| Start the agent | You | In the agent's own app |
| Claim the task, do the work, check it in | The agent | Over MCP |
| Read the result, then close it or send it back | You | **Inbox** |

### Which agent for which work

| Work | A good first choice | Why |
|---|---|---|
| Writing, planning, reading long material | Claude | Works from the task text and posts its answer as a comment |
| A change to code or a website | Grok Build, or Claude Code | Runs in the project folder, so it can edit, test and commit |
| Work that should not depend on your computer being on | A Grok bot | Runs on a cloud computer, not on yours |

This is a starting point, not a rule. All three use the same chytr tools, and you can change the assignee.

### Claude

- **Good for:** writing and planning, and code when you run it in a project folder.
- **How it connects:** Claude Code adds chytr as an MCP server, with a chytr key.
- **What you pay for:** Claude, billed by Anthropic.
- **In our run:** Claude claimed "Write the launch-week checklist for Brambleby Bakery", posted eight lines with a name on each, and checked in. That run called chytr's MCP server through a command-line MCP client. Separately, `claude mcp list` showed the server as Connected.
- **Step by step:** [Claude and chytr](/integrations/claude), run with Claude Code on v0.1.9.

### Grok Build (formerly Cursor)

Cursor was renamed Grok Build on 30 November 2026. The desktop app and the `grok` command in the terminal now share that name. chytr v0.1.7 still says Cursor in its list of agent kinds, so register Grok Build as **Cursor Cloud (in-app)**.

- **Good for:** changes to code, in the folder where the code is.
- **How it connects:** `grok` adds chytr as an MCP server, with a chytr key.
- **What you pay for:** your Grok Build plan or an API key, billed through your Grok Build account. It can also use a model you supply.
- **In our run:** Grok Build 2.0.31 claimed "Fix the Sunday opening hours on the bakery site", changed one line, committed it, posted the diff and checked in. It used an open model on our own computer, not an xAI model.
- **Step by step:** [Cursor and chytr](/integrations/cursor), for the app and Cursor Cloud. There the connection is tested on v0.1.9; a full task is not tested yet.

### Grok bots

**Not tested yet.** No bot has run a task against chytr.

- **Good for:** work that carries on when your computer is off. A bot runs on a cloud computer that comes with Grok Bot.
- **How it connects:** a custom MCP connector in Grok Bot, with the chytr key in a header.
- **What you pay for:** a plan that includes Grok Bot. Its usage counts on your Grok Build account.
- **What to know first:** a bot cannot reach an install that only runs on your own computer. chytr needs a public `https://` address.
- **In our run:** on v0.1.9 we registered a bot, gave it a key and assigned it a task. With wake-ups on, chytr called the address saved for it. A small program of our own answered that call, not a Grok bot.
- **Step by step:** [Grok and chytr](/integrations/grok), run on v0.1.9 up to the point where a real bot is needed.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- At least one agent: Claude Code (https://code.claude.com/docs), Grok Build (https://docs.grok.com/build/overview) or Grok Bot (https://docs.grok.com/grok-bot/faq), with its own account.
- For a Grok bot, chytr on a public `https://` address.

## Set it up

### 1. Register each agent

Open **Organization → Workforce → Agents** (`/settings/agents`). Under **Create runtime**, add one row for each agent:

| Name we used | Runtime to choose | Endpoint URL and token |
|---|---|---|
| `larkfield-claude` | Claude CCR | Required. Nothing calls them while wake-ups are off, so any `https://` address and any text will do |
| `larkfield-build` | Cursor Cloud (in-app) | Not asked for |
| `larkfield-bot` | Grok Bots (webhook) | Required, as for Claude |

![Three agents saved on the Agents page, one of each kind](/integrations/ai-agents/agents-saved.png)

### 2. Give each agent its own key

Open **Organization → Administration → API Keys** (`/settings/keys`). Create one token for each agent. Untick the defaults and tick only `tasks:read`, `tasks:write`, `work:write`, `comments:read` and `comments:write`. Copy each `cbpat_…` value when it is shown; you see it once.

In the terminal where you will start the agent:

```bash
export CHYTR_KEY=cbpat_paste_this_agents_key_here
```

### 3. Assign a task

Open **Work** (`/tasks`) and choose **New**. Write the title and description, tick **Human approval to close**, pick a project, and choose the agent under **Assignee**. People and agents are in the same list.

![The New task form with an agent chosen as the assignee](/integrations/ai-agents/assign-to.png)

Choose **Create in backlog**. Then open the task and choose **Actions → Override move → Todo → Confirm move**.

![Three tasks in Todo, each assigned to a different agent](/integrations/ai-agents/tasks-in-todo.png)

If the task is not a code change with a pull request, mark it as non-code work, or chytr refuses the check-in later. [Connect your first agent](/docs/guides/connect-your-first-agent) has that one call.

### 4. Connect the agent

Use the address of the `mcp` Edge Function. On a local install that is `http://127.0.0.1:54321/functions/v1/mcp`; on a hosted project it is your Supabase project URL followed by `/functions/v1/mcp`. Do not use the app's own `/api/mcp` address for Claude Code in v0.1.7; it fails to connect there. On v0.1.9 it connected at both addresses.

Claude Code:

```bash
claude mcp add --transport http chytr http://127.0.0.1:54321/functions/v1/mcp \
  --header "Authorization: Bearer $CHYTR_KEY"
claude mcp list
```

The list shows `chytr` as **Connected**.

Grok Build:

```bash
grok mcp add --transport http chytr http://127.0.0.1:54321/functions/v1/mcp \
  --header 'Authorization: Bearer ${CHYTR_KEY}'
grok mcp doctor chytr
```

The single quotes matter: they keep the key itself out of the settings file. The check ends with `handshake OK` and `206 tools discovered`.

### 5. Start the agent

Nothing has happened to the task so far. Start `claude`, or start `grok` in the folder that holds the code, and give it this prompt with the agent's own name:

```text
You are larkfield-build. Using the chytr MCP tools:
1. Call task_list with status "todo". Take the task assigned to you. Note its id,
   its assignee_id (that is your runtime id) and its work_item_id.
2. Call work_clock_in with that work_item_id and actor_runtime_id = your runtime id.
3. Call task_pickup with the same two values. Read the task and every comment on it.
4. Do what the description asks. Post the result with comment_create
   (domain "shared", related to the task).
5. Call work_item_checkin with outcome "submitted", a one-line note, and
   evidence {"no_pr": true, "summary": "<what you did>"}.
Pass actor_runtime_id on every call that writes. Do not set the task's status yourself.
```

The task moves to **Doing** when the agent claims it, and to **Review** when it checks in.

### 6. Approve the close

Open **Inbox** (`/approvals`). Each finished task has a card with the agent's note. Open the task, read the comment, then choose **Close task**, or **Send back** if it is not right.

![Two close cards in the Inbox, one from each agent](/integrations/ai-agents/close-cards.png)

![The task Grok Build finished, and its activity](/integrations/ai-agents/task-done.png)

## What it can access

- An agent can call only the tools its key allows. The five scopes above let it read and work tasks and comments. They do not let it read approvals or issue keys.
- The key covers tasks in general, not only the agent's own. The prompt tells the agent which one to take.
- Everything an agent writes carries its name, so you can tell which agent did what.
- Claude Code and Grok Build run on your computer and can also reach the files and commands you allow there. That is set in those apps, not in chytr.
- What the agent reads from a task goes to the company that runs its model.

## Limits

- **Assigning does not start the agent on a new install.** From v0.1.9 chytr can call the saved endpoint when a task moves to Todo, but that is off until you [turn it on](/docs/features/agents#let-chytr-wake-your-agent). In our test the call reached an agent on the same computer, through a small program we wrote. We did not test it with a Claude Code routine, Grok Build in the cloud or a Grok bot.
- **Use the Edge Function address in v0.1.7.** Claude Code fails to connect through the app's own `/api/mcp` address, with an HTTP 502. Grok Build connected through both. On v0.1.9 Claude Code connected through both as well.
- **Old names in the form.** There is no agent kind called Grok Build in v0.1.7 or v0.1.9. The kind does not change what the agent can do. It does decide how chytr calls the agent once wake-ups are on; see [Connecting agents](/docs/features/agents#let-chytr-wake-your-agent).
- **Grok bots are not tested yet.** We have not run a bot against chytr. On v0.1.9 we tested only chytr's side: the key, the task and the wake-up call, with our own program in place of the bot. A bot runs in the cloud, so it cannot open a local install; chytr needs a public `https://` address.
- One claim lasts thirty minutes unless the agent extends it. If an agent stops, move the task back to Todo and start it again.

## Related docs and guides

- [Connect your first agent](/docs/guides/connect-your-first-agent): one agent, step by step, with every call shown.
- [Connecting agents](/docs/features/agents): agent kinds, keys and how work arrives.
- [Tasks](/docs/features/tasks): the board, the stages and the close gate.
- [Approvals](/docs/features/approvals): the Inbox and the close card.
- [API keys](/docs/features/api-keys): keys and their scopes.
- [All integrations](/integrations)

*Claude is a trademark of Anthropic. Grok, Grok Build and Cursor are trademarks of their owners. chytr is an independent project and is not affiliated with or endorsed by any of them.*
