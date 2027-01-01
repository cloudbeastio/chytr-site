---
title: Stop duplicate records and tasks
description: Find the company a transcript misspelled, merge it into the right record, turn down a lookalike, and stop an agent creating a task you already have.
keywords: duplicates, dedupe, merge accounts, merge contacts, misheard names, transcript, alias, entity_match_search, duplicate task, task similarity
section: guides
group: Operations
order: 2
status: published
unlisted: false
features:
  - features/accounts
  - features/contacts
  - features/tasks
  - features/approvals
  - features/approval-types
  - features/kg-health
  - features/search
  - reference/mcp-tools
---

# Stop duplicate records and tasks

Connect an agent to a system and you soon find out how fast it can create duplicates. Transcripts make it worse. They don't always spell a company, a name or a phrase the way you do, and an agent that takes the spelling as given files a second record for a company you already have.

This is what that looks like. We searched for each misheard name on a test install and wrote down what chytr found.

| What was said | What the transcript wrote | What chytr found | Score |
|---|---|---|---|
| Quillfeather Dental | Quill Feather Dental | The right company, first in the list | 0.93 |
| Checkmarx | check mark | The right company, first in the list | 0.88 |
| Imogen Vasko | Emma Jen Vasko | The right person, first in the list | 0.90 |
| Joe Marlow | Joel Marlow | Joe Marlow, first in the list. Joel may also be somebody else, so a person decides | 0.94 |
| Dunmere Credit Union | Done Mere Credit Union | First in a short list. Eighth once we added 60 more companies | 0.84 |
| Katherine Boyle | Kathy | First in a short list. Fifth once we added 60 more people | 0.83 |

A score of 1 is the same name. These scores come from a search that a new install does not have switched on. Step 3 switches it on.

In this guide an agent works through one transcript that misspells a company and repeats a job that is already a task. It finds the match and proposes a merge, and you decide. Then chytr compares its new tasks with the ones you have. To file a whole call and turn it into follow-up tasks, see [Turn a meeting transcript into follow-up tasks](/docs/guides/meeting-to-tasks).

Every guide uses the same made-up company, **Larkfield Studio**. Its people, agents and clients are in one file, [larkfield.json](/docs/guides/larkfield.json). Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.7. The screenshots are from that install.

## What you end up with

- One record for Quillfeather Dental, with the history of both, that also answers to the misheard name.
- Joe Marlow and Joel Marlow still two people, because you turned that merge down.
- One task for the opening hours page. chytr refused one copy, and you cancelled the other.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- An agent called `larkfield-ops`, registered the way [Connect your first agent](/docs/guides/connect-your-first-agent) shows in its step 1.
- A key for it with these six scopes and no others: `rag:read`, `graph:write`, `approvals:read`, `approvals:write`, `tasks:read`, `tasks:write`. Step 2 of the first guide shows the form.
- The `mcp` shell helper from that same step, with `CHYTR` and `CHYTR_KEY` set.
- Your Supabase project's address and secret key, for step 3 only. On a hosted project, deploy the `backfill-orchestrator` function first. See [Database and Edge Functions](/docs/self-host/database). A local stack already runs it.

No AI model key is needed for any of this.

Three things to know before you start:

- **Agents propose merges. A person decides them.** chytr refuses an agent that tries to approve one.
- **Nothing checks a new record for you.** The agent has to search before it creates. If it doesn't, chytr files the card without a warning (step 2).
- **New tasks are checked, but only when an agent creates them.** The check compares words, not meaning (step 8).

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Put in the starting records

Open **Accounts** (`/accounts`), choose **+ New** and create two companies:

- `Quillfeather Dental`, with **Domain** `quillfeatherdental.example`
- `Tumbledown Cycles`, with **Domain** `tumbledowncycles.example`

Open **Contacts** (`/contacts`) and create three people the same way:

- `Imogen Vasko`, `Practice manager`, `imogen@quillfeatherdental.example`
- `Joe Marlow`, `Workshop manager`, `joe@tumbledowncycles.example`
- `Joel Marlow`, `Bookkeeper`, `joel@tumbledowncycles.example`

Joe and Joel are two people. Keep that in mind for step 6.

Open **Work** (`/tasks`), choose **New** and create one task:

| Field | Value |
|---|---|
| Title | `Send Quillfeather Dental the new opening hours page` |
| Description | `Imogen asked to check it before it goes live.` |
| Project | Type `Default` and pick it |
| Assignee | `larkfield-ops (claude_ccr)` |

