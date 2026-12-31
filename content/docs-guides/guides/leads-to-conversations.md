---
title: Turn a lead list into conversations
description: Define who you sell to, have an agent score companies and draft each message, approve it, follow up on a date, and turn a reply into a deal.
keywords: leads, lead list, outreach, sales follow-up, icp, fit score, campaign, campaign members, first message, prospecting
section: guides
group: Sales
order: 2
status: published
unlisted: false
features:
  - features/icp
  - features/campaigns
  - features/accounts
  - features/contacts
  - features/approvals
  - features/tasks
  - features/activities
  - features/deals
  - reference/mcp-tools
---

# Turn a lead list into conversations

This guide starts with a description of who you sell to and ends with a deal. An agent scores companies against that description, adds the right people to a campaign and drafts the first message. You read it, approve it and send it yourself. When nobody replies, a dated follow-up task comes due and the agent drafts the next message. When somebody does reply, the lead becomes a deal.

Every guide uses the same made-up company, **Larkfield Studio**. Its people, agents, clients and leads are in one file, [larkfield.json](/docs/guides/larkfield.json). Use your own names if you prefer. The steps do not change.

Checked on a new install of chytr v0.1.7. The screenshots are from that install.

## What you end up with

- A profile of your ideal customer, "Independent shops", that companies are scored against.
- A campaign with three companies on it: one strong fit, one possible fit and one ruled out.
- Two people on the campaign, each with a first message you approved and a follow-up task with a date.
- One reply, and the deal it turned into, linked to the company and the campaign.

## What you need

- chytr running, and a user who can sign in as an owner or admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- An agent called `larkfield-sales`, registered the way [Connect your first agent](/docs/guides/connect-your-first-agent) shows in its step 1.
- A key for it with these thirteen scopes and no others: `tasks:read`, `tasks:write`, `work:write`, `campaigns:read`, `campaigns:write`, `icp:read`, `icp:write`, `graph:write`, `approvals:read`, `approvals:write`, `activities:write`, `mentions:write`, `comments:read`. Step 2 of the first guide shows the form. Set **TTL** to **30 days**. The default is 7 days, and a key that lasts 7 days stops working on the day the first follow-up is due.
- The `mcp` shell helper from that same step, with `CHYTR` and `CHYTR_KEY` set.
- Your own email, to send the messages.

Four things about a new install shape the steps below:

