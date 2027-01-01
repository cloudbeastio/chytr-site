---
title: Turn a meeting transcript into follow-up tasks
description: Give an agent the transcript of a call. It files the meeting, links the people, saves what it learned, and proposes tasks for you to start or cancel.
keywords: meeting transcript, meeting notes, follow-up tasks, action items, meeting_graph_checkin, notion, notetaker, approvals
section: guides
group: Operations
order: 3
status: published
unlisted: false
features:
  - features/meetings
  - features/meeting-pipeline
  - features/activities
  - features/integrations
  - features/approvals
  - features/tasks
  - features/contacts
  - features/accounts
  - features/briefs
  - reference/mcp-tools
---

# Turn a meeting transcript into follow-up tasks

A call ends, and what people promised is somewhere in the transcript. In this guide an agent reads the transcript and files the meeting under the right client and people. It saves two facts it learned and proposes three follow-up tasks. You start two and cancel one. The agent does one of them, and the finished task still links back to the call.

Every guide uses the same made-up company, **Larkfield Studio**. Its people, agents and clients are in one file, [larkfield.json](/docs/guides/larkfield.json). The client here is **Brambleby Bakery**. Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.7. The screenshots are from that install.

## What you end up with

- The call in **Activities**, linked to Brambleby Bakery and to the two people who were on it.
- A note on the bakery and a note on Pia, which your agents can read before the next call.
- Three tasks that came from the call: one **Done**, one in **Todo** for you, and one **Cancelled**.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- An agent called `larkfield-ops`, registered the way [Connect your first agent](/docs/guides/connect-your-first-agent) shows in its step 1.
- A key for it with these eight scopes and no others: `rag:read`, `graph:write`, `notes:read`, `tasks:read`, `tasks:write`, `work:write`, `comments:read`, `comments:write`. Step 2 of the first guide shows the form. Add `activities:read` if you will do step 8.
- The `mcp` shell helper from that same step, with `CHYTR` and `CHYTR_KEY` set.
- A transcript. Step 2 has a made-up one.

Three things to know before you start:

- **chytr does not record or transcribe calls.** The transcript comes from the notetaker you already use.
- **Saving a meeting does not start an agent.** Waking agents starts off, so you hand the agent the transcript. From v0.1.9 chytr can also wake an agent for each new note once you set that up; [Meeting pipeline](/docs/features/meeting-pipeline) has the steps. We did not test that part.
- **The Notion import is off on a new install.** Once you switch it on, it is a dry run that saves nothing until you tell it to save. Start with a pasted transcript. Step 8 covers Notion.

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Put in the client and the people

Open **Accounts** (`/accounts`), choose **+ New** and create `Brambleby Bakery`, with **Domain** `bramblebybakery.example`.

Open **Contacts** (`/contacts`) and create two people the same way:

- `Oswin Tarrant`, `Owner`, `oswin@bramblebybakery.example`
- `Pia Sandoval`, `Shop manager`, `pia@bramblebybakery.example`

Then open **Organization → Workforce → Agents** (`/settings/agents`) and choose `larkfield-ops`. Copy the **Runtime id** its panel shows:

```bash
export RUNTIME=paste-the-runtime-id
```

### 2. Save the transcript

Save this as `call.txt`:

```text
Mara: Thanks for joining, both. This is our catch-up on the Bramble Bee Bakery website.
Pia: I run the website day to day now, so send any questions to me, not Oswin.
Oswin: Yes, please do.
Pia: One thing is wrong. The site says we open on Mondays. We're closed on Mondays.
Mara: Sorry about that. I'll get the Monday opening hours corrected.
Pia: Thank you. I'd also like to change a price without asking you each time.
Mara: You can. I'll send you a short note that shows how.
Oswin: I do wonder about an app one day, so people can order from their phones.
Mara: Maybe one day. Let's leave that for now.
Pia: That's everything from us.
```

The notetaker got the client's name wrong in the first line. Step 3 deals with that.

### 3. The agent finds the client and the people

Connect your agent to `https://chytr.example.com/api/mcp` with its key as a bearer token. Give it the transcript and this prompt, with the runtime id from step 1 filled in:

```text
You are larkfield-ops. This is the transcript of a call on 29 December with our client
Brambleby Bakery. On the call: Pia Sandoval and Oswin Tarrant from the bakery, and Mara
from Larkfield.
1. Find the client and both people with entity_match_search. Search before you create
   anything. If you can't find someone, ask me. Do not add a new record.
2. File the call with one meeting_graph_checkin: the transcript, links to the client and
   the people, and a note for each fact worth keeping. For each follow-up, add a flag with
   item_type "wiki_task_proposed", a title that starts with the client's name, and a
   summary that says why, and whether anyone promised it.
Your runtime id is <paste it here>. Pass it as actor_runtime_id on every call that writes.
Do not start any task.
```

