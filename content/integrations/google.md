---
name: Google
title: "Gmail and Google Calendar for AI agents: a read-only copy in chytr, a self-hosted business OS"
description: Connect Gmail and Google Calendar to chytr with your own Google app. Mail and events are copied every hour, read-only, so an agent can work from them. Run on a clean install against a stand-in for Google, not a real account.
summary: Gmail and Calendar come in every hour, read-only, through your own Google app, so agents can work from them. Tested against a stand-in for Google, not a real account.
order: 7
status: published
checked_on: v0.1.9
docs:
  - self-host/google
  - features/integrations
  - features/activities
  - features/calendar
  - features/meetings
---

# Google and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

With Google connected, chytr copies your recent email and calendar events into your own database every hour. An agent can then see who wrote and which meetings are coming up. chytr only reads. It does not send mail and does not change your calendar.

**Google Drive is not part of this.** chytr v0.1.9 does not ask for Drive and does not read files from it.

**Tested only against a stand-in for Google, not a real Gmail account.** We ran these steps on a new install of chytr v0.1.9. A small program on our own computer answered in place of Google, with made-up mail and events.

| Part | Tested for this page |
|---|---|
| Saving the app's keys, the way back from the sign-in, the hourly sync, a sign-in that ends, disconnecting | Yes, against the stand-in |
| Creating the Google app and approving access on Google's own page | **Not tested yet.** These steps come from Google's docs and the release docs |
| Mail and events from a real Google account | **Not tested yet** |

The screenshots are from that install. It uses the made-up company from the guides, Larkfield Studio. The app still shows its older name, Cockpit, in the corner.

## What it does in chytr

| From | What arrives | Where you see it |
|---|---|---|
| Gmail | One entry for each email thread with mail in the last 30 days, holding its newest message. New mail follows every hour | **Activities** |
| Google Calendar | Events in your main calendar, from 30 days ago to a year ahead | **Calendar**. Past events are also in **Activities** |
| Both | A contact for each new person, and an account for each new company domain | **Contacts** and **Accounts** |
| Google Drive | Nothing | |

In our run, the sync started at 21:00 by itself. Less than two minutes later, three email threads, two events, three contacts and three accounts were there. A thread from 45 days ago, an event from 60 days ago and one 500 days ahead were left out, as they should be.

## What you need

- chytr v0.1.9 or later, and a user who can sign in as an admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- A Google account that can create a project in Google Cloud. You make your own Google app; chytr does not come with one.

The sync does not use a paid AI model.

## Set it up

### 1. Create a Google app

**Not tested yet.** These steps come from Google's docs on [the consent screen](https://developers.google.com/workspace/guides/configure-oauth-consent) and [OAuth clients](https://support.google.com/cloud/answer/15549257), read on 31 December 2026, and from the release docs.