Choose **Create in backlog**. Last, open **Organization → Workforce → Agents** (`/settings/agents`) and choose `larkfield-ops` for its **Runtime id**:

```bash
export RUNTIME=paste-the-runtime-id
```

### 2. See how the second record gets in

This is the transcript, from a call on 28 December:

```text
Mara: I spoke to Imogen Vasco at Quill Feather Dental. She wants the new opening hours
page sent over for her to check.
Teo: Joe at Tumbledown Cycles asked who approves the invoice.
```

An agent in a hurry files the call and asks for a new company, spelled as it was written:

```bash
note() { mcp meeting_graph_checkin "{\"activity\":{\"type\":\"meeting_note\",\"source\":\"ingest\",\"source_id\":\"call-2026-12-28\",
  \"occurred_at\":\"2026-12-28T10:00:00Z\",\"summary\":\"Catch-up: Quill Feather Dental opening hours\",
  \"content\":\"Mara: I spoke to Imogen Vasco at Quill Feather Dental. She wants the new opening hours page sent over for her to check. Teo: Joe at Tumbledown Cycles asked who approves the invoice.\"},
  $1,\"actor_runtime_id\":\"$RUNTIME\"}"; }
note '"entities":[{"op":"create","table":"accounts","fields":{"name":"Quill Feather Dental"}}]'
```

Open **Inbox** (`/approvals`). The card asks whether to create the company. It does not say that you have one with nearly the same name:

![The card for the misheard company, with no warning](/docs/guides/stop-duplicates/misheard-card.png)

You would normally choose **Reject** here. To follow the guide, choose **Approve**. You now have two records for one dentist.

The agent then links the call to the record it made:

```bash
mcp entity_match_search '{"query":"Quill Feather Dental","entity_types":["account"]}'
export DROP=paste-the-record_id
note "\"links\":[{\"kind\":\"account\",\"entity_id\":\"$DROP\"}]"
```

### 3. Switch on search by similar name

On a new install, the name search finds exact names and saved aliases only. We searched for "Quilfeather Dental", one letter short, and got nothing back:

```json
{"entities":[]}
```

To find similar names, chytr needs an index of every name. One of its own functions builds it, with a small language model that runs inside your install. No background job runs that function, on v0.1.9 either, so call it yourself. The address below is for a hosted project. On a local stack, use the API URL that `supabase start` printed instead:

```bash
export SUPABASE_URL="https://<your-project-ref>.supabase.co"
export SUPABASE_SECRET=paste-your-secret-key
curl -s -X POST "$SUPABASE_URL/functions/v1/backfill-orchestrator" \
  -H "apikey: $SUPABASE_SECRET" -H "Authorization: Bearer $SUPABASE_SECRET" \
  -H "content-type: application/json" \
  -d '{"action":"embed_entities","batch_size":10}'
```

```json
{"action":"embed_entities","processed":7,"errors":0,"remaining":false}
```

That run indexed seven names. Run it again until `processed` is `0`, which means every name is in. If a call fails halfway, the names it finished are kept, so run it again.

**Run it again whenever records have been added.** A name that is not in the index is found only by its exact spelling. The secret key opens the whole database: run this yourself or from your own scheduler, and don't give the key to an agent.

### 4. The agent looks for likely matches

Give the agent this prompt:

```text
You are larkfield-ops. Look for duplicate records.
For each account and contact, call entity_match_search with its name and entity_types set
to its own type. Ignore the record itself. A score is a hint, not proof. For each match
above 0.8, look for something besides the name that agrees or disagrees: domain, email,
job title, people, calls.
If you think two records are the same, propose a merge with approval_create, item_type
"graph_entity_merge". Say which to keep and why. Say what disagrees. Do not guess.
```

These are the two searches that matter:

```bash
mcp entity_match_search '{"query":"Quill Feather Dental","entity_types":["account"]}'
mcp entity_match_search '{"query":"Joel Marlow","entity_types":["contact"]}'
```

The replies, shortened to the name and the score:

| Search | Itself | Next match | After that |
|---|---|---|---|
| Quill Feather Dental | 1 | Quillfeather Dental, 0.93 | Tumbledown Cycles, 0.77 |
| Joel Marlow | 1 | Joe Marlow, 0.94 | Imogen Vasko, 0.76 |

Joe and Joel, who are two people, score higher than the two spellings of one dentist. That is why a score can't decide a merge.