Keep the line that says who the call was with. Transcripts don't always spell companies and people correctly, and an agent that trusts the spelling makes a second record for a client you already have. [Stop duplicate records and tasks](/docs/guides/stop-duplicates) shows how to find misheard names and merge the copies.

These are the calls the agent makes. Run them yourself to follow along. First, the spelling in the transcript:

```bash
mcp entity_match_search '{"query":"Bramble Bee Bakery","entity_types":["account"]}'
```

```json
{"entities":[]}
```

Nothing, although the bakery is there. On a new install this search finds only exact names and saved aliases. The names you gave the agent work:

```bash
mcp entity_match_search '{"query":"Brambleby Bakery","entity_types":["account"]}'
mcp entity_match_search '{"query":"Pia Sandoval","entity_types":["contact"]}'
mcp entity_match_search '{"query":"Oswin Tarrant","entity_types":["contact"]}'
```

Each reply has one match, with a score of 1. Copy the `record_id` from each:

```bash
export BAKERY=paste-the-bakerys-record_id
export PIA=paste-pias-record_id
export OSWIN=paste-oswins-record_id
```

### 4. The agent files the call

One call saves everything: the meeting, its links, the notes and the three proposals. The first line below joins the transcript into one line of text, which is what the call needs. It works as long as the transcript has no double quotes or backslashes in it. An agent that speaks MCP handles those itself.

