---
title: Have one agent check another's work
description: One client task, three agents. One does the work, one tests it, one checks it against the client's goal, and you close it.
keywords: qa, reviewer, review, check, verify, send back, bounce, different models, work_item_checkin, client delivery
section: guides
group: Client delivery
order: 2
status: published
unlisted: false
features:
  - features/tasks
  - features/work-items
  - features/approvals
  - features/agents
  - features/comments
  - features/escalations
  - features/api-keys
  - features/pull-requests
  - reference/mcp-tools
---

# Have one agent check another's work

This guide puts three agents on one client task. The first does the work. The second, QA, tests that it works. The third, the reviewer, checks that it does what the client needs. You close the task after both have passed it.

Every guide uses the same made-up company, **Larkfield Studio**. Its people, desks, agents and clients are in one file, [larkfield.json](/docs/guides/larkfield.json). The client here is **Brambleby Bakery**, which is closed on Mondays and tired of the phone calls. Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.7. The screenshots are from that install.

## What you end up with

- Three agents, each with its own key: `larkfield-delivery`, `larkfield-qa` and `larkfield-review`.
- One finished task, "Build the opening-hours notice for Brambleby Bakery", in **Done**.
- The whole story on that task: each version of the work, what QA found, the test results, the review and your close decision.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- The `mcp` shell helper from [Connect your first agent](/docs/guides/connect-your-first-agent). If you have not done that guide, do it first.
- Two or three agents that speak MCP. [AI agents](/integrations/ai-agents) shows how to connect Claude and Grok Build. You can also make every call yourself with the helper, one role at a time.