The transcript also has "Imogen Vasco". Searching for her finds Imogen Vasko at 0.93, whose email address is at Quillfeather Dental, so the agent uses that contact and does not ask for a new one.

The search always returns its nearest names, even when nothing matches. In our tests most unrelated names scored between 0.75 and 0.80, but two made-up people who share only a surname, Gordon Tate and Ralph Tate, scored 0.91.

### 5. The agent proposes the merges

It copies the `record_id` of each record from the search replies:

```bash
export KEEP=paste-quillfeathers-record_id
export DROP=paste-quill-feathers-record_id
export JOE=paste-joes-record_id
export JOEL=paste-joels-record_id
```

`winner_id` is the record that stays:

```bash
mcp approval_create "{\"item_type\":\"graph_entity_merge\",
  \"title\":\"Merge accounts: Quill Feather Dental into Quillfeather Dental\",
  \"summary\":\"This cannot be undone: Quill Feather Dental is deleted. Keep Quillfeather Dental, which is older and has the domain.\",
  \"on_approve\":{\"kind\":\"entity_merge\"},
  \"metadata\":{\"record_table\":\"accounts\",
    \"merge_decision\":{\"record_table\":\"accounts\",\"winner_id\":\"$KEEP\",\"loser_id\":\"$DROP\"},
    \"card_display\":{\"endpoints\":{\"winner_name\":\"Quillfeather Dental\",\"loser_name\":\"Quill Feather Dental\"}},
    \"match_evidence\":{\"tool\":\"entity_match_search\",\"score\":0.93},
    \"irac\":{\"issue\":\"Are Quill Feather Dental and Quillfeather Dental the same company?\",
      \"rules\":[\"Merge only when something besides the name agrees\"],
      \"analysis\":[\"The names score 0.93\",\"The call names Imogen, the practice manager at Quillfeather Dental\",\"Only Quillfeather Dental has a domain\"],
      \"conclusion\":\"Same company. Keep Quillfeather Dental.\"}},
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

It is less sure about the second pair, and says so:

```bash
mcp approval_create "{\"item_type\":\"graph_entity_merge\",
  \"title\":\"Merge contacts: Joel Marlow into Joe Marlow\",
  \"summary\":\"Keep Joe Marlow. The names score 0.94 and both work at Tumbledown Cycles. Their job titles and email addresses differ.\",
  \"on_approve\":{\"kind\":\"entity_merge\"},
  \"metadata\":{\"record_table\":\"contacts\",
    \"merge_decision\":{\"record_table\":\"contacts\",\"winner_id\":\"$JOE\",\"loser_id\":\"$JOEL\"},
    \"card_display\":{\"endpoints\":{\"winner_name\":\"Joe Marlow\",\"loser_name\":\"Joel Marlow\"}},
    \"match_evidence\":{\"tool\":\"entity_match_search\",\"score\":0.94},
    \"irac\":{\"issue\":\"Are Joel Marlow and Joe Marlow the same person?\",
      \"rules\":[\"Merge only when something besides the name agrees\"],
      \"analysis\":[\"The names score 0.94\",\"Same email domain\",\"Different titles: Bookkeeper and Workshop manager\"],
      \"conclusion\":\"Not sure. Please decide.\"}},
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

`card_display` puts the two names on the card. Without it the card says "merges loser into winner". `irac` is the reasoning you see on the card.

### 6. Approve one, reject the other

**Read this before you choose Approve.** Merging accounts deletes the account that isn't kept, and there is no undo. Merging contacts keeps the other contact, hidden, with a pointer to the one you kept. Putting it back is a manual repair. chytr does not ask you to confirm either one.

Open **Inbox** and read the Joel Marlow card first:

![The lookalike: two people with nearly the same name](/docs/guides/stop-duplicates/lookalike-card.png)

The names are one letter apart, but the job titles and email addresses are different. Write the reason in **Note**, `Two people. Joe runs the workshop and Joel does the books.`, and choose **Reject**. Both contacts stay as they were. Expect to do this often. Many people share most of a name.

Now the other card. Check which record stays, and choose **Approve**.

![The true match, with what will be deleted](/docs/guides/stop-duplicates/merge-card.png)

| Button | What it does |
|---|---|
| **Approve** | Merges the two records at once. |
| **Reject** | Leaves both records as they are. |
| **Dismiss** | Also leaves both as they are. chytr counts it as a rejection. |