- **It does not find companies.** The agent looks for them with its own tools, such as web search, or you give it a list. chytr checks for duplicates, holds the scores and keeps the history.
- **It does not send email.** You send each message. chytr records that it was sent.
- **It does not run a sequence.** A follow-up is a task with a due date. Nothing happens on that date until the agent asks for its work, or a schedule you set up starts it.
- **Waking agents and schedules start off.** You start the agent, as in the first guide. From v0.1.9 you can [let chytr wake it](/docs/features/agents#let-chytr-wake-your-agent).

Use your own host in place of `https://chytr.example.com`.

## Steps

### 1. Write down who you sell to

ICP stands for ideal customer profile. It is a short description of who you sell to, and every company is scored against it. Open **Organization → Workforce → Agents** (`/settings/agents`) and choose `larkfield-sales` for its **Runtime id**, then give the agent this prompt:

```bash
export RUNTIME=paste-the-runtime-id
```

```text
You are larkfield-sales. Propose an ideal customer profile with icp_propose_version.
Slug "independent-shops", name "Independent shops".
We sell to owner-run shops and hire businesses with 2 to 40 people.
Strong fit: the owner's name is on the site, the site is out of date, and customers would
book or buy online. Weak fit: the site was rebuilt in the last two years.
Rule out banks, credit unions and national chains.
```

This is the call it makes. The criteria are yours to shape. The agent reads them back as written, so plain sentences work.

```bash
mcp icp_propose_version "{\"slug\":\"independent-shops\",\"name\":\"Independent shops\",
  \"summary\":\"Owner-run shops and hire businesses with 2 to 40 people and a website that is out of date. Rules out banks, credit unions and national chains.\",
  \"criteria\":{
    \"who\":\"Owner-run shops and hire businesses with 2 to 40 people\",
    \"strong_fit\":[\"The owner's name is on the site\",\"The site is out of date\",\"Customers would book or buy online\"],
    \"weak_fit\":[\"The site was rebuilt in the last two years\"],
    \"rule_out\":[\"Banks and credit unions\",\"National chains\"]},
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

The profile is a draft until you approve it. Open **Inbox** (`/approvals`), choose **Activate ICP "Independent shops" v1** and choose **Approve**. The profile is now on **ICP** (`/marketing-icp`) as active.

![The card that activates the profile](/docs/guides/leads-to-conversations/icp-card.png)

To change it later, have the agent propose the same slug again. That makes version 2, and version 1 stays in force until you approve it.

### 2. Create the campaign

Open **Campaigns** (`/campaigns`) and choose **+ New**.

| Field | Value |
|---|---|
| Name | `Shops that need a new website` |
| Type | outbound marketing |
| Objective / goal | `Book a first call with independent shops whose website is out of date.` |
| Status | active |

Choose **Create**, then open the campaign. The drawer shows its id under its name:

```bash
export CAMPAIGN=paste-the-campaign-id
```

Attach the profile to the campaign:

```bash
mcp campaign_icp_set "{\"campaign_id\":\"$CAMPAIGN\",\"icp_ids\":[\"independent-shops\"],\"actor_runtime_id\":\"$RUNTIME\"}"
```

The reply starts `{"ok":true`. If it says `no ACTIVE ICP profile`, the card from step 1 is still waiting.

### 3. The agent adds and scores the companies

Give the agent this prompt:

```text
You are larkfield-sales. Find companies for the campaign "Shops that need a new website".
Read the profile first with icp_get (icp_id "independent-shops").
For each company:
1. Add it with campaign_member_add: name, domain, source_url (a page on the company's
   own site) and evidence (what you saw there). If the reply says skipped, leave it alone.
2. Score it against the profile. Write industry, employee_band, icp_id, icp_tier
   (A, B, C or DQ), fit_score (0 to 100), fit_reasons, icp_version_scored and
   fit_scored_at with entity_field_write.
3. If it is ruled out, set its member_status to disqualified and say why.
Use only what the page says. Do not contact anyone.
```

Our three companies are made up, so we gave the agent the list. These are the calls it makes for the first one.

Read the profile. Copy the `id` of the `profile` in the reply:

```bash
mcp icp_get '{"icp_id":"independent-shops"}'
export PROFILE=paste-the-profile-id
```

Add the company:

```bash
mcp campaign_member_add "{\"campaign_id\":\"$CAMPAIGN\",\"name\":\"Marrowby Toys\",\"domain\":\"marrowbytoys.example\",
  \"source_url\":\"https://marrowbytoys.example/about\",
  \"evidence\":\"Owner-run toy shop, six people. The opening hours page shows last winter's hours.\",
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

This creates the account and puts it on the campaign. No card appears, because a company on a list commits you to nothing. Look up the account's id:

```bash
mcp campaign_members_list "{\"campaign_id\":\"$CAMPAIGN\"}"
export ACCOUNT=paste-the-account_id
```

Write the score. `entity_field_write` takes one field at a time, so a small helper keeps it short:

```bash
field() { mcp entity_field_write "{\"table\":\"accounts\",\"id\":\"$ACCOUNT\",\"field\":\"$1\",\"value\":$2,\"actor_runtime_id\":\"$RUNTIME\"}"; }
field industry '"Toy shop"'
field employee_band '"1-10"'
field icp_id "\"$PROFILE\""
field icp_tier '"A"'
field fit_score 86
field fit_reasons '["Owner-run, six people","Opening hours page is a year out of date","Sells gifts that customers would order online"]'
field icp_version_scored 1
field fit_scored_at "\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\""
```

Each reply says `"applied":true`. The other two companies go the same way:

| Company | Industry | Tier | Score | Why |
|---|---|---|---|---|
| Marrowby Toys | Toy shop | A | 86 | Owner-run, and the site is out of date |
| Saltwhistle Kayak Hire | Kayak hire | B | 68 | Owner-run, books by phone only, but the site is newer |
| Dunmere Credit Union | Credit union | DQ | 0 | The profile rules out credit unions |

The agent takes the ruled-out company off the working list:

```bash
export ACCOUNT=paste-dunmeres-account_id
mcp campaign_member_update "{\"campaign_id\":\"$CAMPAIGN\",\"account_id\":\"$ACCOUNT\",\"member_status\":\"disqualified\",
  \"metadata_sdr\":{\"dq_reason\":\"Credit union. The profile rules it out.\"},\"actor_runtime_id\":\"$RUNTIME\"}"
```

Open **Accounts** (`/accounts`). The **ICP tier** column shows the result, and each account's drawer shows the score with its reasons.

![The three companies on Accounts with their tiers](/docs/guides/leads-to-conversations/accounts-scored.png)

![Marrowby Toys with its score and the reasons for it](/docs/guides/leads-to-conversations/account-score.png)

### 4. Approve the people

A company can join the list on its own. A person cannot: an agent never adds a contact without you. The agent files one card per person, for the A and B companies only. This is the card for Hester Pym:

```bash
export ACCOUNT=paste-marrowbys-account_id
mcp approval_create "{\"table\":\"contacts\",
  \"title\":\"Add contact: Hester Pym, Marrowby Toys\",
  \"summary\":\"Owner. Her name and address are on the shop's About page.\",
  \"fields\":{\"full_name\":\"Hester Pym\",\"title\":\"Owner\",\"email\":\"hester@marrowbytoys.example\",\"account_id\":\"$ACCOUNT\"},
  \"metadata\":{\"match_evidence\":\"No contact with this name or email.\",
    \"irac\":{\"issue\":\"Add Hester Pym as the contact for Marrowby Toys?\",
      \"rules\":[\"The profile wants the owner\"],\"analysis\":[\"Named as owner on the About page\"],\"conclusion\":\"Add her\"}},
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

`irac` is the reasoning you see on the card: the question, the rules, the analysis and the conclusion. `match_evidence` says the agent looked for a duplicate. The card is refused without them.

Open **Inbox** and choose **Approve** on both cards: Hester Pym, and Corin Blythe of Saltwhistle Kayak Hire.

![The card that adds Hester Pym](/docs/guides/leads-to-conversations/contact-card.png)

The contacts now exist. The agent reads the decisions and finds each new id in the card's `metadata`, under `on_approve_result`:

```bash
mcp approval_list '{"status":"approved"}'
export CONTACT=paste-the-new-contact-id
```

The rest of the page shows the calls for Hester. For Corin the agent makes the same calls with his ids. It adds each person to the campaign:

```bash
mcp campaign_member_add "{\"campaign_id\":\"$CAMPAIGN\",\"contact_id\":\"$CONTACT\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

### 5. Read and approve the first message

Ask the agent for the messages:

```text
Write a first message to each contact on the campaign. Under 60 words, plain words,
one thing you saw on their own site, one question. Sign it from Teo.
File each one as a card with approval_create, item_type "sdr_draft". Do not send anything.
```

```bash
mcp approval_create "{\"item_type\":\"sdr_draft\",
  \"title\":\"First message to Hester Pym, Marrowby Toys\",
  \"summary\":\"To: hester@marrowbytoys.example\nSubject: Your winter opening hours\n\nHi Hester,\n\nThe Marrowby Toys site still shows last winter's opening hours. We look after websites for small shops, and that is the kind of thing we keep right.\n\nWould a short call be useful?\n\nTeo\nLarkfield Studio\",
  \"metadata\":{\"contact_id\":\"$CONTACT\",\"campaign_id\":\"$CAMPAIGN\"},
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

Two cards arrive in the **Inbox**. Choose **Show more** on a card to read the whole message.

| Button | What it does |
|---|---|
| **Approve** | Records your yes. It sends nothing. |
| **Reject** | Records your no. Write the reason in **Note** first, and the agent can read it. |
| **Dismiss** | Removes the card. Nothing changes. |

![A first message waiting for approval](/docs/guides/leads-to-conversations/message-card.png)

Choose **Approve** on both.

One limit to know: a key that can file these cards can also resolve them. chytr refuses an agent that tries to approve a new contact or a new deal. It does not refuse one that approves a message card or a profile. The card records who decided. What keeps a message from going out is that you are the one who sends it.

### 6. Send it, and set the follow-up date

Copy each message from its card into your own email and send it. Then tell the agent:

```text
I sent both first messages today. Record each one, mark the contacts as contacted, and
create a follow-up task for each, due in one week. Ask me to start the follow-ups.
```

It records the sent email and links it to the contact:

```bash
mcp activity_create "{\"type\":\"email\",\"source\":\"manual\",\"source_id\":\"hester-first-message\",
  \"summary\":\"Sent to Hester Pym: Your winter opening hours\",
  \"content\":\"First message, as approved. Sent by Teo.\",
  \"occurred_at\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"actor_runtime_id\":\"$RUNTIME\"}"
export ACTIVITY=paste-the-id
mcp mention_add "{\"activity_id\":\"$ACTIVITY\",\"entity_type\":\"contact\",\"entity_id\":\"$CONTACT\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp campaign_member_update "{\"campaign_id\":\"$CAMPAIGN\",\"contact_id\":\"$CONTACT\",\"member_status\":\"contacted\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

It creates the follow-up. `DUE` is the date one week from today, worked out for Linux or a Mac:

```bash
export DUE=$(date -d "+7 days" +%Y-%m-%d 2>/dev/null || date -v+7d +%Y-%m-%d)
mcp task_create "{\"title\":\"Follow up with Hester Pym, Marrowby Toys\",
  \"description\":\"If she has not replied, draft a second, shorter message and file it as a card. Do not send it. If she has replied, cancel this task.\",
  \"assignee_type\":\"agent_runtime\",\"assignee_id\":\"$RUNTIME\",\"due_date\":\"$DUE\",
  \"campaign_id\":\"$CAMPAIGN\",\"contact_ids\":[\"$CONTACT\"],\"actor_runtime_id\":\"$RUNTIME\"}"
export TASK=paste-the-id
mcp task_update "{\"task\":\"$TASK\",\"metadata\":{\"work_kind\":\"non_code\"},\"actor_runtime_id\":\"$RUNTIME\"}"
```

The second call marks the task as non-code work, for the reason the first guide gives in its step 4. With both follow-ups created, the agent asks to start them on one card:

```bash
export OTHER_TASK=paste-the-id-of-corins-follow-up
mcp task_request_promote "{\"task_ids\":[\"$TASK\",\"$OTHER_TASK\"],\"actor_runtime_id\":\"$RUNTIME\"}"
```

Open **Inbox** and choose **Start task**. The card has a warning that `larkfield-sales` cannot run. It means chytr has no pickup routine to wake this agent with. The steps here do not need one. Both tasks move to **Todo** on **Work** (`/tasks`) and wait there. The board does not show due dates. Open a task and choose **Details** to see its date.

![Both follow-ups in Todo, with the due date in Details](/docs/guides/leads-to-conversations/follow-up-due.png)

### 7. The follow-up comes due

A week passes and Hester has not replied. Start the agent with this prompt. Use it every morning if you like; on a quiet day it finds nothing.

```text
You are larkfield-sales. Call task_list with status "todo". Take only tasks assigned to
you whose due_date is today or earlier. For each: work_clock_in, task_pickup, do what the
description says, then work_item_checkin with outcome "submitted".
```

To try this without waiting a week, set the date to today:

```bash
mcp task_set_due "{\"task_id\":\"$TASK\",\"due_date\":\"$(date +%Y-%m-%d)\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

The agent finds the task and claims it. `task_list` returns every task in Todo, so the agent checks each `due_date` itself. `WORK_ITEM` is the `work_item_id` in the `task_list` reply:

```bash
mcp task_list '{"status":"todo"}'
export WORK_ITEM=paste-the-work_item_id
mcp work_clock_in "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp task_pickup "{\"work_item_id\":\"$WORK_ITEM\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

It files the second message and finishes the task:

```bash
mcp approval_create "{\"item_type\":\"sdr_draft\",
  \"title\":\"Second message to Hester Pym, Marrowby Toys\",
  \"summary\":\"To: hester@marrowbytoys.example\nSubject: Re: Your winter opening hours\n\nHi Hester,\n\nThe winter hours are still up on the Marrowby Toys site. If now is a bad time, no problem at all.\n\nTeo\nLarkfield Studio\",
  \"metadata\":{\"contact_id\":\"$CONTACT\",\"campaign_id\":\"$CAMPAIGN\"},
  \"actor_runtime_id\":\"$RUNTIME\"}"
mcp work_item_checkin "{\"work_item_id\":\"$WORK_ITEM\",\"outcome\":\"submitted\",\"note\":\"No reply on record. Second message drafted and filed as a card. Not sent.\",\"evidence\":{\"no_pr\":true,\"summary\":\"One draft card for Hester Pym.\"},\"actor_runtime_id\":\"$RUNTIME\"}"
```

```json
{"ok":true,"to":"done","from":"doing","kind":"build","next":{},"outcome":"submitted"}
```

The task goes straight to **Done**. The message card is the decision, so the task does not need its own.

Read the card, choose **Approve**, send the message and have the agent record it as in step 6. If you want a third message, have it create the next dated task too.

### 8. A reply becomes a deal

Hester writes back. Give the agent her reply:

```text
Hester Pym replied: "Yes, the hours are wrong. Could we have a quick call on Thursday?"
Record the reply, mark her as engaged, and propose a deal named
"Marrowby Toys: new website" at stage Discovery, linked to the campaign.
```

```bash
mcp activity_create "{\"type\":\"email\",\"source\":\"manual\",\"source_id\":\"hester-reply\",
  \"summary\":\"Reply from Hester Pym: asks for a call on Thursday\",
  \"content\":\"Yes, the hours are wrong. Could we have a quick call on Thursday?\",
  \"occurred_at\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"actor_runtime_id\":\"$RUNTIME\"}"
export ACTIVITY=paste-the-id
mcp mention_add "{\"activity_id\":\"$ACTIVITY\",\"entity_type\":\"contact\",\"entity_id\":\"$CONTACT\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp campaign_member_update "{\"campaign_id\":\"$CAMPAIGN\",\"contact_id\":\"$CONTACT\",\"member_status\":\"engaged\",\"actor_runtime_id\":\"$RUNTIME\"}"
mcp approval_create "{\"table\":\"deals\",
  \"title\":\"New deal: Marrowby Toys: new website\",
  \"summary\":\"Hester Pym asked for a call on Thursday.\",
  \"fields\":{\"name\":\"Marrowby Toys: new website\",\"stage\":\"Discovery\",\"account_id\":\"$ACCOUNT\",\"campaign_id\":\"$CAMPAIGN\"},
  \"metadata\":{\"match_evidence\":\"No open deal on this account.\",
    \"irac\":{\"issue\":\"Open a deal for Marrowby Toys?\",\"rules\":[\"A reply that asks for a call is a deal\"],
      \"analysis\":[\"She confirmed the problem and named a day\"],\"conclusion\":\"Open it at Discovery\"}},
  \"actor_runtime_id\":\"$RUNTIME\"}"
```

Open **Inbox** and choose **Approve** on **New deal: Marrowby Toys: new website**. The deal is on **Deals** (`/sales`) in **Discovery**.

## When a step is rejected or stuck

### A company comes back `skipped`

`campaign_member_add` checks every company before it adds it. If the company is already on the campaign, the reply is `"skipped":true` with `"verdict":"skip_existing_member"`, and nothing is added twice. If you marked the account's **Relationship** as a customer or a partner, the verdict is `skipped_relationship`, so the campaign does not write to people you already work with.

### `account_fit_score` returns `llm_scoring_failed`

```json
{"ok":false,"error":"llm_scoring_failed","message":"XAI_API_KEY not configured","icp_slug":"independent-shops"}
```

chytr has a scoring tool of its own, and it needs an xAI key, which a new install does not have. This guide does not use it: the agent scores the company and writes the fields itself. To use the tool, add the key under **Organization → Administration → Integrations** and call `account_fit_score`. We did not test it with a key.

### You reject a message

Write what to change in **Note** and choose **Reject**. The card is closed and the task, if there is one, does not reopen. Tell the agent to look:

```bash
mcp approval_list '{"status":"rejected"}'
```

Your note is in `decision_notes`. The agent files a new card with the changes.

### Somebody asks you to stop

Tell the agent. It sets the person to `disqualified` on the campaign and cancels the open follow-up, so no more drafts are written. In our run Corin Blythe asked:

```bash
export CONTACT=paste-corins-contact-id
mcp campaign_member_update "{\"campaign_id\":\"$CAMPAIGN\",\"contact_id\":\"$CONTACT\",\"member_status\":\"disqualified\",\"metadata_sdr\":{\"dq_reason\":\"Asked us not to write again.\"},\"actor_runtime_id\":\"$RUNTIME\"}"
mcp task_cancel "{\"task_id\":\"$OTHER_TASK\",\"reason\":\"He asked us not to write again.\",\"actor_runtime_id\":\"$RUNTIME\"}"
```

### The due date passed and nothing happened

The date does not start anything, on v0.1.9 either. Run the step 7 prompt. Or, from v0.1.9, [turn on agent wake-ups](/docs/features/agents#let-chytr-wake-your-agent) and add a [schedule](/docs/features/routines#schedules-on-a-self-hosted-install) that gives the agent a task with that prompt each morning.

### **+ New ICP** on the ICP screen fails

On v0.1.7 and v0.1.9 the form on the ICP screen ends in an error on a new install: `requested_by "cockpit:icp-profiles" is not a registered actor`. It also leaves a draft behind with no card to approve. That is why step 1 goes through the agent. If you already tried the form, run step 1 anyway: the agent's proposal becomes version 2, and approving it works. In step 3, write `2` for `icp_version_scored`.

### `insufficient_scope`

The key is missing a scope the tool needs. [MCP tools](/docs/reference/mcp-tools) lists the scope for every tool.

## Finished result

The deal is on **Deals** in **Discovery**, linked to Marrowby Toys and to the campaign.

![The deal, linked to the account and the campaign](/docs/guides/leads-to-conversations/deal.png)

**Pipeline** (`/pipeline`) shows where everybody stands: Hester is **engaged**, Corin and the credit union are **disqualified**. The two companies you wrote to stay **targeted**, the status they got when they joined the campaign, because the messages went to the people.

![Everybody on the campaign and their status](/docs/guides/leads-to-conversations/pipeline.png)

The agent did the scoring, the drafts and the records. You decided who to sell to, which people to add, what was sent and when a lead became a deal. To take the deal further, continue with [Run a deal from first call to signed SOW](/docs/guides/deal-to-signed-sow).

## Features used

- [ICP](/docs/features/icp): the profile the companies are scored against, and its approval.
- [Campaigns](/docs/features/campaigns): the list of companies and people, and the duplicate check.
- [Accounts](/docs/features/accounts): each company, with its tier, score and reasons.
- [Contacts](/docs/features/contacts): the people you approved, with the emails on their record.
- [Approvals](/docs/features/approvals): every card, and which ones an agent cannot approve.
- [Tasks](/docs/features/tasks): the follow-ups and their due dates.
- [Activities](/docs/features/activities): the sent messages and the reply.
- [Deals](/docs/features/deals): where the reply ends up.
- [MCP tools](/docs/reference/mcp-tools): every call on this page and the scope each one needs.
