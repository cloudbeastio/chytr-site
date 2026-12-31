---
title: Run a deal from first call to signed SOW
description: A call becomes a deal, the deal gets products and prices, an agent drafts the statement of work twice, and you mark it Closed Won.
keywords: deal, statement of work, sow, line items, products, closed won, file_reserve, meeting_graph_checkin, send back
section: guides
group: Sales
order: 1
status: published
unlisted: false
features:
  - features/deals
  - features/pipeline
  - features/products
  - features/meetings
  - features/activities
  - features/accounts
  - features/tasks
  - features/approvals
  - features/assets
  - reference/mcp-tools
---

# Run a deal from first call to signed SOW

This guide follows one deal from the first call to a signed statement of work (SOW). An agent files the call and proposes the deal. You approve it, put products and prices on it, and ask the agent for a SOW. The buyer wants changes, so the agent writes version 2 from your notes. You send it, it comes back signed, and you mark the deal Closed Won.

Every guide uses the same made-up company, **Larkfield Studio**. Its people, agents, clients and products are in one file, [larkfield.json](/docs/guides/larkfield.json). The buyer here is **Tumbledown Cycles**, a bike shop that wants its website rebuilt. Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.7. The screenshots are from that install.

## What you end up with

- A deal, "Tumbledown Cycles: website rebuild", in **Closed Won** with a value of $7,840.
- Two line items on it, each tied to a product in your catalog.
- Three files on the deal: SOW version 1, version 2, and the signed copy.
- One finished task that holds the agent's notes, your change request, and your two decisions on its work: send back, then close.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- An agent called `larkfield-sales`, registered the way [Connect your first agent](/docs/guides/connect-your-first-agent) shows in its step 1.
- A key for it with these eleven scopes and no others: `tasks:read`, `tasks:write`, `work:write`, `comments:read`, `comments:write`, `accounts:read`, `deals:read`, `deals:write`, `files:read`, `files:write`, `graph:write`. Step 2 of the first guide shows the form.
- The `mcp` shell helper from that same step, with `CHYTR` and `CHYTR_KEY` set.
- No outside service.

Three things a new install does not do, which shape the steps below:

- **It does not record your calls.** No meeting source is connected, so the agent files the call itself from notes you give it (step 2).
- **It does not write documents.** The agent writes the SOW with its own tools. chytr stores the file, keeps the versions and shows it on the deal.
- **It does not send or sign anything.** You send the SOW from your own email and sign it in your own signing tool. chytr holds the signed copy afterwards.