After **Reject** or **Dismiss**, chytr refuses the same pair for 90 days unless the agent says what is new. "When a step is rejected or stuck" shows how to bring a pair back.

### 7. Check the record you kept

Search for the misheard name again:

```bash
mcp entity_match_search '{"query":"Quill Feather Dental","entity_types":["account"],"limit":1}'
```

It now finds **Quillfeather Dental** with a score of 1. The merge saved the other spelling as an alias on the record you kept, and an alias works without the index from step 3.

This stops a third record only if the agent searches first. We let an agent ask for "Quill Feather Dental" again without searching. chytr filed the card, and approving it made the duplicate again. So put this in the instructions of every agent that reads transcripts:

```text
Before you ask for a new account or contact, call entity_match_search with the name.
If a match is above 0.8, do not create it. Use the record you found if something besides
the name agrees. If nothing does, ask me.
```

### 8. Create a follow-up that already exists

The transcript also has two jobs in it, and one of them is already on the board. The agent creates its tasks with this helper. `DUE` is one week from today, worked out for Linux or a Mac:

```bash
export DUE=$(date -d "+7 days" +%Y-%m-%d 2>/dev/null || date -v+7d +%Y-%m-%d)
task() { mcp task_create "{\"title\":\"$1\",\"description\":\"$2\",\"assignee_type\":\"agent_runtime\",\"assignee_id\":\"$RUNTIME\",\"due_date\":\"$DUE\",\"actor_runtime_id\":\"$RUNTIME\"}"; }
```

Before it saves a task, chytr compares the title with the titles and descriptions of the other tasks on the same desk. There are three results. In the replies on this page, `…` stands for task ids and text we left out.

**No match.** The task is created, with no warning:

```bash
task "Ask Tumbledown Cycles who approves the invoice" "Joe asked on the 28 December call."
```

**A near match,** a score of 0.50 or more. The task is created, and the reply lists the lookalike. Copy the task's `id` from it for step 9:

```bash
task "Send Quill Feather the new hours page" "From the 28 December call."
```

```json
{"ok":true,"task":{"id":"…",…},"warnings":["likely duplicate tasks on this desk: … (backlog, 0.63, title) Send Quillfeather Dental the new opening hours page"]}
```

**A strong match,** a score of 0.85 or more. Nothing is created:

```bash
task "Send Quill Feather Dental the new opening hours page" "From the 28 December call."
```

```json
{"ok":false,"blocked":true,"error":"duplicate_task","message":"likely duplicate on this desk (similarity 0.91). Matches: … (backlog, 0.91, title) Send Quillfeather Dental the new opening hours page; … Pass allow_duplicate=true and duplicate_reason to continue."}
```

The check compares letters and words. It does not know what a task means, and it uses no AI model. We tried these titles against `Send Quillfeather Dental the new opening hours page`:

| New title | Score | Result |
|---|---|---|
| Send the new opening hours page to Quillfeather Dental | 0.96 | Refused |
| Send Quill Feather Dental the new opening hours page | 0.91 | Refused |
| Send Kwil Feather Dental the new opening hours page | 0.76 | Created with a warning |
| Send Quill Feather the new hours page | 0.63 | Created with a warning |
| Send Quillfeather Dental the new price list | 0.54 | Created with a warning, though it is a different job |
| Share the revised opening times with the dentist | 0.22 | **Missed.** Same job, created with no warning |
| Email Imogen the updated opening times | 0.16 | **Missed.** Same job, created with no warning |

To catch the last two, have the agent read the desk's tasks with `task_list` before it creates one, and start each title with the client's name.

### 9. Read the start card before you start the task

The near match is now a task, in **Backlog**. The agent asks to start it:

```bash
export TASK=paste-the-id-from-the-near-match
mcp task_request_promote "{\"task_ids\":[\"$TASK\"],\"actor_runtime_id\":\"$RUNTIME\"}"
```

Open **Inbox**. The card has a **Likely duplicates** list, with the task you already have and how close it is:

![The start card with its likely duplicate](/docs/guides/stop-duplicates/start-card.png)

It is the same job, so choose **Cancel task** and confirm. chytr does not merge tasks. You keep one and cancel the other. If they were two jobs, you would choose **Start task**.

## When a step is rejected or stuck

### The agent is told it can't approve a merge

```json
{"tool_error":true,"tool":"approval_resolve","message":"resolve_approval: graph_entity_merge is a human-only approval class — only an owner or admin session may approve it … [42501]"}
```

