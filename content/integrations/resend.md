---
name: Resend
title: "Resend newsletters by AI agents: draft, approve and send them in chytr, a self-hosted business OS"
description: Send a newsletter through your own Resend account. An agent drafts an issue, a person approves it, a test copy comes first, then it goes to your list. Run on a clean install against a stand-in for Resend, not live Resend.
summary: An agent drafts a newsletter issue, you approve it, and it goes to your list after a test copy. Tested against a stand-in for Resend, not live Resend.
order: 8
status: published
checked_on: v0.1.9
docs:
  - self-host/newsletter
  - features/campaigns
  - features/contacts
  - features/approvals
  - features/content
  - features/integrations
  - features/queues
---

# Resend and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

With Resend connected, an agent can draft a newsletter issue and ask you to approve it. If you say yes, chytr sends it through your own Resend account. No issue goes out without a person's approval. People who sign up on your website become contacts in chytr.

**Tested only against a stand-in for Resend, not live Resend.** We ran these steps on a new install of chytr v0.1.9. A small program on our own computer answered in place of Resend, and no real email was sent. The release itself was also tested without a live Resend account.

| Part | Tested for this page |
|---|---|
| Saving the settings, a signup, the sending list, drafting, approving, turning sending on, the test copy, the send to the list, an unsubscribe | Yes, against the stand-in |
| Verifying a domain, creating the API key, the segment and the webhook in Resend | **Not tested yet.** These steps come from Resend's docs and the release docs |
| An email from the real Resend in a real inbox | **Not tested yet** |

The screenshots are from that install. It uses the made-up company from the guides, Larkfield Studio. The app still shows its older name, Cockpit, in the corner.

## What it does in chytr

1. Someone signs up on your website. They become a contact in chytr and a member of your newsletter campaign, and they get a welcome email.
2. An agent writes an issue and asks for approval, with a time.
3. A card shows you the text, who gets it and the time. You approve or reject it.
4. A background job looks every 15 minutes for approved issues that are due. It sends a test copy to your own address first, then the issue to your list.
5. When someone unsubscribes, Resend leaves them out of later issues and tells chytr. chytr marks the contact, and nobody can add that person to a newsletter list by hand. They can sign up again themselves.

## What you need

- chytr v0.1.9 or later, and a user who can sign in as an admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- A Resend account, and a domain whose DNS records you can change.
- A postal address for your company. Every issue has it in the footer, and chytr refuses to send without it.
- An agent that can reach your install. We used Claude Code on the same computer; [the Claude page](/integrations/claude) shows how to connect it.

Resend's [limits page](https://resend.com/docs/knowledge-base/account-quotas-and-limits), read on 31 December 2026, lists for the free plan:

| Kind of email | Free plan |
|---|---|
| Newsletter issues to a list (Resend calls this marketing email) | No limit on emails, up to 1,000 contacts a month |
| Single emails, such as the welcome email and the test copy | 100 a day, 3,000 a month |

## Set it up

### 1. Prepare Resend

**Not tested yet.** These steps come from Resend's [domain](https://resend.com/docs/add-a-domain), [API key](https://resend.com/docs/create-an-api-key), [segment](https://resend.com/docs/dashboard/segments/introduction) and [webhook](https://resend.com/docs/webhooks/create-webhook) pages, and from the release docs.

1. On **Domains**, choose **Add Domain** and enter your domain. Copy the records Resend shows to your DNS provider. Resend says a domain is often verified within 15 minutes, and that DNS changes can take up to 72 hours.
2. Create an API key with full access. A key with **Sending access** can only send emails, and chytr also has to manage contacts.
3. On **Segments**, choose **Create Segment**. A segment is the list your issues go to. Copy its ID from the menu next to it.
4. On a hosted install, open **Webhooks**, choose **Add Webhook** and enter the address below. Pick the events `contact.updated`, `contact.deleted`, `email.bounced` and `email.complained`. The signing secret is on the webhook's details page.

   ```text
   https://<your-project-ref>.supabase.co/functions/v1/newsletter-webhook
   ```