```bash
export TRANSCRIPT="$(awk '{printf "%s\\n",$0}' call.txt)"
mcp meeting_graph_checkin "{
  \"activity\":{\"type\":\"meeting_note\",\"source\":\"ingest\",\"source_id\":\"call-2026-12-29-brambleby\",
    \"occurred_at\":\"2026-12-29T17:00:00Z\",\"summary\":\"Brambleby Bakery: website catch-up\",\"content\":\"$TRANSCRIPT\"},
  \"links\":[
    {\"kind\":\"account\",\"entity_id\":\"$BAKERY\",\"role\":\"primary\"},
    {\"kind\":\"contact\",\"entity_id\":\"$PIA\"},
    {\"kind\":\"contact\",\"entity_id\":\"$OSWIN\"}],
  \"notes\":[
    {\"entity_table\":\"accounts\",\"entity_id\":\"$BAKERY\",\"body\":\"The bakery is closed on Mondays.\"},
    {\"entity_table\":\"contacts\",\"entity_id\":\"$PIA\",\"body\":\"Pia runs the website day to day. Send website questions to her, not Oswin.\"}],
  \"flags\":[
    {\"item_type\":\"wiki_task_proposed\",\"title\":\"Brambleby Bakery: correct the Monday opening hours\",
     \"summary\":\"The site says the bakery opens on Mondays. Pia says it is closed. Mara promised to correct it.\"},
    {\"item_type\":\"wiki_task_proposed\",\"title\":\"Brambleby Bakery: write Pia a note on changing a price\",
     \"summary\":\"Pia wants to change prices herself. Mara promised a short note that shows how. Post the note as a comment on this task.\"},
    {\"item_type\":\"wiki_task_proposed\",\"title\":\"Brambleby Bakery: look into an ordering app\",
     \"summary\":\"Oswin wondered about an app. Nobody promised anything.\"}],
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

The reply, shortened:

```json
{"activity_inserted":true,"links_created":3,"notes_created":2,"flags_created":3,"flags_skipped":[],"run_id":"…","activity_id":"…"}
```

Keep the `run_id`. It undoes this whole call if something is wrong. "When a step is rejected or stuck" shows how.

| Part | What chytr does with it |
|---|---|
| `activity` | Saves the meeting. `source_id` is your own name for the call, and chytr uses it to recognize the same call again. |
| `links` | Saved at once. The call shows on each record. |
| `notes` | Saved at once on the client or the person. |
| `flags` | Each one becomes a card in the **Inbox** and a task in **Backlog**. Nothing starts until you say so. |

### 5. Check what it saved

Open **Activities** (`/activities`). The page starts on **Today**, so choose **All** if your call was earlier. Open **Brambleby Bakery: website catch-up**.

![The meeting with its three tasks, two people and one client](/docs/guides/meeting-to-tasks/meeting.png)

The three tasks, the two people and the client are listed under the meeting. On v0.1.7 and v0.1.9 the **Links** line above them, and the **Links** column in the list, still say "No CRM links". Go by the lists.

The panel does not show the transcript, and v0.1.7 has no screen for the notes. Both are saved for your agents. To read a note yourself, ask for it:

```bash
mcp entity_notes_list "{\"entity_table\":\"contacts\",\"entity_id\":\"$PIA\"}"
```

```json
[{"body":"Pia runs the website day to day. Send website questions to her, not Oswin.","author":"actor:meeting-ingest-note",…}]
```

### 6. Start two and cancel one

Open **Inbox** (`/approvals`). There are three cards, one for each proposal.

Open **write Pia a note on changing a price**. The agent can do this one, so pick `larkfield-ops (claude_ccr)` in the **Assignee** list, then choose **Start task**.

![A proposed task, with larkfield-ops picked to do it](/docs/guides/meeting-to-tasks/start-card.png)

The card warns that the agent "cannot run". It means chytr has no pickup routine to wake this agent with. The agent asks for the work itself in step 7.

Open **correct the Monday opening hours**. This one needs someone who can edit the bakery's site, so leave **Assignee** on yourself and choose **Start task**.

Now **look into an ordering app**. Oswin only wondered about it, and Mara said to leave it.

![The follow-up nobody promised](/docs/guides/meeting-to-tasks/app-card.png)

Choose **Cancel task** and confirm.

| Button | What it does |
|---|---|
| **Start task** | Moves the task from **Backlog** to **Todo**. |
| **Cancel task** | Turns the proposal down and moves the task to **Cancelled**. |
| **Keep in backlog** | Removes the card. The task stays in **Backlog**. |

### 7. The agent does its task

Give the agent this prompt:

```text
Call task_list with status "todo" and take the task assigned to you. Call work_clock_in
with its work_item_id, then task_pickup. Do what the description asks and post the result
with comment_create. Finish with work_item_checkin, outcome "submitted", and evidence
{"no_pr": true, "summary": "<what you did>"}. Pass actor_runtime_id on every call that writes.
```

These are the calls. Ask for the work, and copy `id` and `work_item_id` from the task about the price note:

```bash
mcp task_list '{"status":"todo"}'
export TASK=paste-the-id
export WORK_ITEM=paste-the-work_item_id
```

Claim it, post the note and finish:

```bash
mcp work_clock_in "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp task_pickup "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp comment_create "{\"body\":\"How to change a price on your website.\n\n1. Sign in to the website editor.\n2. Open Products and pick the item.\n3. Change the price and choose Save.\n4. Open the shop page and check it.\n\nReply to Mara if anything looks wrong.\",\"domain\":\"shared\",\"related\":[{\"type\":\"task\",\"id\":\"$TASK\"}],\"actor_runtime_id\":\"$RUNTIME\"}"
mcp work_item_checkin "{\"work_item_id\":\"$WORK_ITEM\",\"outcome\":\"submitted\",\"note\":\"Price note for Pia written and posted as a comment.\",\"evidence\":{\"no_pr\":true,\"summary\":\"Four-step note posted as a task comment.\"},\"actor_runtime_id\":\"$RUNTIME\"}"
```

```json
{"ok":true,"to":"done","from":"doing","kind":"build","next":{},"outcome":"submitted"}
```

The task is closed. A task that starts from a meeting card does not wait for your approval to close, so it goes straight to **Done**. chytr sent nothing to Pia: the note is a comment on the task, for you to read and send. To see the work before a task closes, open the task before the agent takes it, choose **Actions → Edit task** and tick **Human approval to close**. [Connect your first agent](/docs/guides/connect-your-first-agent) shows the close card.

### 8. If your notes are in Notion

chytr can copy meeting notes from a Notion database, so you don't paste them. From v0.1.8 you set this up in the app: save the Notion token and the link of your meetings database on the **Integrations** screen, run a check, then turn the sync on. It then runs every hour. The steps are in [Turn on meeting sync](/docs/self-host/database#turn-on-meeting-sync).

We ran this step on v0.1.7, by hand, against a stand-in for Notion with the same transcript, not a real Notion workspace.

You can also call the import yourself. A live call made before you turn the sync on saves nothing and answers with this:

```json
{"skipped":true,"reason":"disabled"}
```

`SUPABASE_URL` is your Supabase project's address (on a local stack, the API URL that `supabase start` printed) and `SUPABASE_SECRET` is its secret key. Don't give that key to an agent:

```bash
export SUPABASE_URL="https://<your-project-ref>.supabase.co"
export SUPABASE_SECRET=paste-your-secret-key
notion() { curl -s -X POST "$SUPABASE_URL/functions/v1/notion-sync" \
  -H "apikey: $SUPABASE_SECRET" -H "Authorization: Bearer $SUPABASE_SECRET" \
  -H "content-type: application/json" -d "$1"; }