1. Open the [Google Cloud console](https://console.cloud.google.com) and create a project.
2. Under **APIs & Services**, open **Library**. Turn on the **Gmail API** and the **Google Calendar API**.
3. Open **Google Auth Platform**, then **Branding**, and choose **Get Started**. Enter an app name and a support email.
4. Choose the audience. The table below helps.
5. Under **Data Access**, choose **Add or Remove Scopes** and add these two:

   ```text
   https://www.googleapis.com/auth/gmail.readonly
   https://www.googleapis.com/auth/calendar.readonly
   ```

6. Under **Clients**, choose **Create client** and the type **Web application**. Under **Authorized redirect URIs**, add the redirect address from step 2 below.
7. Copy the client ID and the client secret. Google shows the full secret only once.

A change in these settings can take from five minutes to a few hours to work.

| Audience | Who can connect | What to know |
|---|---|---|
| Internal | People in your own Google Workspace organization | No Google review and no warning screen |
| Personal | Only the Google account that made the app | No Google review. You cannot change it to another audience later |
| External, in production, not verified | Anyone with a Google account | Google shows a warning screen. At most 100 new users over the life of the project |
| External, in testing | Up to 100 test users you list | **Do not use it.** Each sign-in ends after seven days, and the sync stops |

If your company uses Google Workspace, choose **Internal**. If you are one person with a Gmail address, choose **Personal**. Google counts reading Gmail as a [restricted scope](https://developers.google.com/workspace/gmail/api/auth/scopes), its strictest group. An app for the public has to pass a Google review first. An Internal or Personal app does [not need it](https://support.google.com/cloud/answer/13464323).

### 2. Save the keys in chytr

Open **Organization → Administration → Integrations** (`/settings/integrations`).

1. At the bottom, under **Shared settings**, find **OAuth signing** and choose **Configure**, then **Generate**. It is saved at once, and you do not need to copy it. You do this once per install.
2. Under **Workspace**, open the arrow next to **Google**. Choose **Copy** next to **Redirect address** and add it to your Google app. Google compares it character by character.
3. Next to **OAuth client ID**, choose **+ Add**, paste it and choose **Save changes**. Do the same for **OAuth client secret**.

![The Google settings with the redirect address, a made-up client ID and the hidden client secret](/integrations/google/app-keys.png)

The address in the picture has our test port. Yours has `54321` on a local install with default ports.

Paste the secret only on this screen. Do not put it in a task, a comment or a chat with an agent.

### 3. Connect an account

Choose **Add account**, then **Continue with Google**. On Google's page, tick both boxes, Gmail and Calendar. Then you come back to chytr and the account is listed.

In our test the stand-in answered instead of Google's page. The way back to chytr and the saved account are tested; Google's own page is not.

If the app does not run on port 3000, first set the function secret `OAUTH_UI_RETURN_ORIGINS` to the address you open chytr at. We had to, because our install used another port.

### 4. Wait for the next full hour

There is nothing to turn on. The sync job, `google-sync-poll`, is already on in a new install and does nothing until an account is connected. It runs at the start of each hour.

Then open the arrow next to **Google** again. It shows when Gmail and Calendar last synced.

![The connected account with the time of the last Gmail and Calendar sync](/integrations/google/account-synced.png)

### 5. Look at what arrived

Open **Activities** (`/activities`) for email. The page starts on **Today**, so choose **This month**.

![Three email threads from the made-up mailbox in Activities](/integrations/google/emails-saved.png)

Open **Calendar** (`/calendar`) for events, choose **List**, then **All**.

![Two upcoming events from the made-up calendar](/integrations/google/events-saved.png)

The mark **gap** means that a meeting with other people has no brief yet.

### 6. Let an agent read it

chytr's screens list the subject and the time, but not the text of an email. An agent gets the text too. Create a key for it on **API Keys** (`/settings/keys`) with only `activities:read`, and connect the agent with it. [The Claude page](/integrations/claude) shows how.

Then give it a prompt like this one, with your own dates:

```text
Use only the chytr MCP tools.
1. Call activity_timeline with type ["gmail_thread"] and
   occurred_after "2026-12-24T00:00:00Z".
2. Call it again with type ["calendar_event"], the same occurred_after and
   occurred_before "2027-01-14T00:00:00Z".
3. Tell me which emails ask us for something, and which meetings are coming up.
   Quote the line that asks.
```

We made both calls ourselves with such a key, and got the text of the emails and the guests of the meetings. We did not run the whole prompt with an agent.

### 7. Disconnect

Open the arrow next to **Google** and choose **Disconnect** next to the account, then confirm. In our run, chytr asked the stand-in to cancel the access and deleted the saved sign-in. The next run asked Google for nothing.

**What was copied stays.** All five entries were still there after we disconnected.

## What it can access

These are the exact permissions our install asked Google for. The full names of the last two are in step 1.

| Permission | What it allows |
|---|---|
| `openid`, `email`, `profile` | Your name and email address, to show which account is connected |
| `gmail.readonly` | Read all your email and Gmail settings |
| `calendar.readonly` | Read every calendar you can open in Google Calendar |

- **Google lets the app read more than chytr copies.** chytr takes the last 30 days of mail and your main calendar only.
- **It only reads.** In our run, chytr asked for lists of threads and events and for their content. It changed nothing.
- **The copy stays in your own database.** An admin of your install can see all of it. A member sees only their own.
- **The agent never gets the Google sign-in.** It works with a chytr key. The sign-in and the client secret are kept on the server in Supabase Vault. The screen shows only the last four characters of the secret.
- **What an agent reads goes to its provider.** With Claude Code, that is Anthropic.

## Limits

- **Tested only against a stand-in for Google, not a real Gmail account.** On your first real run, compare a few emails and events with Google.
- **Only the newest message of a thread is kept.** Our client asked for a correction, and we answered. chytr had our answer, not the request. When the client wrote again, that message replaced ours.
- **Attachments are not copied**, neither the file nor its name.
- **A cancelled event stays in chytr.** We cancelled one of our two events, and it was still on the calendar after the next sync. A moved event did get its new time.
- **You get a contact for everyone new**, so expect newsletters and shops too. A new account is named after the domain, such as `bramblebybakery`; rename it yourself.
- When we opened an event on the calendar, chytr v0.1.9 showed "Event not found". An agent can read the event.
- Search finds an email only after it has a quality label. The job that adds labels is off on a new install and uses a paid model.
- Agent wake-ups are off on a new install. You start the agent yourself.
- A large mailbox takes time. The release docs say up to 24 items a minute, so about 45 minutes for 1,000 threads.
- **A sign-in can end.** Google's [docs](https://developers.google.com/identity/protocols/oauth2) say this happens after seven days for an app in testing, after six months without use, and when you change your password. We ended one on the stand-in, and chytr showed **Sign in again**:

![The account after its sign-in ended, with the button to sign in again](/integrations/google/sign-in-again.png)

- We started the later runs by hand, for the changed events, the ended sign-in and the disconnect. The first one ran on its own.
- We tested a local install only, not a hosted one.

## Related docs and guides

- [Google setup](/docs/self-host/google): the redirect address for a hosted install, and what each error message means.
- [Integrations](/docs/features/integrations): the screen that holds the keys and the account.
- [Activities](/docs/features/activities): the list of mail and events, and the tools an agent uses to read it.
- [Calendar](/docs/features/calendar): the month, day and list views.
- [Meetings and extraction](/docs/features/meetings): how an agent files what was said in a meeting.
- [All integrations](/integrations)

*Google, Gmail, Google Calendar and Google Drive are trademarks of Google LLC. chytr is an independent project and is not affiliated with or endorsed by Google.*
