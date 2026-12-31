---
name: Grok
title: "Grok AI agents in chytr: connect a Grok bot or an xAI API key to a self-hosted business OS"
description: Register a Grok bot as an agent in chytr, and see where an xAI API key goes and which chytr features use it. The chytr side was run on a clean install; a real bot and a working xAI key are not tested yet.
summary: Register a Grok bot as an agent that takes tasks, or save an xAI API key for chytr's own Grok features. The chytr side is tested; a real bot and a working key are not tested yet.
order: 4
status: published
checked_on: v0.1.9
docs:
  - features/agents
  - features/llms
  - features/integrations
---

# Grok and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

Grok can work with chytr in two separate ways. They use different credentials and are billed separately, and you can use one without the other.

| | Part 1: Grok as an agent | Part 2: Grok as a model |
|---|---|---|
| What it is | A Grok bot works on tasks you assign to it | chytr's own features, such as voice, send requests to a Grok model |
| Credential | A chytr key (`cbpat_…`) that you give to the bot, and the bot's webhook key that you save in chytr | An xAI API key that you give to chytr |
| What you pay for | A plan that includes Grok Bot | API use, billed by xAI |
| Tested for this page | The chytr side: yes. A real bot: **not tested yet** | Where the key is read: yes. A working key: **not tested yet** |

Checked on a new install of chytr v0.1.9. The screenshots are from that install, which uses the made-up company from the guides, Larkfield Studio.

Looking for Grok Build, the coding agent that used to be called Cursor? That is a different product. See [Cursor and chytr](/integrations/cursor).

## What it does in chytr

### Part 1: Grok as an agent

A Grok bot runs on a cloud computer that comes with Grok Bot, so it can work while yours is off. It connects to chytr's MCP server, claims the task assigned to it, does the work, posts the result as a comment and checks the task in. You read the result and close the task or send it back.

**No Grok bot has run a task for this page.** We had no test bot, so a small program and a script of our own took its place. With them:

- chytr called the address saved for the agent as soon as the task moved to Todo, with wake-ups on.
- The script followed the steps in chytr's message, using the key from step 2. It claimed the task, posted a comment and, after one extra call, checked in. That call is in step 4.

### Part 2: Grok as a model

**A working xAI key is not tested yet.** We used a made-up key, which xAI rejects. That shows which features send a request to xAI and where each one reads its key. It does not show what Grok answers.

| Feature | What it uses Grok for | Key saved in |
|---|---|---|
| Search over MCP | Works out what a question is about before it searches | Integrations |
| Voice in the app | Speech to text, reading aloud and live calls | The app's environment |
| Fit scoring | Scores companies against your ideal customer profile | Integrations |
| Enrichment | Fills in contacts and companies | Integrations |

What we saw:

- **Search** (the MCP tool `search`): xAI received the request and rejected our key. Search still answered, without that step.
- **Voice:** starting a live call reached xAI only when `XAI_API_KEY` was set in the app's environment. The key saved under Integrations was not used. We did not run speech to text or reading aloud; the release's code reads the key from the same place.
- **Fit scoring** (the MCP tool `account_fit_score` and the job `routine-icp-scoring-worker`): not run. This comes from the release's code. The job starts off.
- **Enrichment** (the job `process-enrichment-jobs`): not run. This comes from the release's code. The job starts off and also needs an Exa key for web research.

Goose, the chat bar at the bottom of every page, uses Claude for typed questions. See [Claude and chytr](/integrations/claude).

## What you need

For both parts, a running chytr and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).

For part 1:

- chytr on a public `https://` address. A bot runs in the cloud, so it cannot open an install on `127.0.0.1`.
- A plan that includes Grok Bot. xAI's docs name Premium, Super and Ultra, and say that Free and Plus do not include it. Check the [Grok Bot FAQ](https://docs.grok.com/grok-bot/faq), because older plans have their own rules.

For part 2:

- An xAI API key from the [xAI console](https://console.x.ai).

## Set it up

Steps 1 to 6 are part 1. Step 7 is part 2.

### 1. Register the bot

Open **Organization → Workforce → Agents** (`/settings/agents`). Under **Create runtime**, enter the name `larkfield-bot` and choose **Grok Bots (webhook)**. The form requires an endpoint URL and a bearer token. chytr calls them only when agent wake-ups are on, so until step 5 any `https://` address and any text will do. Choose **Save runtime**.

![The Agents page with the Grok Bots form and larkfield-bot saved](/integrations/grok/agent-saved.png)

### 2. Give it a key

Open **Organization → Administration → API Keys** (`/settings/keys`). Name the token `larkfield-bot` and pick how long it lasts; the form starts at 7 days. Untick the scopes that are already ticked, then tick only `tasks:read`, `tasks:write`, `work:read`, `work:write`, `comments:read` and `comments:write`. Choose **Create token** and copy the `cbpat_…` value. You see it once.

### 3. Connect the bot to chytr

**Not tested yet.** These steps come from xAI's docs on [connecting apps](https://docs.grok.com/grok-bot/computer-and-apps).

In the Grok Bot desktop app, open **Connect apps** and choose **Add a custom connector**. Then fill in:

| Field | What goes in it |
|---|---|
| **Name** | `chytr` |
| **Type** | **Remote HTTPS** |
| **Server URL** | Your chytr address followed by `/api/mcp`, for example `https://chytr.larkfield.example/api/mcp` |
| **HTTP headers** | `Authorization` with the value `Bearer ` and the key from step 2 |

Choose **Add plugin**.

### 4. Give the bot a routine

**Not tested yet with a real bot.** Ask the bot to make a routine with a webhook trigger, and give it this instruction:

```text
Follow the "instructions" in the message that starts you. Use only the chytr connector.
If the task is not a code change, call task_update with the task id, your
actor_runtime_id and metadata {"work_kind": "non_code"} before you check in.
```

Keep the last two lines. chytr treats an agent's task as a code change unless told otherwise, and its own message does not mention this. When our script followed that message alone, the check-in was refused with `pr_gate_blocked`. After the extra call it went through.

Open the routine and find its **Webhook** section. It shows the address (**POST to**) and the key. xAI describes both in [Routine triggers](https://docs.grok.com/grok-bot/routine-triggers).

### 5. Choose how the bot starts

A new install does not wake agents, so pick one:

- **You start it.** Leave wake-ups off. chytr sends nothing, so the routine from step 4 has no message to follow. In the Grok Bot app, open the bot's chat and send it the numbered prompt from [the Claude page](/integrations/claude#5-start-claude). It uses only chytr's tools, so nothing in it is specific to Claude. Put the name `larkfield-bot` in its first line. **Not tested yet** with a bot.
- **chytr starts it.** Do these three things:
  1. On **Agents**, open the **…** menu in the bot's row, choose **Edit**, and replace the address and token from step 1 with the ones from the bot's **Webhook** section.
  2. Now add a routine in chytr. It is separate from the bot's own routine in step 4, and tells chytr which agent to call. Open **Routines** (`/settings/routines`) and choose **New routine**. Name it `larkfield-bot-pickup`, set the command to `/desk-pickup`, the trigger to **instant** and the runtime to `larkfield-bot`. A new routine starts off, so choose **Enable** in its **…** menu.
  3. Back on **Agents**, choose **Turn on agent wake-ups**.

[Let chytr wake your agent](/docs/features/agents#let-chytr-wake-your-agent) explains the switches and limits.

### 6. Assign a task and approve the result

Open **Work** (`/tasks`) and choose **New**. Write a title and a description that says where the result goes, for example "Post the reply as a comment on this task." Tick **Human approval to close**, pick the project `Default` (a new install has this one), and choose `larkfield-bot (grok_bot)` under **Assignee**. Choose **Create in backlog**.

Then open the task and choose **Actions → Override move → Todo → Confirm move**.

![The task in Todo, assigned to larkfield-bot, with wake-ups still off](/integrations/grok/task-in-todo.png)

With wake-ups off, the task waits there. With them on, chytr calls the bot's address, and **Last wake** on the Agents page says what happened:

![The Agents page after a wake that worked; the call went to our own stand-in program, not to a Grok bot](/integrations/grok/wake-worked.png)

That call went to our stand-in, not to a Grok bot. When we saved a wrong token, the same column said "The agent's address refused the token. Paste a new one under Agents."

When the agent checks in, a card appears in **Inbox** (`/approvals`). Open the task, read the comment, then choose **Close task**, or **Send back** if it is not right.

### 7. Optional: save an xAI key for chytr's own features

Open **Organization → Administration → Integrations** (`/settings/integrations`). Under **AI models**, find **xAI** and choose **Add API key**. Paste the key into **API key** and choose **Add xAI**. You can leave **Management key** empty; none of the features in the table above use it.

![The empty xAI key form on the Integrations screen; the status is Not configured](/integrations/grok/xai-key-form.png)

**chytr does not check this key when you save it.** It accepted our made-up key and showed it as set. If the key is wrong, you find out when a feature uses it.

**For voice, set the key a second time.** Add `XAI_API_KEY` to the app's environment and restart the app. With the key saved only under Integrations, voice still answered `voice not configured (XAI_API_KEY missing)`. See [App and environment](/docs/self-host/app).

The two background jobs named in part 2 stay off after you save a key. [Background jobs](/docs/self-host/database#background-jobs) shows how to turn them on.

## What it can access

- **The bot's chytr key does only what its scopes allow.** With the six scopes above it can read and work tasks and comments. When we used the same key to list approvals, chytr answered `insufficient_scope`.
- The key covers tasks in general, not only the ones assigned to the bot.
- **When chytr wakes the bot, it sends** the ids of the task and the agent, a claim code that works once, and written steps. The text of the task is not in that message. The bot reads it over MCP.
- What the bot reads from a task goes to the company that runs it.
- xAI's docs say that all your bots share one cloud computer, and that connected apps are available to every bot you run. Any of your bots could use the chytr connection.
- The webhook key and the xAI key saved under Integrations are stored on the server, in Supabase Vault, and are not shown again. The Integrations screen shows the last four characters of the xAI key. The copy in `XAI_API_KEY` is in your app's environment, so protect that file or setting.
- Features that use Grok as a model send xAI what they work on: your search question, your voice, or details of the company or contact.

## Limits

- **A Grok bot is not tested yet.** No bot has connected to chytr, been woken by it or finished a task for this page.
- **Grok's answers are not tested yet.** No request with a working xAI key has been made for this page.
- **A new install does not start the bot.** Agent wake-ups are off until you turn them on.
- **A bot cannot reach a local install.** With chytr on `127.0.0.1`, chytr may be able to wake the bot, but the bot cannot call back. We tested a local install only, not a hosted one.
- chytr stops at 20 wakes a day for each agent unless you change the limit. That does not cap what one run costs.
- xAI bills API use to the account that owns the key. It is separate from a plan that includes Grok Bot.
- **v0.1.9 asks for older Grok models.** Its text features name `grok-4-1-fast-reasoning` and `grok-4-1-fast-non-reasoning`. xAI [retired both in May 2026](https://docs.grok.com/developers/migration/may-15-retirement) and says that it sends such requests to `grok-4.3`, at that model's price. Live calls name `grok-voice-think-fast-1.0`, which is not among the voice models in xAI's current docs. You cannot change these names on a screen in v0.1.9.
- The chytr key stops working when its time is up. Create a new one and replace it in the bot's connector.

## Related docs and guides

- [Connecting agents](/docs/features/agents): agent kinds, wake-ups and how work arrives.
- [LLMs](/docs/features/llms): the registry of models that chytr's decision flows call.
- [Integrations](/docs/features/integrations): the screen that holds the xAI key.
- [AI agents](/integrations/ai-agents): Grok bots next to the other agents you can assign a task to.
- [Cursor (Grok Build)](/integrations/cursor): the coding agent.
- [All integrations](/integrations)

*Grok, Grok Bot, Grok Build and xAI are trademarks of their owners. chytr is an independent project and is not affiliated with or endorsed by any of them.*
