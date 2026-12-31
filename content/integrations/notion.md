---
name: Notion
title: "Notion meeting notes for AI agents: turn them into follow-up tasks in chytr, a self-hosted business OS"
description: Copy meeting notes from one Notion database into chytr every hour. An agent reads a note and proposes follow-up tasks, and you start or cancel each one. Run on a clean install against a stand-in for Notion, not a real workspace.
summary: Your Notion meeting notes come in every hour, an agent proposes the follow-ups, and you decide which become work. Tested against a stand-in for Notion, not a real workspace.
order: 6
status: published
checked_on: v0.1.9
docs:
  - features/meetings
  - features/meeting-pipeline
  - features/integrations
  - features/queues
  - guides/meeting-to-tasks
---

# Notion and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

With Notion connected, chytr copies the meeting notes from one Notion database every hour. An agent can then read a note and propose the follow-up tasks. Nothing becomes work until you say so.

**Tested only against a stand-in for Notion, not a real Notion workspace.** We ran these steps on a new install of chytr v0.1.9. A small program on our own computer answered in place of Notion, with made-up notes.

| Part | Tested for this page |
|---|---|
| Saving the token and the database link, the check, turning the sync on, the hourly run, an agent turning a note into cards | Yes, against the stand-in |
| Creating the connection in Notion and giving it the database | **Not tested yet.** These steps come from Notion's docs |
| Notes from a real Notion workspace | **Not tested yet** |

The screenshots are from that install. It uses the made-up company from the guides, Larkfield Studio. The app still shows its older name, Cockpit, in the corner.

## What it does in chytr

1. At the start of each hour, chytr looks in your meetings database for notes that have a summary and saves the new ones.
2. You ask an agent to read a note. It links the note to the client and proposes a task for each follow-up.
3. Each proposal is a card in your **Inbox**. You start the task, cancel it or keep it for later.

In our run, the sync saved two notes at 20:00 without anyone starting it. Claude Code then read the note of a call with a bakery and proposed two follow-ups. It left out an idea that nobody had promised to do.

## What you need

- chytr v0.1.9 or later, and a user who can sign in as an admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- A Notion workspace where you are a **Workspace Owner**. Notion lets only owners create the connection.
- One Notion database that holds your meeting notes.
- An agent that can reach your install. We used Claude Code on the same computer; [the Claude page](/integrations/claude) shows how to connect it.

chytr looks for these columns in the database. Names are case-sensitive.

| Column | Type | Needed |
|---|---|---|
| `Summary` | Text | Yes. A note is saved once its summary is filled in |
| The title column | Title | Yes. Any name works |
| `Date` | Date | No. Without it, the meeting gets the time the page was created |
| `Event ID` or `Calendar Match` | Text | No. Links the note to its calendar event |

## Set it up

### 1. Create a connection in Notion

**Not tested yet.** These steps come from Notion's [internal connections](https://developers.notion.com/guides/get-started/internal-connections) page, read on 31 December 2026. Notion now says "internal connection"; chytr's screens still say "internal integration". They mean the same thing.

1. Open Notion's [Developer portal](https://app.notion.com/developers/connections) and choose **New connection** on the **Developer connections** tab.
2. Enter a name. Under **Authentication method**, choose **API token**, then **Create connection**.
3. On the **Configuration** tab, copy the **API token**. Under capabilities, **Read content** is enough: the sync only reads.
4. On the **Content access** tab, use the **Edit access** button to pick your meetings database. Pick nothing else. The button only sets which pages the connection can see.

Notion also has personal access tokens. Do not use one here: it can open everything you can open.

### 2. Save the token and the database link

In Notion, open the database itself as a full page, not one of its notes, and copy its link.

In chytr, open **Organization → Administration → Integrations** (`/settings/integrations`). Next to **Notion**, choose **Add token**. Fill in **Integration token** and **Meetings database**, then choose **Add Notion**.

![The Notion form with the token hidden and the link of the meetings database](/integrations/notion/token-and-database.png)

Paste the token only on this screen. Do not put it in a task, a comment or a chat with an agent.

### 3. Run the check and turn the sync on

The sync is off on a new install, and it cannot be turned on until a check has passed.

Open **Organization → Administration → Queues** (`/queue`), find `notion-sync-poll`, open the menu at the end of its row and choose **Resume**. chytr counts the notes it would save, and saves none of them yet.

![The check found two meeting notes to save and asks for confirmation](/integrations/notion/check-result.png)

Our database had four notes and the check found two. One of the others had no summary, and one was titled VOID, which chytr skips. If the number looks right, choose **Confirm**. That turns the sync on; the notes are saved at the next full hour.

If something is missing, chytr says what. We tried these:

| What was wrong | What chytr said |
|---|---|
| No database link saved | No meetings database is chosen |
| The database was not shared with the connection | Notion cannot find the meetings database with this key |
| A wrong token | Notion refused the key |
| No `Summary` column | The Notion database has no "Summary" column |
| `Summary` was a select column | It has to be a text column |

An agent can do this step too, with a separate key that has the scopes `work:read` and `approvals:write`. It calls `meeting_sync_check`, then `background_job_propose` with the job name `notion-sync-poll`. You approve the card. We tried it both ways.

### 4. Wait for the next full hour

The sync runs at the start of each hour. Then open **Activities** (`/activities`). The page starts on **Today**, so choose **This month** if your calls were earlier.

![The two notes from the database in Activities](/integrations/notion/notes-saved.png)

### 5. Let an agent propose the follow-ups

Saving a note does not create tasks. An agent does that.

Register the agent on **Organization → Workforce → Agents** (`/settings/agents`) and copy its **Runtime id**. Create a key for it on **API Keys** (`/settings/keys`) with only `activities:read`, `graph:write` and `rag:read`, and connect the agent with it.

Then give it this prompt. Change the agent's name and the title of the note, and fill in the runtime id:

```text
You are larkfield-ops. Use only the chytr MCP tools.
1. Call activity_timeline with type ["meeting_note"] and source ["notion"]. Take the note
   "Brambleby Bakery: website catch-up" and keep its source_id.
2. Find the client and the people on the call with entity_match_search. If you can't find
   someone, leave them out and tell me. Do not add a new record.
3. Call meeting_graph_checkin once. activity has only type "meeting_note", source "notion"
   and that source_id. Add links to the client and the people. For each follow-up somebody
   promised, add a flag with item_type "wiki_task_proposed", a title that starts with the
   client's name, and a summary that says who promised it and why.
4. Tell me what is waiting for me. Do not start any task.
Your runtime id is <paste it here>. Pass it as actor_runtime_id on every call that writes.
```

Run it once per note. If an agent files the same note again, you get the cards a second time.

### 6. Decide what becomes work

Open **Inbox** (`/approvals`). There is one card for each follow-up.

![Two proposed follow-ups in the Inbox, with the reason from the call](/integrations/notion/follow-up-cards.png)

Choose **Start task**, **Cancel task** or **Keep in backlog**. We started the first one, and it moved to **Todo**.

The **Links** column in Activities may still say "No CRM links" after the agent linked the note. Open the note: the client and the tasks are listed further down.

Our agent linked the bakery but not the people on the call. The note used first names only, and on a new install the search finds exact names. Put full names in the prompt if you want people linked. [Turn a meeting transcript into follow-up tasks](/docs/guides/meeting-to-tasks) shows that.

## What it can access

- **Only what you share with the connection in Notion.** Give it the meetings database and nothing else.
- **It only reads.** In our run every request was for the database's columns, its list of notes or the text of a note. Nothing was changed in the stand-in.
- **The text of the note is copied, not only the summary.** The copy stays in your own database.
- **The agent never gets the Notion token.** It works with a chytr key. The token is kept on the server in Supabase Vault and is not shown again.
- **What the agent reads goes to its provider.** With Claude Code, that is Anthropic.

## Limits

- **Tested only against a stand-in for Notion, not a real workspace.** On your first real run, compare the number in the check with your database.
- **The sync is off on a new install**, and so are agent wake-ups. You start the agent yourself. chytr can also give each new note to an agent once you [set that up](/docs/features/meeting-pipeline#notion-meeting-sync); we did not test that for this page.
- It reads one database.
- It saves up to 25 notes an hour, newest first. A note that was edited in the last eight minutes waits for a later run.
- **A database with more than one data source will not work.** chytr uses an older version of Notion's API, and Notion's [upgrade guide](https://developers.notion.com/docs/upgrade-guide-2025-09-03) says such requests fail. We did not test this.
- chytr does not record or transcribe calls, and it does not write the summary. That happens in Notion.
- We tested a local install only, not a hosted one.

## Related docs and guides

- [Turn a meeting transcript into follow-up tasks](/docs/guides/meeting-to-tasks): the same step in full, from the call to the finished task.
- [Meeting pipeline](/docs/features/meeting-pipeline): the sync's settings and every error message.
- [Meetings and extraction](/docs/features/meetings): the check-in an agent uses to file a call.
- [Integrations](/docs/features/integrations): the screen that holds the token and the link.
- [Queues](/docs/features/queues): the background jobs and their switches.
- [All integrations](/integrations)

*Notion is a trademark of Notion Labs, Inc. chytr is an independent project and is not affiliated with or endorsed by Notion.*
