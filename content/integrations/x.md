---
name: X
title: "X (Twitter) posts by AI agents: draft, approve and schedule them in chytr, a self-hosted business OS"
description: Connect an X profile to chytr with your own X developer app. An agent drafts a post, a person approves it, and it goes out at its set time. Run on a clean install against a stand-in for X, not live X.
summary: An agent drafts an X post, you approve it, and it goes out at its set time. Tested against a stand-in for X, not live X.
order: 5
status: published
checked_on: v0.1.9
docs:
  - self-host/x
  - features/approvals
  - features/integrations
  - features/content
  - features/routines
  - guides/how-we-run-our-marketing
---

# X and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

With X connected, an agent can draft a post for your profile and ask you to approve it. If you say yes, chytr posts it at the time on the card. Without a person's approval, nothing is posted.

**Tested only against a stand-in for X, not live X.** We ran these steps on a new install of chytr v0.1.9. A small program on our own computer answered in place of X, and no real post was made.

| Part | Tested for this page |
|---|---|
| Saving the app's keys, drafting, approving, turning posting on, posting on schedule | Yes, against the stand-in |
| Creating the X app, buying credits, signing in on X's own page | **Not tested yet.** These steps come from X's docs and the release docs |
| A post on the real X | **Not tested yet** |

The screenshots are from that install. It uses the made-up company from the guides, Larkfield Studio, and a made-up profile, `larkfield_test`. The app still shows its older name, Cockpit, in the corner.

## What it does in chytr

1. An agent writes a post and asks for approval, with a time.
2. A card shows you the text, the profile and the time. You approve or reject it.
3. A background job looks every five minutes for approved posts that are due, and sends them to X.
4. The **Content** board shows the post as published, with its link.

In our run, Claude Code wrote a post about testing websites on a slow phone connection and asked for approval. We approved it, turned posting on, and the job sent it to the stand-in.

## What you need

- chytr v0.1.9 or later, and a user who can sign in as an admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- An X account, and a developer account made from it. You create your own X app; chytr does not come with one.
- Credits for the X API. X has no subscription for this: you buy credits first, and each request uses some.
- An agent that can reach your install. We used Claude Code on the same computer; [the Claude page](/integrations/claude) shows how to connect it.

X's [price page](https://docs.x.com/x-api/getting-started/pricing), read on 31 December 2026, lists:

| Request | Price |
|---|---|
| Creating a post | $0.015 |
| Creating a post that has a link in it | $0.20 |

Prices can change. X also lets you set the most you can spend in a billing cycle.

## Set it up

### 1. Create an X app

**Not tested yet.** These steps come from X's [Getting access](https://docs.x.com/x-api/getting-started/getting-access) and [Apps](https://docs.x.com/fundamentals/developer-apps) pages, and from the release docs.

