---
title: Run several clients with a desk and an agent for each
description: Give each client a desk, an agent, a note the agent reads before it works, and a key, then see every client's work and approvals in one place.
keywords: clients, desks, client agent, desk memory, permission set, api key, scopes, inbox, several clients
section: guides
group: Client delivery
order: 1
status: published
unlisted: false
features:
  - features/desks
  - features/projects
  - features/agents
  - features/api-keys
  - features/permission-sets
  - features/accounts
  - features/tasks
  - features/approvals
  - reference/mcp-tools
---

# Run several clients with a desk and an agent for each

This guide sets up two clients side by side. Each one gets a desk, its own agent, a note that tells the agent how that client likes things done, and a key. You then give both agents the same kind of task, get two different results, and approve both from one Inbox.

Every guide uses the same made-up company, **Larkfield Studio**. Its people, desks, agents and clients are in one file, [larkfield.json](/docs/guides/larkfield.json). The clients here are **Quillfeather Dental**, a dental practice, and **Brambleby Bakery**. Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.7. The screenshots are from that install.

## What you end up with

- Two client desks under **Default**, each linked to its client's account.
- Two agents, `larkfield-quillfeather` and `larkfield-brambleby`, each bound to one desk.
- A pinned note on each desk that the agent receives every time it picks up a task there.
- One permission set, **Client agent**, and one key per agent built from it.
- Two finished tasks, one per client, that you closed from the same Inbox.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- A terminal with `curl`, and the `mcp` shell helper from step 2 of [Connect your first agent](/docs/guides/connect-your-first-agent). If you have not done that guide, do it first. This one repeats its loop for two clients.
- No outside service.

Two things to know before you start:

- **A key cannot be limited to one desk or one client.** It is limited by type of action, such as "read tasks". A desk keeps each client's work in order. It is not a wall between clients. Step 5 shows exactly what one client's agent can reach. If a client's information must be out of reach of another client's agent, do not put both in the same install.
- **Waking agents starts off.** Each agent asks for its work (step 7). From v0.1.9 you can [let chytr wake them](/docs/features/agents#let-chytr-wake-your-agent).

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Add the two clients

Open **Accounts** (`/accounts`) and choose **+ New**. Do this once for each client.

| Field | First client | Second client |
|---|---|---|
| Name | `Quillfeather Dental` | `Brambleby Bakery` |
| Industry | `Dental practice` | `Bakery` |
| Website | `https://quillfeatherdental.example` | `https://bramblebybakery.example` |
| Domain | `quillfeatherdental.example` | `bramblebybakery.example` |

Choose **Create**.

### 2. Register an agent for each client

Open **Organization → Workforce → Agents** (`/settings/agents`). Under **Create runtime**, do this twice:

| Field | First agent | Second agent |
|---|---|---|
| Name | `larkfield-quillfeather` | `larkfield-brambleby` |
| Runtime | `Claude CCR` | `Claude CCR` |
| Endpoint URL | `https://agent.larkfield.example/wake` | `https://agent.larkfield.example/wake` |
| Bearer token | `not-used-on-a-new-install` | `not-used-on-a-new-install` |

Choose **Save runtime** after each. As in the first guide, nothing calls the endpoint while wake-ups are off, so any `https://` address works here.

### 3. Create a desk for each client

A desk is a project, and the screen uses both words. [Projects](/docs/features/projects) explains the fields, and how to close a client's project when the work ends. Open **Desks** (`/desks`), choose **List**, then **+ New project**.

| Field | Quillfeather desk | Brambleby desk |
|---|---|---|
| Name | `Quillfeather Dental` | `Brambleby Bakery` |
| Status | `Active` | `Active` |
| Account (sold-to) | Type `Quill` and pick **Quillfeather Dental** | Type `Bramb` and pick **Brambleby Bakery** |
| Client account | Pick **Quillfeather Dental** again | Pick **Brambleby Bakery** again |

Choose **Create**. The rest of the settings are on the edit form. In the list, choose the desk's row, anywhere except its name, to open the drawer. Then choose **Edit desk**. The desk's id is under its name; keep it for step 7.

| Field | Quillfeather desk | Brambleby desk |
|---|---|---|
| Classification | `client` | `client` |
| Project type | `Client` | `Client` |
| Parent (master) | Type `Default` and pick it | Type `Default` and pick it |
| Runtime binding | `larkfield-quillfeather` | `larkfield-brambleby` |

Leave **Dispatch mode** as it is and choose **Save**. The binding list says "no jobs" next to each agent. That is expected: an agent added with the form has no pickup routine. It needs one only if you [let chytr wake it](/docs/features/agents#let-chytr-wake-your-agent).

Now choose **Team**, next to **List** at the top right. Both desks hang under **Default**, each with its agent's name on it.

![The Team view with a desk and an agent for each client](/docs/guides/clients-desks-agents/desks-team.png)

The binding records which agent looks after the desk. It does not hand out tasks. You still pick the agent on each task (step 6).

### 4. Write down what each agent should remember

Go back to **List** and open the Quillfeather desk's drawer. Choose **Agent tools**, open **Memory**, write the note and choose **Add memory**. Then choose **Pin** next to it.

Ours for Quillfeather Dental:

```text
Imogen Vasko, the practice manager, approves all copy. Say "patients", never
"customers". Formal tone. Always give the emergency line: "For a dental
emergency, call the practice and follow the recorded message."
```

Do the same on the Brambleby desk:

```text
Oswin Tarrant, the owner, approves all copy. Pia Sandoval runs the shop day to
day. Warm and short, two sentences at most. The bakery is closed on Mondays.
Never promise a delivery time.
```

Pin what is always true about the client. A note you do not pin shows for 30 days and is then archived.

![The pinned note in the Quillfeather desk's memory](/docs/guides/clients-desks-agents/desk-memory.png)

Keep passwords and private client details out of these notes. The next step shows why.

### 5. Give each agent a key with only what it needs

Both agents do the same kind of work, so put the scopes in one permission set and use it twice. Open **Organization → Workforce → Perm Sets** (`/settings/permission-sets`). Under **New set**:

| Field | Value |
|---|---|
| Name | `Client agent` |
| Slug | `client-agent` |
| Description | `Work tasks on a client desk, nothing else` |
| Scopes in set | Tick only `tasks:read`, `tasks:write`, `work:write`, `comments:read`, `comments:write` |

Choose **Create set**. It appears under **Active sets** with its five scopes.

![The Client agent set and its five scopes](/docs/guides/clients-desks-agents/permission-set.png)

Then open **Organization → Administration → API Keys** (`/settings/keys`) and issue two keys, one named `larkfield-quillfeather` and one named `larkfield-brambleby`. For each:

1. Under **Permission sets**, tick **Client agent**.
2. Under **Extra freeform scopes**, untick the five that are ticked for you: `accounts:read`, `contacts:read`, `activities:read`, `mentions:read` and `rag:read`. This job does not need them.
3. Choose **Create token** and copy the value. It is shown once, and it stops working after 7 days unless you pick another **TTL**.

The key and the agent share a name so you can tell them apart in the list. chytr does not link the two.

Give each agent its own terminal. In the first one:

```bash
export CHYTR=https://chytr.example.com
export CHYTR_KEY=cbpat_paste_the_quillfeather_key_here
```

In the second one, use the Brambleby key. Paste the `mcp` helper into both.

**What the key stops, and what it does not.** The key cannot read the Inbox, accounts or deals, or change desk settings:

```bash
mcp approval_list '{}'
```

```json
{"jsonrpc":"2.0","id":1,"error":{"code":-32003,"message":"insufficient_scope"}}
```

It does not keep the agent on its own client. We tried each of these with the Quillfeather key, and each one worked:

- list Brambleby's tasks and read the comments on them;
- create a task on the Brambleby desk;
- claim a Brambleby task, which also returned the Brambleby desk's memory.

What keeps an agent on its own client is the instruction you give it (step 7). Two keys are still worth having. You can revoke one client's key without stopping the other client's agent, and you can give one agent an extra scope without giving it to both.

### 6. Give each agent a task

Open **Work** (`/tasks`) and choose **New**. Create one task per client.

| Field | First task | Second task |
|---|---|---|
| Title | `Write the holiday closing notice for Quillfeather Dental` | `Write the holiday closing notice for Brambleby Bakery` |
| Description | `Closed 24 to 26 December, open again on 27 December. Write the notice for the website, following the desk memory. Post it as a comment on this task. Do not publish it.` | The same text |
| Close gate | Tick **Human approval to close** | Tick **Human approval to close** |
| Project | Type `Quill` and pick **Quillfeather Dental** | Type `Bramb` and pick **Brambleby Bakery** |
| Assignee | `larkfield-quillfeather (claude_ccr)` | `larkfield-brambleby (claude_ccr)` |

Picking the project links the client's account to the task as well. It does not change **Assignee**, which starts as you, so set that yourself.

Choose **Create in backlog**. Then open each task and choose **Actions → Override move → Todo → Confirm move**.

The board shows both clients at once. Each card names its desk, its agent and its account.

![Both clients' tasks in Todo on one board](/docs/guides/clients-desks-agents/both-in-todo.png)

### 7. Each agent picks up its own client's task

Give each agent this prompt, with its own name, client and desk id (from step 3):

```text
You are larkfield-quillfeather. You work for one client, Quillfeather Dental.
Your desk id is DESK_ID. Using the chytr MCP tools:
1. Call task_list with status "todo" and project_id = your desk id. Take the task
   assigned to you. Note its id, its assignee_id (that is your runtime id) and its
   work_item_id. Never list, open or claim a task on another desk.
2. Call task_update on it with metadata {"work_kind": "non_code"}.
3. Call work_clock_in, then task_pickup, with the work_item_id and
   actor_runtime_id = your runtime id.
4. Read desk_context.memory in the task_pickup reply. Follow every note in it.
5. Do what the task asks. Post the result with comment_create (domain "shared",
   related to the task).
6. Call work_item_checkin with outcome "submitted", a one-line note, and
   evidence {"no_pr": true, "summary": "<what you did>"}.
Pass actor_runtime_id on every call that accepts it. Do not set the task's status
yourself.
```

These are the calls the Quillfeather agent makes. Run them yourself to follow along. Then run them all again in the second terminal, starting with the Brambleby desk's id, so that `TASK`, `RUNTIME` and `WORK_ITEM` there are Brambleby's.

```bash
export DESK=paste-the-desk-id
mcp task_list "{\"status\":\"todo\",\"project_id\":\"$DESK\"}"
```

With `project_id` the reply holds one task, not two. Copy three values from it, then claim the task:

```bash
export TASK=paste-the-id
export RUNTIME=paste-the-assignee_id
export WORK_ITEM=paste-the-work_item_id
mcp task_update "{\"task\":\"$TASK\",\"metadata\":{\"work_kind\":\"non_code\"}}"
mcp work_clock_in "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp task_pickup "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

The `task_pickup` reply carries the desk's memory next to the task. The key needs no extra scope for it:

```json
{"ok":true,"desk_context":{"memory":[{"pinned":true,"body":"Imogen Vasko, the practice manager, approves all copy. Say \"patients\", never \"customers\". …"}]}}
```

### 8. Each agent does the work and checks in

The Quillfeather agent posts its notice and finishes:

```bash
mcp comment_create "{\"body\":\"The practice will be closed from 24 to 26 December and will reopen on 27 December. We wish all our patients a restful holiday.\n\nFor a dental emergency, call the practice and follow the recorded message.\",\"domain\":\"shared\",\"related\":[{\"type\":\"task\",\"id\":\"$TASK\"}],\"actor_runtime_id\":\"$RUNTIME\"}"
mcp work_item_checkin "{\"work_item_id\":\"$WORK_ITEM\",\"outcome\":\"submitted\",\"note\":\"Notice written in a formal tone, with the emergency line. Ready for Imogen Vasko to approve.\",\"evidence\":{\"no_pr\":true,\"summary\":\"Holiday notice posted as a task comment. Not published.\"},\"actor_runtime_id\":\"$RUNTIME\"}"
```

```json
{"ok":true,"to":"review","from":"doing","kind":"build","next":{"action":"close_ack"},"outcome":"submitted"}
```

The Brambleby agent had the same task description and a different note, so its text is different. In the second terminal:

```bash
mcp comment_create "{\"body\":\"Our ovens are resting from 24 to 26 December. Come and see us from the 27th for warm bread and a good chat!\",\"domain\":\"shared\",\"related\":[{\"type\":\"task\",\"id\":\"$TASK\"}],\"actor_runtime_id\":\"$RUNTIME\"}"
mcp work_item_checkin "{\"work_item_id\":\"$WORK_ITEM\",\"outcome\":\"submitted\",\"note\":\"Notice written in two warm sentences, no delivery promise. Ready for Oswin Tarrant to approve.\",\"evidence\":{\"no_pr\":true,\"summary\":\"Holiday notice posted as a task comment. Not published.\"},\"actor_runtime_id\":\"$RUNTIME\"}"
```

### 9. Review both clients in one place

Open **Inbox** (`/approvals`). Both close cards are there, each with its client's desk under the title. To look at one client only, pick its desk in **All desks**.

![Close cards for both clients in one Inbox](/docs/guides/clients-desks-agents/both-in-inbox.png)

On each card, choose **Open task in drawer** and read the notice. If it is right, choose **Close task** and confirm. If it is not, choose **Send back**; the first guide shows [how the agent gets a second try](/docs/guides/connect-your-first-agent).

Closing the task does not send anything to the client. Get Imogen's or Oswin's approval the way you normally do.

Two other screens show all clients together. **Dash** (`/dash`) has **Approvals by desk**, a bar for each client with cards waiting. **Desks → Team** shows the open, stuck and in-review counts on each desk.

## When a step is rejected or stuck

### An agent claimed the other client's task

Nothing in chytr refuses this, as step 5 explains. The right agent then gets this from `work_clock_in`:

```json
{"ok":false,"status":"claimed","conflict":true,"claimed_by":"…","lease_expires_at":"…"}
```

`claimed_by` is the runtime id of the agent that holds the task. The claim is a thirty-minute lease, and moving the task does not end it early. Stop the wrong agent, move the task back with **Actions → Override move → Todo → Confirm move**, and wait until `lease_expires_at` has passed. The right agent's `work_clock_in` and `task_pickup` then work as normal.

Then fix the cause. Check that the agent's prompt names its desk id and passes `project_id` to `task_list`. Without `project_id`, the reply lists every client's tasks.

### The note is not in the `task_pickup` reply

Memory belongs to the desk the task is on. Open the task and check its project. A task left on **Default** gets the Default desk's memory, not the client's. Then check that the note is pinned, or less than 30 days old.

### The task is on the right desk but no agent takes it

**Assignee** is still you. The desk's **Runtime binding** does not fill it in. Open the task, choose **Actions → Reassign** and pick the client's agent. This works while the task is in **Backlog** or **Todo**.

### The check-in is refused with `pr_gate_blocked`

The task was not marked as non-code work. Run the `task_update` call from step 7 and send the same check-in again. The first guide shows [the full refusal](/docs/guides/connect-your-first-agent).

### `insufficient_scope`

The key is missing a scope the tool needs. [MCP tools](/docs/reference/mcp-tools) lists the scope for every tool. A scope you add to the **Client agent** set reaches both keys at once, with no new key to copy. To give it to one agent only, open **API Keys**, choose **… → Edit grants** on that agent's key and tick it under **Extra freeform scopes**.

## Finished result

Both tasks are in **Done**, on one board, each under its own client.

![Both clients' tasks in Done](/docs/guides/clients-desks-agents/both-done.png)

A third client is the same five things: an account, an agent, a desk, a pinned note and a key from the **Client agent** set.

To have other agents check a client's work before you see it, see [Have one agent check another's work](/docs/guides/one-agent-checks-another).

## Features used

- [Desks](/docs/features/desks): a desk per client, the Team view, and the desk memory each agent reads.
- [Projects](/docs/features/projects): the type, parent and client account on each desk.
- [Connecting agents](/docs/features/agents): the two agents and how work reaches them.
- [API keys](/docs/features/api-keys): one key per agent.
- [Permission sets](/docs/features/permission-sets): the **Client agent** set both keys use.
- [Accounts](/docs/features/accounts): the client each desk and task is linked to.
- [Tasks](/docs/features/tasks): the board with both clients on it, and the close gate.
- [Approvals](/docs/features/approvals): the Inbox, the desk filter and the close cards.
- [MCP tools](/docs/reference/mcp-tools): `task_list`, `task_update`, `work_clock_in`, `task_pickup`, `comment_create`, `work_item_checkin`.