As in the first guide, waking agents starts off, so the agent asks for its work. From v0.1.9 you can [let chytr wake it](/docs/features/agents#let-chytr-wake-your-agent) instead.

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Add the buyer and what you sell

Open **Accounts** (`/accounts`) and choose **+ New**.

| Field | Value |
|---|---|
| Name | `Tumbledown Cycles` |
| Industry | `Bicycle shop` |
| Website | `https://tumbledowncycles.example` |
| Domain | `tumbledowncycles.example` |

Choose **Create**. Then open **Contacts** (`/contacts`), choose **+ New**, and add the person you spoke to.

| Field | Value |
|---|---|
| Full name | `Rafe Ellery` |
| Email | `rafe@tumbledowncycles.example` |
| Title | `Founder` |
| Account | Type `Tumble` and pick **Tumbledown Cycles** |

Open **Products** (`/products`) and choose **+ New product** twice.

| Name | Product line | List price ($) | Pricing model |
|---|---|---|---|
| `Website rebuild` | `Build` | `6400` | One Time |
| `Care plan` | `Care` | `240` | Recurring |

You create products yourself on this screen. An agent that tries gets an approval card instead; see [Products](/docs/features/products).

Open the account and the contact once each. The drawer shows the record's id under its name. Open **Organization → Workforce → Agents** (`/settings/agents`) and choose `larkfield-sales`: its drawer shows a **Runtime id**. Keep all three:

```bash
export ACCOUNT=paste-the-account-id
export CONTACT=paste-the-contact-id
export RUNTIME=paste-the-runtime-id
```

### 2. The agent files the call and proposes the deal

You had the call. Give the agent your notes and this prompt:

```text
You are larkfield-sales. I just had a first call with Rafe Ellery of Tumbledown Cycles.
Notes: he wants the shop site rebuilt before the spring season. Online booking for
repairs is the must-have. He asked what ongoing care costs. Next step: send a
statement of work.
File the call with meeting_graph_checkin, linked to the account and the contact,
and propose a deal named "Tumbledown Cycles: website rebuild" at stage Discovery.
```

This is the call it makes.

```bash
mcp meeting_graph_checkin "{
  \"actor_runtime_id\":\"$RUNTIME\",
  \"activity\":{\"type\":\"meeting_note\",\"source\":\"ingest\",
    \"source_id\":\"tumbledown-first-call\",
    \"summary\":\"First call with Tumbledown Cycles\",
    \"content\":\"Rafe Ellery wants the shop site rebuilt before the spring season. Online booking for repairs is the must-have. He asked what ongoing care costs. Next step: send a statement of work.\"},
  \"links\":[{\"kind\":\"account\",\"entity_id\":\"$ACCOUNT\"},{\"kind\":\"contact\",\"entity_id\":\"$CONTACT\"}],
  \"entities\":[{\"op\":\"create\",\"table\":\"deals\",
    \"fields\":{\"name\":\"Tumbledown Cycles: website rebuild\",\"stage\":\"Discovery\",\"account_id\":\"$ACCOUNT\"}}]
}"
```

```json
{"activity_inserted":true,"links_created":2,"flags_created":1,"applied_fields":[]}
```

The call is saved. It is on **Activities** (`/activities`) and on the account under **Activities**. The deal is not created. `flags_created: 1` is a card waiting for you, because an agent never adds a deal on its own.

Open **Inbox** (`/approvals`). One card is waiting: **Create deals: Tumbledown Cycles: website rebuild**.

| Button | What it does |
|---|---|
| **Approve** | Creates the deal, linked to Tumbledown Cycles. |
| **Reject** | Does not create it. |
| **Dismiss** | Removes the card. Nothing changes. |

![The card that proposes the deal, in the Inbox](/docs/guides/deal-to-signed-sow/deal-card.png)

Choose **Approve**. The deal is now on **Deals** (`/sales`) in **Discovery**.

### 3. Put products and prices on the deal

Open **Deals** (`/sales`) and choose the deal's row. In the drawer, scroll to **Line Items** and add two lines.

| Name | Product | Qty | Unit price ($) |
|---|---|---|---|
| `Website rebuild` | Website rebuild | `1` | `6400` |
| `Care plan, 12 months` | Care plan | `12` | `240` |

Choose **Add line item** after each. The table totals them: **$9,280.00**.

The deal's own value does not follow the lines. Set it yourself. Choose **Edit** at the top of the drawer:

| Field | Value |
|---|---|
| Pipeline stage | `Proposal` |
| Deal value | `9280` |

Choose **Save**. Keep the deal's id, shown under its name:

```bash
export DEAL=paste-the-deal-id
```

![The deal in Proposal with two priced lines](/docs/guides/deal-to-signed-sow/deal-priced.png)

### 4. Ask the agent for the SOW

In the deal drawer, choose **+ Task**. The form says **Links to this deal**.

| Field | Value |
|---|---|
| Title | `Draft the statement of work for Tumbledown Cycles` |
| Description | `Write a one-page statement of work from the line items on the deal and the notes from the first call: scope, what is not included, timeline, price and payment. Save it as a file, attach it to the deal and to this task, and check in. Do not send it to the client.` |
| Close gate | Tick **Human approval to close** |
| Project | Type `Default` and pick it |
| Assignee | `larkfield-sales (claude_ccr)` |

Choose **Create in backlog**. Open the task and choose **Actions → Override move → Todo → Confirm move**.

A SOW is not code, so mark the task the same way as in the first guide:

```bash
mcp task_update '{"task":"TASK_ID","metadata":{"work_kind":"non_code"}}'
```

### 5. The agent drafts version 1 and attaches it

The agent claims the task exactly as in [Connect your first agent](/docs/guides/connect-your-first-agent), step 5: `task_list`, then `work_clock_in` and `task_pickup`. Set `TASK` and `WORK_ITEM` from the `id` and `work_item_id` in the `task_list` reply.

It reads what the deal holds:

```bash
mcp deal_line_items_list "{\"deal_id\":\"$DEAL\"}"
```

The reply lists both lines with `quantity` and `unit_amount_cents` (`640000` and `24000`). The agent writes the SOW from those and from the call notes. That writing happens in the agent, not in chytr. Ours came out as a one-page Markdown file, `sow-v1.md`, with six sections: Scope, Not included, Timeline, Price, Payment, Acceptance.

Storing the file takes four moves: reserve, upload, confirm, link. First, reserve a place for it:

```bash
SHA=$(shasum -a 256 sow-v1.md | cut -d' ' -f1)
SIZE=$(wc -c < sow-v1.md | tr -d ' ')
mcp file_reserve "{\"sha256\":\"$SHA\",\"file_name\":\"tumbledown-cycles-sow-v1.md\",
  \"mime_type\":\"text/markdown\",\"size_bytes\":$SIZE,\"domain\":\"shared\",
  \"family_slug\":\"tumbledown-cycles-sow\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

```json
{"ok":true,"status":"reserved","file_id":"…","version":1,"upload_url":"…","next":"PUT the bytes to upload_url, then call file_commit(file_id)."}
```

`family_slug` is the name the versions share. Upload the bytes to `upload_url`, then confirm:

```bash
export FILE_V1=paste-the-file_id
curl -s -X PUT "paste-the-upload_url" -H "content-type: text/markdown" --data-binary @sow-v1.md
mcp file_commit "{\"file_id\":\"$FILE_V1\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

`file_commit` returns `"status":"ready"`. Now attach the file to the deal and to the task:

```bash
mcp file_link "{\"file_id\":\"$FILE_V1\",\"entity_type\":\"deal\",\"entity_id\":\"$DEAL\",\"link_kind\":\"output-of\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp file_link "{\"file_id\":\"$FILE_V1\",\"entity_type\":\"task\",\"entity_id\":\"$TASK\",\"link_kind\":\"output-of\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

Link it to both. The deal is where the SOW belongs. The task is where you open it.

Finish:

```bash
mcp work_item_checkin "{\"work_item_id\":\"$WORK_ITEM\",\"outcome\":\"submitted\",\"note\":\"Statement of work version 1 drafted from the two deal lines and the first-call notes. Attached to the deal and to this task. Not sent.\",\"evidence\":{\"no_pr\":true,\"summary\":\"One-page statement of work, total \$9,280.00.\",\"file_ids\":[\"$FILE_V1\"]},\"actor_runtime_id\":\"$RUNTIME\"}"
```

```json
{"ok":true,"to":"review","from":"doing","kind":"build","next":{"action":"close_ack"},"outcome":"submitted"}
```

### 6. Read version 1

Open the deal. It now shows the task in **review** under **Tasks** and the file under **Files**.

![The deal with the task in review and version 1 attached](/docs/guides/deal-to-signed-sow/sow-on-deal.png)

The file name on the deal is a label, not a link. To read the file, choose the task, open its **Files** tab and choose **View**. It opens in a new browser tab.

Version 1 reads well, so you email it to Rafe yourself as a draft. Leave the close card in the **Inbox** alone for now.

### 7. The buyer asks for changes

Rafe replies with two changes: a 6-month care plan instead of 12, and two rounds of changes instead of one. Hand that back to the agent in three moves:

1. Open **Inbox** (`/approvals`). On **Close ack: Draft the statement of work for Tumbledown Cycles**, choose **Send back**. The task returns to **Doing**.
2. Open the task and choose **Actions → Override move → Todo → Confirm move**. The agent's work item is finished, and this gives it a new one to claim.
3. Choose **Actions → Message agent**, write the notes and choose **Send**. Ours were: "Rafe read version 1. Two changes: the care plan is for 6 months, not 12, and he wants two rounds of changes after the first review, not one. Update the care plan line on the deal, write version 2, and attach it."

The agent claims the same work item again. Its `work_clock_in` reply carries your notes under `pending_messages`.

It changes the care plan line on the deal. `LINE_ID` is that line's `id` from `deal_line_items_list`:

```bash
mcp deal_line_item_set "{\"id\":\"LINE_ID\",\"name\":\"Care plan, 6 months\",\"quantity\":6,\"actor_runtime_id\":\"$RUNTIME\"}"
```

It writes `sow-v2.md` and stores it the same way as version 1, with one more field on `file_reserve`:

```bash
SHA=$(shasum -a 256 sow-v2.md | cut -d' ' -f1)
SIZE=$(wc -c < sow-v2.md | tr -d ' ')
mcp file_reserve "{\"sha256\":\"$SHA\",\"file_name\":\"tumbledown-cycles-sow-v2.md\",
  \"mime_type\":\"text/markdown\",\"size_bytes\":$SIZE,\"domain\":\"shared\",
  \"family_slug\":\"tumbledown-cycles-sow\",\"supersedes_file_id\":\"$FILE_V1\",
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

The reply says `"version":2`. Upload, `file_commit`, and `file_link` to the deal and the task as before.

It leaves a dated line and the next step on the deal:

```bash
mcp deal_scorecard_set "{\"deal_id\":\"$DEAL\",\"next_steps\":\"Send statement of work version 2 to Rafe Ellery for signature.\",\"deal_details_append\":\"Statement of work version 2: care plan 6 months, two rounds of changes. New total \$7,840.00.\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

Then it checks in with `work_item_checkin` as in step 5. A second close card arrives. The task's **Files** tab holds both versions, newest first.

![The task's Files tab with version 2 above version 1](/docs/guides/deal-to-signed-sow/sow-versions.png)

### 8. Send version 2

Read version 2 from the task's **Files** tab. If it is right:

1. Open **Inbox**, choose **Close task** on the new card and confirm. The task moves to **Done**.
2. Email version 2 to Rafe for signature. chytr does not send it.
3. Open the deal and choose **Edit**.

| Field | Value |
|---|---|
| Pipeline stage | `Contract` |
| Deal value | `7840` |
| Next steps | `Sent version 2 to Rafe. Waiting for his signature.` |

Choose **Save**.

### 9. It is signed: mark the deal Closed Won

Rafe signs in your signing tool and you have a PDF. Keep it with the deal.

Open the task, open **Files**, choose **Attach file** and pick the PDF. That puts it on the task. To show it on the deal as well, link it. The first call below lists the task's files. Copy the PDF's `file_id` from its reply and put it in place of `SIGNED` in the second:

```bash
mcp files_for_entity "{\"entity_type\":\"task\",\"entity_id\":\"$TASK\"}"
mcp file_link "{\"file_id\":\"SIGNED\",\"entity_type\":\"deal\",\"entity_id\":\"$DEAL\",\"link_kind\":\"attached-to\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

Open the deal and choose **Edit** one last time.

| Field | Value |
|---|---|
| Pipeline stage | `Closed Won` |
| Status | `won` |
| Next steps | `Signed. Book the kickoff call with Rafe.` |

Choose **Save**. Set both fields: the stage alone leaves the status at `open`.

## When a step is rejected or stuck

### The check-in says `flags_created: 1` and there is no deal

That is how it should work. A new deal from an agent always waits for a person. Approve the card in the **Inbox** (step 2). If you choose **Reject**, no deal is created and the call stays saved on the account.

### `file_commit` returns `object_missing`

The agent confirmed the file before the bytes arrived:

```json
{"ok":false,"error":"object_missing","message":"No object at storage_path — upload the bytes to the signed URL before committing."}
```

Nothing is lost. Run the `PUT` to `upload_url`, then call `file_commit` again with the same `file_id`.

### The upload cannot reach `kong:8000`

On a local stack, `upload_url` names the stack's internal address, `http://kong:8000`. From your terminal, replace that part with your Supabase API address (the `API URL` that `supabase status` prints) and keep the rest of the URL. A hosted project returns an address you can use as it is.

### You cannot open the file from the deal

The deal drawer lists file names and does not open them. Open the task, then **Files**, then **View**. That is why steps 5 and 7 link each file to the task as well as the deal.

### You sent the SOW back and the agent cannot carry on

**Send back** returns the task to **Doing**, and the agent's work item is already finished. Move the task to **Todo** and message the agent, as in step 7. The first guide explains the same case under [You send the work back](/docs/guides/connect-your-first-agent).

### The deal shows Closed Won and the status still says `open`

You changed the stage and not the status. Choose **Edit**, set **Status** to `won` and save.

### `insufficient_scope`

The key is missing a scope the tool needs. This guide's key cannot read the Inbox, for example: `approval_list` is refused. [MCP tools](/docs/reference/mcp-tools) lists the scope for every tool.

## Finished result

The deal is in **Closed Won** with status `won` and a value of 7840. It shows the finished task, both products, three files, the dated note the agent left, and two lines that total **$7,840.00**. Tick **Show closed** on **Deals** to see it on the board.

![The finished deal: Closed Won, three files, lines totalling $7,840.00](/docs/guides/deal-to-signed-sow/deal-closed-won.png)

The agent proposed the deal, wrote both versions and kept the deal's lines and notes current. Every decision was yours: creating the deal, the price, sending, and the close.

## Features used

- [Deals](/docs/features/deals): the stages, the value, the line items and the notes the agent wrote with `deal_scorecard_set`.
- [Pipeline](/docs/features/pipeline): a different screen, for campaign members and prospects. Deal stages are on Deals, not there.
- [Products](/docs/features/products): the catalog the two lines point at.
- [Meetings and extraction](/docs/features/meetings): `meeting_graph_checkin`, the one call that filed the meeting and proposed the deal.
- [Activities](/docs/features/activities): where the filed call shows.
- [Accounts](/docs/features/accounts): the buyer the deal, the contact and the call all point at.
- [Tasks](/docs/features/tasks): the SOW task, its Files tab, send back and the close gate.
- [Approvals](/docs/features/approvals): the deal card and the two close cards.
- [Assets](/docs/features/assets): the file tools, `file_reserve`, `file_commit`, `file_link` and `files_for_entity`.
- [MCP tools](/docs/reference/mcp-tools): every call on this page and the scope each one needs.