1. Sign in at [console.x.com](https://console.x.com) with your X account and accept the developer agreement.
2. Create an app. Give it a name, a description and a use case.
3. In the app's sign-in settings, choose **Web App** or **Automated App / Bot**. Only these types get a client secret, and chytr needs one.
4. Add the callback URL from step 2 below. X compares it character by character.
5. Copy the **Client ID** and the **Client Secret** for OAuth 2.0. X shows them once.
6. Buy credits.

The release docs also tell you to set the app to **Read and write**. X's docs describe that setting for older apps only. If your console shows it, choose **Read and write**.

### 2. Save the keys in chytr

Open **Organization → Administration → Integrations** (`/settings/integrations`).

1. At the bottom, under **Shared settings**, find **OAuth signing** and choose **Configure**, then **Generate**. It is saved at once, and you do not need to copy it. You do this once per install.
2. Under **Social & marketing**, open the arrow next to **X**. **Redirect address** is the callback URL for your X app. Choose **Copy**.
3. Next to **Client ID**, choose **+ Add**, paste it and choose **Save changes**. Do the same for **Client secret**.

![The X settings, with the redirect address and empty fields for the client ID and secret](/integrations/x/app-keys.png)

The address in the picture has our test port. Yours has `54321` on a local install with default ports.

Paste the secret only on this screen. Do not put it in a task, a comment or a chat with an agent.

### 3. Connect a profile

Choose **Add account**, then **Continue with X**. X asks you to approve reading, posting, uploading media, bookmarks and likes. Then you come back to chytr and the profile is listed under **Accounts**.

In our test the stand-in answered instead of X's page. The way back to chytr and the saved profile are tested; X's own page is not.

If the app does not run on port 3000, first set the function secret `OAUTH_UI_RETURN_ORIGINS` to the address you open chytr at. We had to, because our install used another port.

### 4. Let an agent draft a post

Create a key for the agent on **API Keys** (`/settings/keys`), as an admin. Tick only `campaigns:read`, `campaigns:write` and `approvals:write`, and connect the agent with it.

Then give the agent a prompt like this one. Change the subject, and set the time a little ahead:

```text
Use only the chytr MCP tools.
1. Write one X post of at most 200 characters: we test every client site on a slow
   phone connection before launch. No links, no hashtags, no @names.
2. Call content_item_draft with content_type "x_post", a short title and the text in body.
3. Call content_item_request_approval with that item_id, a one-line reason and
   scheduled_for "2027-01-15T10:00:00-08:00".
4. Tell me the text and what is waiting for me.
```

Nothing is sent at this point. When we asked for approval of a text of 350 characters, chytr refused and named the limit, 280.

### 5. Approve the post

Open **Inbox** (`/approvals`). The card shows the text, the profile and the time.

![The approval card for an X post, with the text, the profile and the time](/integrations/x/post-card.png)

Choose **Approve** to schedule it, or **Reject** to put it back to a draft. The page waits a few seconds before it saves your choice, so leave it open until the card is gone.

An agent cannot do this step. Ours tried to approve its own card, and chytr answered that this is "a human-only approval class".

### 6. Turn posting on

Posting is off on a new install. The job is called `x-publisher-tick`. There are two ways to turn it on:

- Open **Organization → Administration → Queues** (`/queue`), find `x-publisher-tick`, open the menu at the end of its row and choose **Resume**.
- Or ask your agent to call `background_job_propose` with the job name `x-publisher-tick` and a reason. Then approve the card. We did it this way.

![The card that asks to turn on the X posts job](/integrations/x/job-card.png)

We left posting off on purpose at first. An approved post waited past its time, and nothing was sent. After we approved the card, the post went out on the next run. So a post that is already late goes out soon after you turn posting on. Look at what is waiting first.

### 7. Check that it went out

Open **Content** (`/marketing-content`). The post is **Published**.

![The Content board with both test posts published](/integrations/x/content-board.png)

In our run, two posts were due at 18:12 and 18:18. The job was on from 18:16, and both went to the stand-in at 18:20, with the text we had approved. The pictures show the second one on the card and both on the board. The link on the board has the form of a link on X, but in our test it leads nowhere, because no real post exists.

The X settings on the Integrations screen show whether posting is on, how many posts were used today, how many are waiting, and the last error.

![The X settings after the test, with posting on and two of ten posts used](/integrations/x/posting-on.png)

## What it can access

- **Your X profile, within what you approved at X:** reading, posting, media, bookmarks and likes. To end it, choose **Disconnect** next to the profile. chytr then asks X to cancel the access; in our test the stand-in got that request.
- **The agent never gets the X keys.** It works with a chytr key. The client secret and the X sign-in are kept on the server in Supabase Vault, and the secret is not shown again.
- **The agent's key can draft and ask, not approve.** It can also change or cancel a post that has not been sent.
- **A changed post needs a new approval.** We changed the text of an approved post, and it went back to **Drafted**.
- The release also has tools that let an agent search X and read your timeline. They need another scope and are not covered here. [X setup](/docs/self-host/x#read-x-from-an-agent) has them.

## Limits

- **Tested only against a stand-in for X, not live X.** On your first real post, stay close and look at the profile.
- **Posting is off on a new install**, and so are agent wake-ups. You start the agent yourself, or set up a [schedule](/docs/features/routines#schedules-on-a-self-hosted-install).
- A post goes out on the next five-minute run after its time, not at the exact minute.
- A new install stops at 10 posts a day for all profiles together. Each reply in a thread and each repost counts. You change the number in the X settings; 0 stops posting.
- A sent post cannot be taken back from chytr. Delete it on X.
- We tested single posts with text only. Threads, reposts, images and the daily limit are in the release docs; we did not run them for this page.
- X has rules for automated accounts, such as a label on the profile and a line in the bio that says who runs it. Read X's [developer guidelines](https://docs.x.com/developer-guidelines) and decide whether they apply to your profile.
- We tested a local install only, not a hosted one.

## Related docs and guides

- [X setup](/docs/self-host/x): threads, images, the daily limit and what each error means.
- [Approvals](/docs/features/approvals): the cards that wait for a person.
- [Integrations](/docs/features/integrations): the screen that holds the keys and the profile.
- [Content](/docs/features/content): the board, and the tools an agent uses to draft.
- [Routines](/docs/features/routines): give an agent drafting work on a schedule.
- [How we run our marketing with chytr](/docs/guides/how-we-run-our-marketing): a real X post, from three drafts to live.
- [All integrations](/integrations)

*X is a trademark of X Corp. chytr is an independent project and is not affiliated with or endorsed by X.*
