---
title: Chaining tasks
description: Project management with dependent tasks. Link tasks so each one waits for the one before, approve the chain once, and close your way through it.
keywords: project management, dependencies, dependent tasks, chain, task_dependency_set, waiting on, blocked, predecessor, successor, merge check
section: guides
group: Operations
order: 1
status: published
unlisted: false
features:
  - features/tasks
  - features/approvals
  - features/work-items
  - features/comments
  - features/workflows
  - features/agents
  - reference/mcp-tools
---

# Chaining tasks

This guide breaks a small client project into five tasks and links them, so each one waits for the work it needs. An agent creates the tasks and the links. You approve the whole chain once. The first task starts, and each time you close a task, the next one moves to **Todo**.

Every guide uses the same made-up company, **Larkfield Studio**. Its people, desks, agents and clients are in one file, [larkfield.json](/docs/guides/larkfield.json). The project here is a website rebuild for **Tumbledown Cycles**. Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.7. The screenshots are from that install.

## What you end up with

- Five linked tasks: a site plan, then the page copy and the photos, then a layout that waits for both, then a launch checklist.
- One approval that covers all five.
- All five in **Done**, worked in the right order, with a close decision from you on each.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- The agent `larkfield-helper`, its key and the `mcp` shell helper from [Connect your first agent](/docs/guides/connect-your-first-agent). If you have not done that guide, do it first. The same key works here with no extra scope.
- No outside service.