That is the rule working. An owner or admin approves it in the app.

### A merge you turned down is refused when the agent tries again

```json
{"tool_error":true,"tool":"approval_create","message":"stage2 suppression: item_type=graph_entity_merge … was rejected on 2026-12-30 …; within the 90-day window. Re-propose only with metadata.new_evidence naming what changed … [23514]"}
```

If something new shows they are the same after all, the agent adds it inside `metadata` and files the card again: `"new_evidence":{"kind":"email","detail":"Both use the same address."}`. If the pair is still waiting in the Inbox, a second card for it is refused too, with `duplicate key value`.

### **Merge…** in a record's panel fails

Each account and contact has its own **Merge…** button, meant for a person who spots a duplicate. It shows the warning and asks you to tick a box, and it only files a card. On v0.1.7 and v0.1.9 it ends in an error on a new install:

```text
requested_by "cockpit:accounts-drawer" is not a registered actor
```

Contacts give the same error with `cockpit:contacts-drawer`. Nothing is merged and no card is filed. Have the agent propose the merge as in step 5.

### Two tasks look alike and both are needed

Have the agent say so. It sends the same call with two more fields, and the reason has to be at least eight characters:

```bash
mcp task_create "{\"title\":\"Send Quill Feather Dental the new opening hours page\",
  \"description\":\"The Saturday clinic page. The first task covers the weekday page.\",
  \"assignee_type\":\"agent_runtime\",\"assignee_id\":\"$RUNTIME\",\"due_date\":\"$DUE\",
  \"allow_duplicate\":true,\"duplicate_reason\":\"A separate page for the Saturday clinic.\",
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

The task is created, and the reply repeats the match and the reason. A different title would be better still.

### A duplicate task got through

Besides a different wording, these are the gaps we found:

- **You created it in the app.** The **New** form does not check for duplicates. We used it to add a task with the same title as one already on the board, and got no warning.
- **The first task is in QA.** On v0.1.7 and v0.1.9 the check skips tasks in **QA**. It does look at Backlog, Todo, Doing, Review and Stuck.
- **It is on another desk.** The check looks at one desk at a time.
- **The first one is old or cancelled.** Finished tasks count for 30 days. Cancelled tasks never count.

Cancel the extra task from its **Actions**.

### A duplicate record got through

The app lets you create a second company with the same name, and a second contact with the same email. The one thing it refused in our test was a second company with the same domain. So fill in the domain.

If the search misses a spelling you keep hearing, save it as an alias. The agent asks, and a card arrives in the **Inbox** for you to approve:

```bash
export ACCOUNT=paste-tumbledowns-record_id
mcp entity_field_write "{\"table\":\"accounts\",\"id\":\"$ACCOUNT\",\"field\":\"aliases\",\"value\":[\"Tumbled Own Cycles\"],\"actor_runtime_id\":\"$RUNTIME\"}"
```

After that, the misheard name finds the right record with a score of 1.

### `insufficient_scope`

The key is missing a scope the tool needs. [MCP tools](/docs/reference/mcp-tools) lists the scope for every tool.

## Finished result

Open **Accounts** and choose **Quillfeather Dental**. There is one record, and its **Activities** list has the call that was filed under the misheard name.

![The kept record with the misheard call in its history](/docs/guides/stop-duplicates/kept-record.png)

In our run it also has an earlier call that was always on this record, so you can see both histories together. On **Contacts**, Joe and Joel are still two people. On **Work**, one task for the opening hours page is waiting and the copy is in **Cancelled**.

The search will miss some names and the task check will miss some wordings, so neither replaces a look at the card. The agent did the searching and gave its reasons. You decided what was the same.

## Features used

- [Accounts](/docs/features/accounts): the two company records and the one you kept.
- [Contacts](/docs/features/contacts): Joe, Joel and Imogen.
- [Tasks](/docs/features/tasks): the follow-ups, and the check that compares them.
- [Approvals](/docs/features/approvals): the merge cards and the start card.
- [Approval types](/docs/features/approval-types): what a card must carry before chytr accepts it.
- [KG Health](/docs/features/kg-health): counts of your records. It does not list duplicates.
- [Search](/docs/features/search): the other ways to find a record by name.
- [MCP tools](/docs/reference/mcp-tools): `entity_match_search`, `meeting_graph_checkin`, `approval_create`, `entity_field_write`, `task_create`, `task_request_promote`.