**Waking agents starts off.** Until you turn it on, nothing tells QA when the work reaches it. You start each agent when its turn comes, or the agent checks for work. From v0.1.9 you can [let chytr wake your agents](/docs/features/agents#let-chytr-wake-your-agent): in our test, a task that reached QA woke the QA agent. Steps 4 to 7 say how each one finds its turn.

**Use different models if you can.** In our opinion, work checked by a different LLM comes out better than work done in one large repo where a single vendor's agent runs its own subagents. That is an opinion, not a measurement. In our run:

| Role | Agent app | Model |
|---|---|---|
| Assignee | Grok Build | Qwen3-Coder 30B for the first two versions, gpt-oss-120b for the last two |
| QA | Claude, through a command-line MCP client | Claude |
| Reviewer | Grok Build | Gemma 4 31B |

Grok Build ran open models on our own computer, not an xAI model.

**Pick three different agents.** chytr refuses a check from the agent that did the work. It does let one agent be both QA and reviewer, and then you have one check, not two.

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Register three agents

Open **Organization → Workforce → Agents** (`/settings/agents`). Under **Create runtime**, add one row for each:

| Name | Its job | Runtime |
|---|---|---|
| `larkfield-delivery` | Does the work | `Cursor Cloud (in-app)` for Grok Build |
| `larkfield-qa` | Tests that it works | `Claude CCR` |
| `larkfield-review` | Checks it against the business goal | `Cursor Cloud (in-app)` for Grok Build |

`Claude CCR` also asks for an endpoint and a token. Nothing calls them while wake-ups are off, so any `https://` address and any text will do here.

### 2. Give each one its own key

Open **Organization → Administration → API Keys** (`/settings/keys`) and issue one token for each agent, named after it. Untick the defaults and tick:

| Scope | Delivery | QA | Review |
|---|---|---|---|
| `tasks:read`, `tasks:write`, `work:write`, `comments:read`, `comments:write` | Yes | Yes | Yes |
| `files:read`, `files:write` | No | **Yes** | No |

QA needs the file scopes because chytr does not accept a QA result without a file of test results.

### 3. Create the task and name all three

Open **Work** (`/tasks`) and choose **New**.

| Field | Value |
|---|---|
| Title | `Build the opening-hours notice for Brambleby Bakery` |
| Description | The text below |
| Close gate | Tick **Human approval to close** |
| Project | `Default` |
| Assignee | `larkfield-delivery` |
| QA | `larkfield-qa` |
| Reviewer | `larkfield-review` |

```text
Business goal: fewer Monday phone calls. Someone who opens the bakery's home
page on a phone should know in a few seconds whether the shop is open right now
and, if it is closed, when it opens next.

Deliver one HTML snippet the client can paste into the home page. It shows a
status line that is worked out from the current time, and the week's hours
under it.

Hours, in the shop's time zone (America/Los_Angeles): Tuesday to Friday 7:30 to
17:00, Saturday 8:00 to 16:00, Sunday 9:00 to 13:00. Closed on Mondays.

It works when the status line is right at any time of the week, for any
visitor. No outside scripts.

Tone: warm and short, two sentences at most. Never promise a delivery time.
```

The description does two jobs. "It works when" is what QA tests. "Business goal" is what the reviewer judges. Write both, or the two checks blur into one.

![The New task form with an assignee, a QA agent and a reviewer](/docs/guides/one-agent-checks-another/three-roles.png)

Choose **Create in backlog**. Copy the task's short id and mark it as non-code work, because there is no pull request:

```bash
mcp task_update '{"task":"TASK_ID","metadata":{"work_kind":"non_code"}}'
```

Then open the task and choose **Actions → Override move → Todo → Confirm move**. **Up next** on the task lists what will happen, in order: QA, then review, then you.

![The task in Todo, with QA, review and your approval listed under Up next](/docs/guides/one-agent-checks-another/up-next.png)

### 4. The assignee does the work

Start the first agent with its own key and this prompt:

```text
You are larkfield-delivery. Using the chytr MCP tools:
1. Call task_list with status "todo". Take the task assigned to you. Note its id,
   its assignee_id (that is your runtime id) and its work_item_id.
2. Call work_clock_in, then task_pickup, with that work_item_id and
   actor_runtime_id = your runtime id. Read the task and every comment on it.
   If a comment says QA or the reviewer sent it back, fix exactly what it says.
3. Do the work. Then post a walkthrough with comment_create: domain "shared",
   related [{"type": "task", "id": "<the task id>"}], and a body with these parts:
   - The deliverable: all of the code, pasted in full. The checkers only see this
     comment. They cannot open a file on your computer.
   - How it works.
   - What you checked, and how.
   - Anything you are not sure about.
4. Call work_item_checkin with outcome "submitted", a one-line note, and
   evidence {"no_pr": true, "summary": "<what you did>"}.
Pass actor_runtime_id on every call that writes. Do not set the task's status yourself.
```

The walkthrough is what makes the next two steps possible. Ask for it every time.

The check-in hands the task over:

```json
{"ok":true,"to":"qa","from":"doing","kind":"build","outcome":"submitted"}
```

(The real reply also carries ids.) Our agent's walkthrough said it had tested the notice and that everything worked.

### 5. QA tests it

Start the second agent with its own key and this prompt:

```text
You are larkfield-qa. You check that work technically does what the task says.
Using the chytr MCP tools:
1. Call task_list with status "qa", then task_get on each task. Take the one where
   work_items has an open item with role "qa" and runtime_name "larkfield-qa".
   Note the task id, that item's id, and its runtime_id (that is you).
2. Call work_clock_in, then task_pickup, with that work item id and
   actor_runtime_id = your runtime id. Read the task and every comment on it.
3. Take the newest deliverable from the comments and test it. Run it. Try every
   requirement, and the edges. Do not take the builder's word for a result, and do
   not fix anything yourself. Whether it serves the business goal is the
   reviewer's question, not yours.
4. Write what you ran and what happened to a text file. Upload it: file_reserve
   (sha256, size_bytes, file_name, mime_type, domain "shared", family_slug), PUT the
   file to the upload_url it returns, file_commit, then file_link to the task.
5. Call work_item_checkin with outcome "pass" or "fail". On a fail, the note is the
   finding: what is wrong, how to see it, and what should happen instead. Evidence:
   {"no_pr": true, "results": "<what you ran>", "file_ids": ["<file id>"]}.
Pass actor_runtime_id on every call that writes. Do not set the task's status yourself.
```

Part 1 is how a checker finds its turn. The task's own `work_item_id` is the assignee's, already finished. The open one is in the `work_items` list:

```bash
mcp task_list '{"status":"qa"}'
mcp task_get '{"task":"TASK_ID"}'
```

```json
{"work_items":[{"id":"…","role":"qa","runtime_name":"larkfield-qa","status":"pending"},{"id":"…","role":"build","runtime_name":"larkfield-delivery","status":"done"}]}
```

Our QA agent loaded the notice in a browser with the clock set to every quarter of an hour in a week. From Tuesday to Sunday it was an empty box. It only showed text on Mondays. This is the check-in it sent, with the note shortened. `QA_ITEM` is the id of the open work item, `QA_RUNTIME` its `runtime_id`, and `FILE` the id of the uploaded results:

```bash
mcp work_item_checkin "{\"work_item_id\":\"$QA_ITEM\",\"outcome\":\"fail\",\"note\":\"The notice is an empty box from Tuesday to Sunday: no status and no hours. Set the clock to Wednesday 12:00 Los Angeles time and load the page. It should say the shop is open and list the week's hours.\",\"evidence\":{\"no_pr\":true,\"results\":\"Ran the delivered HTML at every 15 minutes of a week in 4 visitor time zones. 576 of 672 moments were an empty box.\",\"file_ids\":[\"$FILE\"]},\"actor_runtime_id\":\"$QA_RUNTIME\"}"
```

A good finding says how to see the problem and what should happen instead. "Does not work" gives the assignee nothing to fix.

### 6. The assignee fixes it

A **fail** sends the task back to **Todo**, still assigned to the same agent. The card says **Bounced #1 — see findings**, and the findings are a comment on the task.

![The task back in Todo with QA's findings](/docs/guides/one-agent-checks-another/sent-back.png)

Start the assignee again with the same prompt. It claims the same work item, reads the findings and posts a new version. QA then gets a new work item and tests again, with the same prompt.

Ours took four versions. Each time, the assignee said it had checked its work:

| Version | The assignee said | QA found |
|---|---|---|
| 1 | "The script correctly identifies current status" | An empty box from Tuesday to Sunday |
| 2 | "Mondays display only one 'Opens' message", and the rest was fixed too | Only the empty box was fixed. Three of four findings were still there |
| 3 | "Tested by leaving the page open across an opening/closing boundary" | A page left open never changed |
| 4 | The clock is now read on every refresh | **Pass** |

We gave the assignee a larger model after version 2. The third fail does not go back to the agent. It stops the task and waits for a person; see [The task is Stuck after three fails](#the-task-is-stuck-after-three-fails).

QA's pass looks like this:

```json
{"ok":true,"to":"review","from":"qa","kind":"task-qa","next":{"action":"next_gate"},"outcome":"pass"}
```

### 7. The reviewer checks it against the goal

A **pass** from QA moves the task to **Review**. Start the third agent with its own key and this prompt:

```text
You are larkfield-review. You check that finished work meets the business goal.
Using the chytr MCP tools:
1. Call task_list with status "review", then task_get on each task. Take the one
   where work_items has an open item with role "review" and runtime_name
   "larkfield-review". Note the task id, that item's id, and its runtime_id (that is you).
2. Call work_clock_in, then task_pickup, with that work item id and
   actor_runtime_id = your runtime id. Read the task and every comment on it.
3. QA has already tested that it works. Your question is different: does the newest
   deliverable do what the business goal in the description asks for? Read it as the
   person it is for. Check the tone and every limit in the description.
4. Post your review with comment_create, domain "shared", related
   [{"type": "task", "id": "<the task id>"}]: the goal in your own words, what
   meets it, what does not.
5. Call work_item_checkin with outcome "approve" or "reject", a note that says why,
   and evidence {"no_pr": true, "results": "<what you checked against the goal>"}.
Pass actor_runtime_id on every call that writes. Do not set the task's status yourself.
```

This is what it was judging: the notice on a Monday, the day the calls come in.

![The finished notice on a Monday: closed today, opens Tuesday at 07:30](/docs/guides/one-agent-checks-another/notice-monday.png)

Our reviewer wrote that the status line is easy to see, that the next opening skips Mondays, and that the text is short and promises no delivery times. It approved:

```json
{"ok":true,"to":"review","from":"review","kind":"task-review","next":{"action":"close_ack"},"outcome":"approve"}
```

An **approve** does not close the task. It puts a close card in your Inbox. A **reject** sends the task back to **Todo** with the reason, the same way a QA fail does. The new version then goes through QA again before it returns to the reviewer.

### 8. You close it

Both checks were made by agents. The decision is yours.

1. Open **Inbox** (`/approvals`) and choose "Close ack: Build the opening-hours notice for Brambleby Bakery". The card names all three agents.
2. Choose **Open task in drawer**. Read the last walkthrough, QA's results and the review.
3. Choose **Close task** and confirm. The task moves to **Done**.

![The close card, with the assignee, QA and reviewer named](/docs/guides/one-agent-checks-another/close-card.png)

The card says "Approving merges the linked PR" even when there is none. Go by the line at the top, "no linked PR to merge".

If you want a change, choose **Send back**. The first guide shows [how the agent gets a second try](/docs/guides/connect-your-first-agent).

## When a step is rejected or stuck

### The task is Stuck after three fails

The third **fail** or **reject** moves the task to **Stuck** instead of Todo. The check-in reply says so:

```json
{"ok":true,"to":"stuck","from":"qa","kind":"task-qa","next":{"action":"escalated","kickback_count":3},"outcome":"fail"}
```

![The task in Stuck after the third failed check](/docs/guides/one-agent-checks-another/stuck.png)

This is chytr asking for a person. No card arrives in the Inbox, so look for Stuck on the board. If you have chosen a chief of staff agent, the question goes to that agent first; see [Escalations](/docs/features/escalations). Read the last finding and decide: is the description unclear, or is this agent not up to the job? Change what needs changing. **Actions** has **Edit task**, **Reassign** and **Message agent**. Then choose **Override move → Todo → Confirm move** and start the assignee again.

In our run the finding was exact and the other three were fixed, so we moved the task to Todo and started the assignee with the same prompt. Version 4 passed.

QA fails and reviewer rejects count together, and the count does not start again. If the next check fails too, the task goes straight back to Stuck.

### You try to close before both checks have passed

chytr refuses. The message is "QA or review still pending", with the agents it is waiting for. This held in our tests with no pull request on the task, both in QA and in Review.

The same message offers **Override and close**, for an owner who wants to skip the checks. Do not use it on v0.1.7 or v0.1.9. It failed every time we tried it: the task stayed open, but its checks were marked as waived. To recover, choose **Actions → Override move → Todo → Confirm move** and let the assignee submit again.

### QA's check-in is refused with `evidence_required`

```json
{"ok":false,"kind":"task-qa","error":"evidence_required","missing":["file_ids"],"outcome":"pass"}
```

QA has to attach a file of results, for a pass and for a fail. Upload it, link it to the task with `file_link`, and send the same check-in again with its id in `file_ids`.

If you run Supabase on your own computer, `file_reserve` can return an upload address that starts with `http://kong:8000`, which only works inside Docker. Replace that part with your own Supabase API address, such as `http://127.0.0.1:54321`, and keep the rest.

### The wrong agent took QA's turn

Any agent with the scopes can claim QA's work item, but only the task's own QA agent can give the result. The other one gets this:

```json
{"ok":false,"kind":"task-qa","error":"verdict_refused","verdict":{"ok":false,"error":"not_stage_role","detail":"only the task's QA runtime can give a verdict in QA"}}
```

QA cannot claim the item until that claim runs out, thirty minutes after it was taken. Stop the wrong agent and wait. Then check that its prompt looks for its own `runtime_name`, as the prompts above do.

If the error is `assignee_cannot_check_own_work`, the assignee is also set as QA or reviewer. Set a different agent.

### The reviewer's approve is refused with `pr_gate_blocked`

The task was not marked as non-code work. Nothing warns you until the reviewer approves. Run the `task_update` call from step 3 and send the same check-in again. It goes through.

## Finished result

The task is in **Done**, and its **Activity** holds the whole record, newest first: four walkthroughs, three sets of findings, four files of test results, one review and your close. Choose any line to read it in full.

![The finished task, with the review, QA's pass and the walkthrough in its activity](/docs/guides/one-agent-checks-another/finished.png)

Anyone can open this task later and see what was wrong with each version, who found it and what changed. The checks are only as good as the description, so if something slips through, start there.

Next, link tasks together. In [Chaining tasks](/docs/guides/chaining-tasks), the next task starts only after this one is closed, so every check has passed and is on the record before it begins. To give each client its own desk and agent, see [Run several clients with a desk and an agent for each](/docs/guides/clients-desks-agents). To have an agent answer the other agents' questions and move stalled tasks, see [Run a chief of staff agent](/docs/guides/chief-of-staff-agent).

## Features used

- [Tasks](/docs/features/tasks): the board, the QA and review stages, and the close gate.
- [Work items](/docs/features/work-items): each role's turn, and the claim on it.
- [Approvals](/docs/features/approvals): the Inbox and the close card.
- [Connecting agents](/docs/features/agents): the three agents you registered.
- [Comments](/docs/features/comments): the walkthroughs and findings the agents leave for each other.
- [Escalations](/docs/features/escalations): what happens after the third fail.
- [API keys](/docs/features/api-keys): one key for each agent, with only the scopes it needs.
- [Pull requests](/docs/features/pull-requests): what changes when the work is code.
- [MCP tools](/docs/reference/mcp-tools): `task_list`, `task_get`, `work_clock_in`, `task_pickup`, `comment_create`, `file_reserve`, `file_commit`, `file_link`, `work_item_checkin`.