Resend cannot reach an install on your own computer, so on a local install the webhook does not work by itself. See [Limits](#limits).

### 2. Enter your company's address

Open **Organization settings** (`/settings/organization`). Fill in the legal name, the address, the city, the state or region and the postal code, and choose **Save**.

### 3. Create the newsletter campaign

A newsletter in chytr is a campaign with a Resend segment. Its members are your readers.

1. Open **Campaigns** (`/campaigns`) and choose **+ New**. Give it a name, choose the type **internal initiative** and the status **active**, and choose **Create**.
2. Open the campaign. Under **Sending list: not set**, paste the segment ID and choose **Save**.
3. Copy the campaign's id. It is the long code under its name.

### 4. Save the Resend settings in chytr

Open **Organization → Administration → Integrations** (`/settings/integrations`). Next to **Resend**, choose **Set up**.

| Field | What to enter |
|---|---|
| API key | The key from step 1 |
| Webhook signing secret | The secret from step 1. Leave it empty without a webhook |
| From address | A name and an address on your verified domain, such as `Larkfield Studio <news@mail.larkfield.example>` |
| Reply-to address | Optional |
| Newsletter campaign | The campaign id from step 3, not its name |
| Test recipient | Your own address |
| Signup secret | A long random text you make up. Only needed for signups from your website |

![The Resend settings, with the keys still empty](/integrations/resend/settings.png)

Choose **Add Resend**. Saving sends nothing. Paste keys only on this screen, never in a task, a comment or a chat with an agent.

### 5. Let people sign up

Your website's server sends each signup to chytr. Do this from the server, not from the page in the browser, because the request holds the signup secret. We sent this one by hand:

```bash
curl -X POST "http://127.0.0.1:54321/functions/v1/newsletter-subscribe" \
  -H "content-type: application/json" \
  -H "x-newsletter-signup-secret: $SIGNUP_SECRET" \
  -d '{"email":"hester@marrowbytoys.example","consent":true,"consent_source":"footer form"}'
```

On a hosted install, use your project's address in place of `http://127.0.0.1:54321`.

Hester became a contact and a member of the campaign, on the list for the next issue. The contact has the status `needs-review`, a label for you that blocks nothing. A signup holds no name, so **Contacts** shows a long code in its place until you edit it.

**chytr sent the welcome email at once**, in our test to the stand-in. It does not wait for an approval or for the jobs in step 7. A request without `"consent": true`, or with a wrong secret, was refused.

You can also add contacts by hand with **Add contacts** on the campaign. They get no welcome email.

### 6. Let an agent draft a test issue

Create a key for the agent on **API Keys** (`/settings/keys`), as an admin. Tick `campaigns:read`, `campaigns:write`, `approvals:write` and `work:read`. Untick the five that are ticked from the start (`accounts:read`, `contacts:read`, `activities:read`, `mentions:read` and `rag:read`); this job does not need them. Connect the agent with the key.

The first issue must go to your own address only. Give the agent a prompt like this one. Change the subject, and replace the time with one that leaves you time to approve:

```text
Use only the chytr MCP tools.
1. Call newsletter_setup_status. If anything is missing, tell me and stop.
2. Write a short newsletter issue for our clients, at most 120 words: we test every
   client site on a slow phone connection before launch, and how they can try it
   themselves. Markdown, one heading, no links.
3. Call content_item_draft with content_type "newsletter", a subject line as title,
   the text as body, and send_to "me".
4. Call content_item_request_approval with that item_id, a one-line reason and
   scheduled_for "2027-01-05T10:00:00-08:00".
5. Tell me the subject and what is waiting for me.
```

Claude Code wrote the issue, asked for approval, and pointed out that sending was still off.

Then open **Inbox** (`/approvals`). The card says that the issue goes only to your test address. Choose **Approve** or **Reject**. The page waits a few seconds before it saves your choice, so leave it open until the card is gone.

### 7. Turn newsletter sending on

Sending is off on a new install. There are two jobs:

| Job | What it does |
|---|---|
| `resend-publisher-tick` | Sends approved issues that are due, every 15 minutes |
| `newsletter-list-sync-tick` | Copies people you add by hand to the segment, every minute. Sends no email |

There are two ways to turn them on:

- Open **Organization → Administration → Queues** (`/queue`), find the job, open the menu at the end of its row and choose **Resume**.
- Or ask your agent to call `background_job_propose` with the job's name as `jobname` and a reason. Then approve the cards. We did it this way.

An approved issue that is already late goes out on the next run, so first look for issues with the status `scheduled` on **Content** (`/marketing-content`).

In our run, the test issue was approved for 21:36 and went to the stand-in at 21:45, the next run. This is the email the stand-in got:

![The test copy, with the issue text, the postal address and an unsubscribe link in the footer](/integrations/resend/test-copy.png)

### 8. Send an issue to the list

Once a test was sent, the agent can ask for the whole list. Use the same prompt with `send_to "list"`. Before the test, chytr refused with "The first newsletter goes to your own address only."

First look at who is on the list. Open the campaign and find **Sending list**:

![The sending list, with two people on the list and one skipped because she unsubscribed](/integrations/resend/sending-list.png)

Then approve the card. It names the campaign and says that a test copy goes to you too.

![The approval card for an issue that goes to everyone in the segment](/integrations/resend/issue-card.png)

The test copy and the issue go out in the same run, so the copy gives you no time to stop the issue. To read it in your inbox first, send the same text with `send_to "me"` and wait for it before you ask for the list.

Open **Content** (`/marketing-content`) to see that it went out. Our issue was approved for 21:51 and went out at 22:00.

![The Content board with both issues published](/integrations/resend/content-board.png)

We made the calls for this second issue ourselves with the agent's key; Claude Code wrote only the first one. The cancelled row is a draft from before the setup was finished. When we asked for approval of it, chytr refused and listed the missing settings.

## What it can access

- **Your Resend account, with full access.** The API key can do anything in that account. chytr uses it to add, change and look up contacts, to add them to the segment and take them off, and to send emails and issues.
- **The agent never gets the Resend key.** It works with a chytr key. The API key, the webhook secret and the signup secret are kept on the server in Supabase Vault. The app shows only their last four characters.
- **The agent's key can draft and ask, not approve.** With its key we tried to approve an issue, and chytr answered that this is "a human-only approval class".
- **A changed issue needs a new approval.** We changed the subject of an approved issue, and it went back to **Drafted**.
- **The signup address of your install is open to the internet** on a hosted install. It accepts only requests with your signup secret.
- Resend gets your readers' email addresses and the text of each issue.

## Limits

- **Tested only against a stand-in for Resend, not live Resend.** Send your first real issue to your own address, and read it in your inbox before you write to the list.
- **Newsletter sending is off on a new install**, and so are agent wake-ups. You start the agent yourself, or set up a [schedule](/docs/features/routines#schedules-on-a-self-hosted-install).
- **The welcome email needs no approval.** It goes to everyone who signs up, as soon as Resend is set up.
- **Resend cannot reach a local install.** Unsubscribes, bounces and spam complaints then do not arrive in chytr. We signed an unsubscribe message ourselves and sent it to the install: the contact was marked, and a message with a wrong signature was refused.
- **Resend, not chytr, leaves out people who unsubscribed.** chytr sends an issue to the whole segment, and Resend's docs say that unsubscribed contacts do not get it. In our test the stand-in had no unsubscribe on record, only chytr did, and it counted that person in the send.
- An issue goes out on the next 15-minute run after its time, not at the exact minute. A sent issue cannot be taken back.
- The body is simple Markdown: headings, paragraphs, bold, links and bulleted lists. A numbered list stays plain lines, and Markdown images are not supported.
- We did not run bounces, spam complaints, HTML issues or large lists for this page.
- We tested a local install only, not a hosted one.

## Related docs and guides

- [Newsletter setup](/docs/self-host/newsletter): what stops a send, the states of the sending list and the rules for opt-outs.
- [Campaigns](/docs/features/campaigns): the campaign that holds your readers.
- [Contacts](/docs/features/contacts): where signups arrive and opt-outs show.
- [Approvals](/docs/features/approvals): the cards that wait for a person.
- [Content](/docs/features/content): the board, and the tools an agent uses to draft.
- [Queues](/docs/features/queues): the background jobs and how to turn them on.
- [Integrations](/docs/features/integrations): the screen that holds the settings.
- [All integrations](/integrations)

*Resend is a trademark of its owner. chytr is an independent project and is not affiliated with or endorsed by Resend.*