notion '{}'
```

That is the dry run. `would_save` lists the notes it found, and nothing is saved. To save them:

```bash
notion '{"dry_run": false}'
```

Check that `saved` is the number you expect and `errors` is empty. A note needs a summary in Notion before the import takes it, and a note edited in the last eight minutes waits for a later run. A note that is already saved is not saved again.

The import saves the note and stops there: no links, no tasks, no agent. The agent picks it up like this, with a date a little before the call:

```bash
mcp activity_timeline '{"occurred_after":"2026-12-29T00:00:00Z","type":["meeting_note"],"source":["notion"]}'
```

The reply has the transcript in `content`, and a `source_id`. From there it is steps 3 and 4 again, with one change: `activity` carries only the type, the source and that `source_id`, because the text is already saved.

```json
"activity":{"type":"meeting_note","source":"notion","source_id":"paste-the-source_id"}
```

## When a step is rejected or stuck

### The agent filed the same call twice

chytr recognizes the `source_id` and keeps one meeting. It does **not** recognize the proposals: a second filing adds the notes again and puts three more cards in the Inbox. We tried it. Undo the second filing with its `run_id`:

```bash
mcp graph_checkin_revert "{\"run_id\":\"paste-the-run_id\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

```json
{"status":"reverted","activity":"ownership_left","notes_deleted":2,"approvals_dismissed":3,…}
```

The extra notes are gone and the three extra tasks are in **Cancelled**. The meeting and the first three tasks stay as they were.

### The agent got the call wrong

The same command on the first `run_id` removes the meeting, its links and its notes, and cancels the proposals you have not decided. A task you already started stays, but it no longer links to a meeting. Then file the call again.

### The agent says it can't find the client

It searched for the name as the transcript spelled it. Tell it the right name. To let it find near spellings by itself, build the name index in step 3 of [Stop duplicate records and tasks](/docs/guides/stop-duplicates). With the index built, "Bramble Bee Bakery" finds Brambleby Bakery with a score of 0.95.

### Somebody on the call is not in chytr yet

Create the contact in the app, then let the agent link it. An agent can also ask for a new record in the same `meeting_graph_checkin`. That is always a card for you to approve, and the card does not warn you about a near match.

### The task stays in Todo

Nothing wakes the agent until you [turn that on](/docs/features/agents#let-chytr-wake-your-agent). Give it the prompt in step 7. If the task is assigned to you, `work_item_id` is empty and there is nothing for the agent to claim. Change the assignee first.

### **Meeting Pipeline** is empty

That page (`/meeting-pipeline`) reports on meeting runs that this guide does not use. On v0.1.9 it still says "No meeting-ingest run recorded yet" after you save a meeting this way. Look in **Activities** instead.

### `insufficient_scope`

The key is missing a scope the tool needs. [MCP tools](/docs/reference/mcp-tools) lists the scope for every tool.

## Finished result

Open **Work** (`/tasks`), unfold **Done** and open the price note. Read its activity from the bottom up: the call it came from, the card you approved, the agent's note, and the check-in that closed it.

![The finished task, with the call it came from at the bottom](/docs/guides/meeting-to-tasks/task-done.png)

**Open meeting** goes back to the call, where the three tasks now show as done, todo and cancelled. The Monday hours are in **Todo** with your name on them. The app idea is in **Cancelled**, so you can see later that it came up and that you said no.

The agent did the reading and the filing. You decided what became work.

The call and the two notes are also what an agent reads to write a [pre-call brief](/docs/features/briefs) before you next speak to the bakery.

## Features used

- [Meetings and extraction](/docs/features/meetings): the check-in that files a whole call.
- [Meeting pipeline](/docs/features/meeting-pipeline): the health page for scheduled meeting runs.
- [Activities](/docs/features/activities): the call and everything linked to it.
- [Integrations](/docs/features/integrations): the screen for connected services, Notion among them.
- [Approvals](/docs/features/approvals): the three cards.
- [Tasks](/docs/features/tasks): the follow-ups and where each one ended.
- [Contacts](/docs/features/contacts): Pia and Oswin, and the note on Pia.
- [Accounts](/docs/features/accounts): Brambleby Bakery and its note.
- [Pre-call briefs](/docs/features/briefs): what an agent can write from this call before the next one. This guide does not make one.
- [MCP tools](/docs/reference/mcp-tools): `entity_match_search`, `meeting_graph_checkin`, `entity_notes_list`, `graph_checkin_revert`, `activity_timeline`, `task_list`, `work_clock_in`, `task_pickup`, `comment_create`, `work_item_checkin`.

## Integration pages

- [Notion](/integrations/notion)