**Waking agents starts off.** When a task is closed, the next one moves to Todo by itself, but until you turn wake-ups on, nothing calls its agent. The agent has to check for work (step 6). From v0.1.9 you can [let chytr wake it](/docs/features/agents#let-chytr-wake-your-agent): in our test, closing one task woke the agent of the next.

**You ask an agent to set the links.** The screens show what a task is waiting for. No screen adds, changes or removes a link.

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Plan the order

Write down each task and what it has to wait for. Ours:

| Task | Waits for |
|---|---|
| Write the site plan | Nothing |
| Write the page copy | The site plan |
| Choose the photos | The site plan |
| Lay out the home page | The page copy **and** the photos |
| Prepare the launch checklist | The layout |

Only link a task to work it really needs. The copy and the photos do not need each other, so they can run at the same time.

If your agent speaks MCP, give it this prompt and go to step 5. It makes the calls in steps 2 to 4.

```text
You are larkfield-helper. Using the chytr MCP tools, set up this project for
Tumbledown Cycles:
  A. Write the site plan
  B. Write the page copy (waits for A)
  C. Choose the photos (waits for A)
  D. Lay out the home page (waits for B and C)
  E. Prepare the launch checklist (waits for D)
1. Call task_list with status "done". The assignee_id on the task you finished
   before is your runtime id.
2. Call task_create for each one, assigned to you, with human_approval_to_close
   true. Then call task_update on each with metadata {"work_kind": "non_code"}.
   Do not make them subtasks.
3. Call task_dependency_set for each link. "successor" is the task that waits.
   "predecessor" is the task it waits for.
4. Call task_request_promote once, with all five ids in task_ids.
Pass actor_runtime_id on every call that accepts it. Do not start any task.
```

### 2. Create the tasks

The rest of steps 2 to 4 is the same work by hand. Set `CHYTR` and `CHYTR_KEY` and paste the `mcp` helper, as in the first guide. The agent needs its own runtime id. It is the `assignee_id` on the task it finished in that guide:

```bash
mcp task_list '{"status":"done"}'
export RUNTIME=paste-the-assignee_id
```

This helper creates one task, assigned to the agent, that only you can close:

```bash
add_task() {
  mcp task_create "{\"title\":\"$1\",\"description\":\"$2\",\"assignee_type\":\"agent_runtime\",\"assignee_id\":\"$RUNTIME\",\"human_approval_to_close\":true,\"actor_runtime_id\":\"$RUNTIME\"}"
}
```

```bash
add_task "Write the site plan" "Tumbledown Cycles rebuild. List each page and its purpose. Post the result as a comment."
add_task "Write the page copy" "Tumbledown Cycles rebuild. A headline, two sentences and a button label. Post the result as a comment."
add_task "Choose the photos" "Tumbledown Cycles rebuild. Pick three from the shop folder. Post the result as a comment."
add_task "Lay out the home page" "Tumbledown Cycles rebuild. Say what goes where, top to bottom. Post the result as a comment."
add_task "Prepare the launch checklist" "Tumbledown Cycles rebuild. Everything to test before going live. Post the result as a comment."
```

Each reply holds the new task. Copy its `id`, not its short id:

```bash
export PLAN=paste-the-id
export COPY=paste-the-id
export PHOTOS=paste-the-id
export LAYOUT=paste-the-id
export CHECKLIST=paste-the-id
```

A warning about a missing due date is only a reminder. Then mark all five as non-code work, as in the first guide:

```bash
for T in "$PLAN" "$COPY" "$PHOTOS" "$LAYOUT" "$CHECKLIST"; do
  mcp task_update "{\"task\":\"$T\",\"metadata\":{\"work_kind\":\"non_code\"},\"actor_runtime_id\":\"$RUNTIME\"}"
done
```

### 3. Link them

One call makes one link:

| Field | Value |
|---|---|
| `successor` | The task that waits |
| `predecessor` | The task it waits for |

```bash
wait_for() {
  mcp task_dependency_set "{\"successor\":\"$1\",\"predecessor\":\"$2\",\"actor_runtime_id\":\"$RUNTIME\"}"
}
wait_for "$COPY" "$PLAN"
wait_for "$PHOTOS" "$PLAN"
wait_for "$LAYOUT" "$COPY"
wait_for "$LAYOUT" "$PHOTOS"
wait_for "$CHECKLIST" "$LAYOUT"
```

The layout has two links, one for each task it waits for. Each reply shows the link and its two settings:

```json
{"ok":true,"dependency":{"kind":"blocks","successor_id":"…","predecessor_id":"…","require_predecessor_done":true,"require_predecessor_merged":true}}
```

Both settings are on unless you say otherwise. The first means the earlier task must be done. The second is the merge check: if the earlier task has a pull request, it must be merged too. None of these tasks has one, so the check passes by itself. "When a step is rejected or stuck" says when to turn it off.

Check the links on one task, in both directions:

```bash
mcp task_dependency_list "{\"task\":\"$LAYOUT\"}"
```

The reply lists the copy and the photos under `predecessors`, and the checklist under `successors`.

### 4. Ask for one approval

```bash
mcp task_request_promote "{\"task_ids\":[\"$PLAN\",\"$COPY\",\"$PHOTOS\",\"$LAYOUT\",\"$CHECKLIST\"],\"note\":\"Five tasks for the Tumbledown Cycles rebuild, linked in order.\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

Put every task in the one call. A task you leave out is not approved, and the chain stops there to ask you.

### 5. Approve the chain

Open **Inbox** (`/approvals`). One **Start task** card covers all five tasks. **Kicks off** shows what your approval does: which task starts now, and what each of the others waits for.

![One start card for the whole chain](/docs/guides/chaining-tasks/chain-start-card.png)

The card has a warning that `larkfield-helper` cannot run. It means chytr has no pickup routine to wake this agent with. The steps here do not need one, so approve anyway.

| Button | What it does |
|---|---|
| **Start task** | Approves every task on the card. The first one moves to Todo. |
| **Cancel task** | Cancels every task on the card, not only the first. |
| **Keep in backlog** | Removes the card. All five stay in Backlog, not approved. |

Choose **Start task**. Then open **Work** (`/tasks`) and click the **Backlog** column to unfold it. The site plan is in **Todo**. The other four are still in **Backlog**, each marked **Approved — waiting on predecessors**. You do not have to approve them again.

![The first task in Todo and four approved tasks waiting in Backlog](/docs/guides/chaining-tasks/chain-approved.png)

### 6. The agent works the first task

Give the agent this prompt each time there is work for it:

```text
You are larkfield-helper. Using the chytr MCP tools:
1. Call task_list with status "todo". Take one task assigned to you. Note its id,
   its assignee_id (that is your runtime id) and its work_item_id.
2. Call work_clock_in, then task_pickup, with the work_item_id and
   actor_runtime_id = your runtime id.
3. Call task_dependency_list on the task. For each predecessor, call comment_list
   (related_type "task", related_id = its task_id) and read the result.
4. Do what the task asks. Post the result with comment_create (domain "shared",
   related to the task).
5. Call work_item_checkin with outcome "submitted", a one-line note, and
   evidence {"no_pr": true, "summary": "<what you did>"}.
Pass actor_runtime_id on every call that writes. Do not set the task's status
yourself.
```

Part 3 matters. A link passes on the order, not the work. The agent has to go and read what the earlier task produced.

These are the calls for the site plan. Run them yourself to follow along:

```bash
mcp task_list '{"status":"todo"}'
export TASK=paste-the-id
export WORK_ITEM=paste-the-work_item_id
mcp work_clock_in "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp task_pickup "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp comment_create "{\"body\":\"Three pages. Home: what the shop does and how to book a repair. Repairs: prices and turnaround. Visit: address, hours, map.\",\"domain\":\"shared\",\"related\":[{\"type\":\"task\",\"id\":\"$TASK\"}],\"actor_runtime_id\":\"$RUNTIME\"}"
mcp work_item_checkin "{\"work_item_id\":\"$WORK_ITEM\",\"outcome\":\"submitted\",\"note\":\"Site plan posted as a comment on the task.\",\"evidence\":{\"no_pr\":true,\"summary\":\"Site plan posted as a comment on the task.\"},\"actor_runtime_id\":\"$RUNTIME\"}"
```

### 7. Close it, and the next two start

Open **Inbox**. The close card for the site plan now has a **Kicks off** list too. It names the tasks that start when you close this one.

![The close card says closing starts two tasks](/docs/guides/chaining-tasks/close-starts-two.png)

Choose **Open task in drawer** and read the plan. If it is right, choose **Close task** and confirm. The page copy and the photos both move to **Todo** at once, because both were waiting only for the plan.

![The page copy and the photos in Todo](/docs/guides/chaining-tasks/two-in-todo.png)

### 8. Close both halves of the pair

Repeat step 6 for the page copy. Before it writes, the agent reads the plan:

```bash
mcp task_dependency_list "{\"task\":\"$COPY\"}"
mcp comment_list "{\"related_type\":\"task\",\"related_id\":\"$PLAN\"}"
```

When it checks in, look at the close card. This time closing starts nothing. The layout is **still waiting on** the photos.

![The close card says the layout is still waiting on another task](/docs/guides/chaining-tasks/close-still-waiting.png)

Choose **Close task**. The layout stays in Backlog. Now repeat step 6 for the photos and close that task. Its card says **Starts now: … Lay out the home page**, and the layout moves to Todo.

It does not matter which of the two you close first. The layout starts when the last one is done.

### 9. Finish the chain

Repeat step 6 for the layout and close it. The launch checklist moves to Todo. Repeat once more, and close the last one. Its card has no **Kicks off** list, because nothing is waiting for it.

## When a step is rejected or stuck

To see every waiting task, open **Work**, choose **Blocked** and unfold **Backlog**.

### You close a task and the next one asks for approval

The next task was not on the start card you approved, so chytr does not start it. It stays in Backlog, and a new card arrives in the Inbox with the note "Predecessor finished — approve to start this task." Choose **Start task** on it. The close card warns you first, with **Needs your promote** in its **Kicks off** list.

**Subtasks are different.** For a subtask, approval of its parent counts too. From v0.1.9, when the earlier task closes, a waiting subtask moves to Todo only if a person approved the subtask, its parent, or a task above the parent. Otherwise it stays in Backlog and a start card arrives in the Inbox. An agent can add a subtask under a parent you already approved, and that subtask starts without a card. If you want to approve every task yourself, do not make the tasks in a chain subtasks of another task.

### You cancel a task in the middle

The tasks behind it wait for good. Cancelled is not done, and nothing restarts them. Moving one to Todo by hand does not work either: chytr puts it back in Backlog, and the orange line now names the task it is waiting for.

"Schedule the send" in this screenshot comes from a separate test, not from the five tasks above. It shows the same thing: a Backlog task waiting on a cancelled one.

![A task in Backlog that waits on a cancelled task](/docs/guides/chaining-tasks/waiting-on-cancelled.png)

1. Ask the agent to remove the link to the cancelled task:

   ```bash
   mcp task_dependency_remove "{\"successor\":\"$CHECKLIST\",\"predecessor\":\"$LAYOUT\",\"actor_runtime_id\":\"$RUNTIME\"}"
   ```

2. If the task should wait for something else instead, ask the agent to link it to that.
3. If it has nothing left to wait for, move it yourself. Open the task and choose **Actions → Override move → Todo → Confirm move**. Removing the link does not start it.

### You choose Cancel task on the start card

Every task on the card is cancelled. In our run the screen also showed an error saying the approval "was no longer pending". The tasks were cancelled all the same. To stop only one task, choose **Keep in backlog** and ask the agent to send a new card without it.

### You send a task back

**Send back** on a close card returns that one task to **Doing**. The tasks behind it keep waiting, still approved. The first guide shows [how the agent gets a second try](/docs/guides/connect-your-first-agent). When you close the task, the chain carries on.

### The earlier task is done but the next one did not start

First check that every task it waits for is in **Done**. If they are, the cause is the merge check. The earlier task has a pull request that chytr has not recorded as merged.

chytr looks once, when the earlier task becomes done. If the merge is recorded after that, nothing looks again and the next task stays parked. Move it yourself with **Actions → Override move → Todo → Confirm move**. If the merge is still not recorded, chytr puts the task back in Backlog and the orange line names the task it is waiting for.

We tested this with a made-up pull request record on the install, not with a real merge on GitHub.

Turn the merge check off when the next task does not need the merged code, such as a note to the client. Set the link again with the check off:

```bash
mcp task_dependency_set "{\"successor\":\"$CHECKLIST\",\"predecessor\":\"$LAYOUT\",\"require_predecessor_merged\":false,\"actor_runtime_id\":\"$RUNTIME\"}"
```

If the earlier task is already done, you still have to move the next one yourself. Leave the check on when the next task builds on the code.

### `cycle rejected`

The link would make a loop, so that every task in it waits for another. We tried to make the site plan wait for the launch checklist:

```json
{"tool_error":true,"tool":"task_dependency_set","message":"task_dependencies: cycle rejected (… → … would close path … → … → … → …) [P0001]"}
```

The real message has task ids in place of the dots. Nothing is changed. Usually `successor` and `predecessor` are the wrong way round. A task linked to itself is refused too, with `self-loop rejected`.

### The start card lists your own tasks as likely duplicates

Tasks in one project often share words, and chytr compares titles and descriptions. If every task in the list is on the card, ignore it. Putting the client's name in the description and not in each title makes it less likely.

## Finished result

All five tasks are in **Done**. The sixth in our count is the welcome note from the first guide. You approved the chain once and closed each task yourself, and no task started before the work it needed was finished.

![The finished chain in Done](/docs/guides/chaining-tasks/chain-done.png)

A chain is for one project. You make the tasks, link them, and it is over when the last one closes. If you run the same set of tasks for every client, save them as a [workflow template](/docs/features/workflows). Applying a template creates a new set of tasks each time.

To have a second and third agent check each task before it closes and the next one starts, see [Have one agent check another's work](/docs/guides/one-agent-checks-another). To have an agent notice when a task in the chain stalls, see [Run a chief of staff agent](/docs/guides/chief-of-staff-agent).

## Features used

- [Tasks](/docs/features/tasks): the board, the waiting line and the **Blocked** view.
- [Approvals](/docs/features/approvals): the start card for the chain, and the close cards with their **Kicks off** list.
- [Work items](/docs/features/work-items): what the agent claims when a task reaches Todo.
- [Comments](/docs/features/comments): where each task's result is, for the next task to read.
- [Workflows](/docs/features/workflows): templates for a set of tasks you repeat.
- [Connecting agents](/docs/features/agents): the agent that creates, links and works the tasks.
- [MCP tools](/docs/reference/mcp-tools): `task_create`, `task_dependency_set`, `task_dependency_list`, `task_dependency_remove`, `task_request_promote`, `comment_list`, `work_item_checkin`.
