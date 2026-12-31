---
title: Run a chief of staff agent
description: One agent looks over every open task on a schedule, gets stalled ones moving, and answers other agents' questions. You get only the real decisions.
keywords: chief of staff, heartbeat, escalation, blocked, stuck, stalled task, schedule, wake-ups, needs_joe, unblocked, job description
section: guides
group: Operations
order: 4
status: published
unlisted: false
features:
  - features/agents
  - features/escalations
  - features/routines
  - features/tasks
  - features/work-items
  - features/approvals
  - features/desks
  - features/api-keys
  - reference/mcp-tools
---

# Run a chief of staff agent

A chief of staff agent keeps the other agents' tasks moving. It does no tasks of its own. This guide sets one up and shows its two jobs:

- **The heartbeat.** Three times a day it looks over every open task, finds what has stalled and gets it going.
- **Escalations.** When another agent is blocked, its question goes to the chief of staff first. It answers, asks you, or cancels the task.

Every guide uses the same made-up company, **Larkfield Studio**. Its people, desks, agents and clients are in one file, [larkfield.json](/docs/guides/larkfield.json). Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.9. The screenshots are from that install. Earlier versions cannot do this: they have no schedules and do not wake agents.

## What you end up with

- An agent called `larkfield-chief`, with its own desk, a written job description and a schedule.
- A stalled task that the heartbeat found, handed to another agent and got finished.
- Three blocked tasks, each with a different answer: one decided for you, one brought to you, one cancelled.

## What you need

- chytr v0.1.9 or later, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [Upgrading](/docs/self-host/upgrading).
- The `mcp` shell helper and the agent `larkfield-helper` from [Connect your first agent](/docs/guides/connect-your-first-agent). If you have not done that guide, do it first.
- A second working agent. Ours is `larkfield-delivery`. The heartbeat needs somebody to hand a stalled task to.
- Agents that chytr can wake. [Let chytr wake your agent](/docs/features/agents#let-chytr-wake-your-agent) has the steps for a Claude Code routine and for Cursor Cloud, the setting that Grok Build uses. [AI agents](/integrations/ai-agents) shows how to connect them first.

- The `jq` command, for one call in step 5. `jq --version` shows whether you have it.

Two words come up often. A **desk** is where a group of tasks lives, with an agent that works on them. A **work item** is one agent's claim on a task. If the agent stops, its claim runs out after 30 minutes.

**An agent in the cloud must be able to reach your install over the internet.** If yours runs on `127.0.0.1`, the agent has to run on the same computer. Ours did: a small program received each wake-up and ran an open model, Qwen 3.8 27B, on that machine. We have not tested one long run by a cloud agent.

**Every wake uses your own Claude or Grok Build plan.** chytr adds no charge. Count the wakes, not the hours:

| What happens | Wakes of the chief of staff |
|---|---|
| Three heartbeats a day | 3 |
| Blocked tasks | 1 for each batch. Questions that come in close together share one |
| You answer one of its cards | Up to 2. The agent that asked is woken too |

A quiet day costs three wakes. A new install stops each agent at 20 a day.

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Register the agent and give it a desk

Open **Organization → Workforce → Agents** (`/settings/agents`). Under **Create runtime**, add the chief of staff:

| Field | Value |
|---|---|
| Name | `larkfield-chief` |
| Runtime | `Claude CCR`, for a Claude Code routine |
| Endpoint URL | The address of your agent's trigger |
| Bearer token | The token of that trigger |

Choose **Save runtime**. Use a separate agent for this. chytr refuses an answer from the agent that is blocked, so one agent cannot be both.

`larkfield-helper` and `larkfield-delivery` need a real address and token too. If you typed made-up ones in an earlier guide, choose **… → Edit** in their rows.

Now the desk. Open **Desks** (`/desks`), choose **List**, then **+ New project**. Name it `Chief of staff`, set **Status** to `Active` and choose **Create**.

### 2. Issue its key

Open **Organization → Administration → API Keys** (`/settings/keys`). Name the token `larkfield-chief`, untick the defaults and tick:

| Scope | Why |
|---|---|
| `tasks:read`, `tasks:write` | Read every task, and claim its own |
| `work:read`, `work:write` | See which agents are on, claim work and check in |
| `comments:read`, `comments:write` | Read and leave notes |
| `tasks:reassign` | Hand a stalled task to another agent |
| `agent_bus:write` | Confirm that it read your answer |

Leave `approvals:write` off. With it, the agent could approve close cards itself.

Give your two working agents `agent_bus:write` as well. When you answer a card or a task changes hands, chytr sends the agent a message. If the agent cannot confirm it, a new task called "Unacked message" lands on the chief of staff after 30 minutes.

### 3. Write its job description

chytr sends an agent the text you save on its pickup routine every time it wakes it. That makes the routine the right place for the job description.

Open **Routines** (`/settings/routines`) and choose **+ New routine**:

| Field | Value |
|---|---|
| Name | `desk-pickup-larkfield-chief` |
| Command | `/desk-pickup` |
| Trigger mode | `instant` |
| Primary runtime | `larkfield-chief` |
| Project | Type `Chief of staff` and pick it |
| Advanced… → Prompt | The text below |

```text
You are the chief of staff agent for Larkfield Studio. You keep tasks moving. You do
not do the tasks yourself.

Decide alone:
- Which agent does a task, when it has none or the one that had it stopped.
- A question that is already answered in the task, its comments or a finished task.
  Say where you found the answer.
- Small choices that are easy to change later: wording, order, layout, which photo.
  Pick one and say why. A draft is not published yet, so a choice inside a draft is
  yours.
- Cancelling a task, when a comment on it says the client no longer wants it. Cancel
  it even if the agent offers to do something else instead. That is a new task, for
  another day.
If this list covers it, decide it yourself. Do not ask to be safe.

Always ask the person:
- Money: prices, discounts, refunds.
- Promises to a client: dates, scope.
- Access: passwords, accounts, permissions.
- Sending or publishing something.
- Anything that cannot be undone.
- Anything that is not on the first list.

How to ask:
- Read the comments first. Never ask the same thing twice.
- Put one question on one card. The first sentence is the question. Then the choices
  and what you recommend, in five sentences or fewer.
- If two tasks wait for the same decision, ask once and name both.

When you are woken for a blocked task:
- Read the blocked task with task_get, and its comments with comment_list
  (related_type "task", related_id = its id).
- If the answer is not there, call task_list with status "done" and read the
  finished tasks about the same client, comments included, before you ask the
  person.
- If the question says that a review "has no runtime to claim it", the work is
  finished and waits for the person. Use "needs_joe" and say that. Do not use
  "unblocked": it starts the finished work again.
- After each check-in, call task_list with status "todo" and assignee_id = your own
  id. If another escalation is waiting, claim it with work_clock_in and task_pickup,
  and answer it too. Stop when there is none.
```

Change the two lists to fit your company. They are the part that matters. The first list is what you never want to be asked. The second is what you never want decided without you. `needs_joe` is only the name chytr uses for "a person must decide".

![The job description in the prompt of the pickup routine](/docs/guides/chief-of-staff-agent/job-description.png)

Choose **Create routine (disabled)**. Then choose **… → Enable** in its row. Make an instant routine for each working agent too, on the `Default` desk and with the prompt left empty.

### 4. Name it chief of staff and turn on wake-ups

Open **Escalations** (`/escalations`). Under **Chief of staff agent (CoS)**, pick `larkfield-chief` and choose **Save**.

![larkfield-chief chosen on the Escalations screen](/docs/guides/chief-of-staff-agent/chosen.png)

Go back to **Agents**. Set **Time zone** to yours and choose **Save**. Every schedule is read in it, and it is UTC until you change it. Then choose **Turn on agent wake-ups** and confirm.

![Agent wake-ups on, with a time zone and the wakes of each agent](/docs/guides/chief-of-staff-agent/wake-ups-on.png)

Test it before you go on. Create a small task for `larkfield-helper` and move it to **Todo**, as in [step 3 of the first guide](/docs/guides/connect-your-first-agent). **Last wake** should say "worked". chytr also waits for that first good wake before it sends any escalation.

### 5. Give it a heartbeat

A heartbeat is a task that chytr creates on a schedule and gives to the agent. An agent, or you with the `mcp` helper, creates the schedule. You start it.

**Do not make this schedule with + New routine on v0.1.9.** A `scheduled` routine made on that screen saves and turns on, but it fails each time it is due. You get a card, "Routine missed its run", that ends in `record "v_routine" has no field "id"`. The way below works.

First, make the agent the desk's default. In **Desks → List**, choose the row of the Chief of staff desk, anywhere except its name, to open the drawer. Choose **Edit desk**, set **Runtime binding** to `larkfield-chief` and choose **Save**. Copy the desk's id from under its name.

Next, issue a second key called `larkfield-setup` with a **TTL** (how long it works) of `1 hour` and three scopes: `routines:write`, `approvals:write` and `work:read`. It is for this step only, so the chief of staff never holds these scopes. Put it in `CHYTR_KEY` and ask for the id of `larkfield-chief`:

```bash
export CHYTR_KEY=paste-the-setup-key
mcp agent_setup_status '{}'
```

Create the schedule:

```bash
export DESK=paste-the-desk-id
export CHIEF=paste-the-id-of-larkfield-chief
mcp task_scheduled_create "{\"project_id\":\"$DESK\",\"title\":\"Chief of staff heartbeat\",\"schedule_cron\":\"0 8,12,16 * * 1-5\",\"scheduled_action\":\"spawn_occurrence\",\"assignee_type\":\"agent_runtime\",\"assignee_id\":\"$CHIEF\"}"
```

`0 8,12,16 * * 1-5` means 8:00, 12:00 and 16:00 on weekdays. That is enough for a small team, because a blocked agent does not wait for the heartbeat. The reply is long. Copy the first `id` in it, the one inside `task`.

Save the checklist as `heartbeat.txt`:

```text
This is your heartbeat. Look over every open task and get the stalled ones moving.
1. Call agent_setup_status. Note each agent's id, its name and whether it is enabled.
2. Call task_list once for each status: todo, doing, qa, review, stuck. Skip tasks that are assigned to you.
3. For each task left, call task_get, and comment_list with related_type "task" and related_id = its id. Find out why it is not moving.
4. A task in todo or doing is stalled when its open work item is "pending" and nobody has claimed it for 15 minutes, or when its agent is disabled. Call task_reassign to another enabled agent, not to yourself. In handoff_note, say what is done, what is left and why you moved it.
5. Leave a task alone when its work item is "claimed" or "running". Its agent is working.
6. A stuck task has an escalation, a task of its own that is assigned to you. If the escalation's work item is still "pending", nobody has answered it. Claim it with work_clock_in, read it, and answer it with work_item_checkin.
7. Tasks in review with a close card wait for the person. Count them. Do not chase.
8. A question that belongs to an escalation goes on that escalation's own card, with outcome "needs_joe". If you find anything else only the person can decide, call task_create once: title "Decisions for you", assignee_type "user", assignee_id = the owner_user_id of any task, and every question in the description. Then call task_request_promote with its id. If an open "Decisions for you" task exists already, add a comment to it instead.
9. Finish with work_item_checkin, outcome "submitted" and evidence {"no_pr": true, "summary": "..."}. The summary has one line for each task you moved, with the reason, and then what waits for the person. If nothing needed you, say so in one line.
```

Add it to the schedule, then ask for the start:

```bash
export SCHEDULE=paste-the-id
mcp task_scheduled_update "$(jq -n --arg id "$SCHEDULE" --rawfile text heartbeat.txt '{task_id: $id, description: $text}')"
mcp task_schedule_propose "{\"task_id\":\"$SCHEDULE\",\"reason\":\"Three looks a day at every open task, on weekdays.\"}"
```

An agent cannot start a schedule, so this puts a card in your **Inbox** (`/approvals`). Choose **Approve**.

![The card that starts the schedule, with its times and time zone](/docs/guides/chief-of-staff-agent/start-schedule.png)

The schedule now shows under **Routines** as `tasksched_` and a number. Its state says "unbound". That is normal for this kind, and it runs all the same.

### 6. Watch a heartbeat move a stalled task

We gave `larkfield-delivery` a task, "Write the captions for Brambleby Bakery's spring photos". It claimed the task at 6:36 and then we stopped it. Its claim ran out after 30 minutes. chytr woke it again twice and got no answer. The task sat in **Doing**, with nobody doing it.

At 8:00 the schedule fired. This is what the chief of staff did, in under three minutes:

1. It listed the agents and the open tasks.
2. It saw that the task's work item was `pending`, unclaimed for over an hour.
3. It called `task_reassign`, shortened here:

```bash
mcp task_reassign "{\"task_id\":\"$TASK\",\"assignee_type\":\"agent_runtime\",\"assignee_id\":\"$HELPER\",\"reason\":\"Stalled: work item pending and unclaimed for over an hour\",\"handoff_note\":\"Nothing is done yet, no captions posted. Please write the six captions, at most ten words each, and post them as one comment on this task.\"}"
```

The reassignment put the task back in **Todo** and woke `larkfield-helper`. Two minutes later the six captions were on the task. The note stays there too, so anyone can see why it changed hands. On v0.1.9 the note shows your name as its author, not the agent's.

![The note the chief of staff left when it moved the task](/docs/guides/chief-of-staff-agent/handoff-note.png)

Each heartbeat is itself a task on the Chief of staff desk. Its check-in holds the summary: what moved, why, and what waits for you.

### 7. Watch it answer blocked agents

An agent that cannot go on checks in as `blocked`, with one question:

```bash
mcp work_item_checkin "{\"work_item_id\":\"$WORK_ITEM\",\"outcome\":\"blocked\",\"note\":\"Which price should I offer for the twelve extra product photos?\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

```json
{"ok":true,"to":"stuck","from":"doing","kind":"build","next":{"action":"escalated"},"outcome":"blocked"}
```

(The real reply also carries ids.) The task moves to **Stuck**, and chytr opens an escalation: a small task of its own, assigned to the chief of staff. We gave `larkfield-helper` three tasks it could not finish. To try it, write a task that leaves out something the agent needs, such as a price, and add "If this is missing, check in blocked and ask":

![Three open escalations, each with the question the agent asked](/docs/guides/chief-of-staff-agent/open-escalations.png)

chytr wakes the chief of staff within about six minutes, or at once for a priority 1 task. One wake covered all three. It has three answers, and gave one of each:

| Question | Answer | What happened |
|---|---|---|
| Which photo do we use, the front desk or the waiting room? | `unblocked` | It chose the front desk, because a contact page is about reaching the practice. The agent wrote the caption. |
| Which price do we offer for the photos? | `needs_joe` | It asked us. A card arrived in the Inbox. |
| The client dropped the evening hours. Do I still write the page? | `cancel` | It cancelled the task. The reason is a comment on it. |

**It answers.** The note becomes a comment, the task goes back to **Todo** and its agent is woken:

```bash
mcp work_item_checkin "{\"work_item_id\":\"$ESCALATION_ITEM\",\"outcome\":\"unblocked\",\"note\":\"Use the front desk photo. A contact page is about reaching the practice, and the front desk is where people arrive.\",\"actor_runtime_id\":\"$CHIEF\"}"
```

```json
{"ok":true,"to":"done","from":"doing","kind":"cos-escalation","next":{"action":"parent_released","parent_status":"todo"},"outcome":"unblocked"}
```

**It asks you.** The outcome is `needs_joe` and the note is the question. Open **Inbox**. The card carries the question and what the chief of staff recommends. Type your answer in the note and choose **Approve**.

![The card with the price question, a recommendation and our answer](/docs/guides/chief-of-staff-agent/needs-you.png)

Always write the answer in the note. **Approve** on its own tells the agent yes, but not which price. This card also expected the agent to send the reply, so our answer said not to.

Your answer goes to the chief of staff and to the agent that asked. When that agent confirms it, the escalation closes, the task goes back to **Todo** and the agent finishes it. Ours took 13 minutes, most of it waiting for the model on our one computer.

**It cancels.** The outcome is `cancel` and the note is the reason. The task and its escalation close together.

![The cancelled task with the reason in its activity](/docs/guides/chief-of-staff-agent/cancelled.png)

### 8. Tune the two lists

Read its answers for the first week. When it asks something it could have decided, say so on the card, then change the job description. We had to:

- It asked us which of two photos to use. We answered "You can decide things like this yourself", and added "Pick one and say why". The next time it chose, and quoted our answer.
- It asked whether to cancel a page the client had dropped, because the agent had offered to write another one. We added "Cancel it even if the agent offers to do something else instead".

## When a step is rejected or stuck

### The chief of staff is switched off

If you choose **Disable** in its row, escalations still open but nobody is woken for them. No card tells you. Look here:

- **Agents** says "No chief of staff agent is set", even though one is chosen.
- **Escalations** lists the open questions, and their **Age** grows.
- **Home** counts the tasks in Stuck.

To answer one yourself, choose **Resolve…** on the Escalations screen. After you enable the agent again, open **Escalations** and choose **Save**. That restarts its wakes. Without it, escalations wait until some other agent is woken.

### It reached its daily wake limit

You get one notification, and new work for it waits. That includes the heartbeat.

![The notification that the daily wake limit is reached](/docs/guides/chief-of-staff-agent/wake-limit.png)

It is woken again after midnight in your time zone, or within a minute after you raise the limit. Set a limit for one agent in its row under **Wakes today**.

### It was woken but never answered

If the wake call fails three times, a card says that the agent could not be woken. If the call works and the agent then does nothing, chytr sends **no card** and does not wake it again for that question. The task stays in **Stuck**.

The heartbeat is the safety net. We let the agent ignore a wake, and the next heartbeat found the open question and answered it (part 6 of the checklist). If the heartbeats stop as well, the sign is a missing "Chief of staff heartbeat" task in **Done**.

### Finished work turns Stuck while it waits for you

This happens on v0.1.9 when a task has **Human approval to close** and no reviewer. If you do not close it, chytr moves it from **Review** to **Stuck** after 10 to 20 minutes. The question on the escalation says the review "has no runtime to claim it". Nothing is wrong with the work.

The close card is now under **Waiting** in the Inbox. Open it, choose **Close task**, then **Approve anyway**. The job description tells the chief of staff not to answer `unblocked` here, because that makes the agent do the finished work again. To avoid it, name a reviewer on the task, as in [Have one agent check another's work](/docs/guides/one-agent-checks-another).

### Another agent tries to answer

Only the chief of staff can close an escalation. Any other agent gets this, and nothing changes:

```json
{"ok":false,"kind":"cos-escalation","error":"verdict_refused","detail":"only the CoS checks in an escalation ticket (unblocked / needs_joe / cancel), and never the blocked task's own assignee; nothing changed","outcome":"unblocked"}
```

You can always answer yourself, with **Resolve…**.

### The start card ends in `route_not_ok`

The desk has no default agent. Set **Runtime binding** on the desk (step 5) and choose **Approve** again.

### A check-in is refused with `pr_gate_blocked`

The task was not marked as non-code work. Run the `task_update` call from [step 4 of the first guide](/docs/guides/connect-your-first-agent) on it. The heartbeat's own tasks do not need it.

## Finished result

- The stalled captions are written. The heartbeat found the task and gave it to an agent that was working.
- The photo caption is done: "Our front desk welcomes you to Quillfeather Dental." Nobody asked us which photo.
- The reply to Tumbledown Cycles has our price in it and is still a draft, as we asked.
- The evening hours page is cancelled, with the reason on the task.

![The finished price task, with our price in the draft reply](/docs/guides/chief-of-staff-agent/finished.png)

We made one decision, about money, and closed the finished tasks. The chief of staff made the rest, and each one is written on the task it belongs to.

To plan work that depends on other work, see [Chaining tasks](/docs/guides/chaining-tasks). To have work tested and reviewed before it reaches you, see [Have one agent check another's work](/docs/guides/one-agent-checks-another).

## Features used

- [Connecting agents](/docs/features/agents): the agent, wake-ups and limits.
- [Escalations](/docs/features/escalations): choosing the chief of staff agent, and how a question gets its answer.
- [Routines](/docs/features/routines): the pickup routine and the schedule.
- [Tasks](/docs/features/tasks): the board, Stuck and reassigning.
- [Work items](/docs/features/work-items): the claim that runs out when an agent stops.
- [Approvals](/docs/features/approvals): the start card and the question card.
- [Desks](/docs/features/desks): the Chief of staff desk and its default agent.
- [API keys](/docs/features/api-keys): one key for the agent and a short-lived one for setup.
- [MCP tools](/docs/reference/mcp-tools): `agent_setup_status`, `task_list`, `task_get`, `comment_list`, `task_reassign`, `work_clock_in`, `task_pickup`, `work_item_checkin`, `task_create`, `task_request_promote`, `task_scheduled_create`, `task_scheduled_update`, `task_schedule_propose`.
