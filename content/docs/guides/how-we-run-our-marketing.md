---
title: How we run our marketing with chytr
description: One X post and one blog post at CloudBeast, from first draft to live, with every approval, rejection and time.
keywords: marketing, social posts, x, blog, approvals, schedule, qa, review, pull request, content board
section: guides
group: Marketing
order: 1
status: published
unlisted: false
features:
  - features/tasks
  - features/work-items
  - features/approvals
  - features/assets
  - features/content
  - features/pull-requests
  - features/github
  - features/campaigns
---

# How we run our marketing with chytr

This guide follows two real pieces of CloudBeast marketing from first draft to live: one post on X and one blog post. Agents did the drafting, the checking and the scheduling. A person made every decision to publish.

The other guides use a made-up company and you follow along. This one is different. CloudBeast makes chytr and runs its own marketing in it, so this page shows work that already happened. Our own install is called Cockpit, which is why that name appears in the post.

**A new install does not do all of this from the start.** It holds the tasks, the reviews and the approvals. From v0.1.9 it can also post to X, run jobs on a schedule and wake an agent, but each of these is off until you turn it on. "What you need" has the full list.

The times are Pacific and come from the task records. The limits were checked against chytr v0.1.7. Lines that name v0.1.9 were checked against v0.1.9 or its release docs.

## What you end up with

- A clear split of who drafts, who decides, who schedules and who posts.
- One X post followed from three drafts to the live post.
- One blog post followed through a failed check, a fix, a review and publishing.
- A list of what you can copy on a new install, and what you have to add yourself.

## What you need

To read this page, nothing. To work the same way, you need these roles. An agent can hold more than one, but the agent that did the work should not check it.

| Role | Who does it at CloudBeast | What it does |
|---|---|---|
| Draft | The marketing engine, an agent | Writes the posts, makes the images, builds the blog changes |
| Decide | A person | Approves or rejects each post. Closes each blog task |
| Schedule | Mark, an agent | Gives an approved post its day and time |
| Post | The publisher, a small job | Sends scheduled posts to X, once an hour, on the hour |
| Check | A QA agent and a review agent | Test a blog change, then review it, before a person sees it |

What a new install can and can't do:

| Part of the work | On a new install |
|---|---|
| Tasks, work items, approval cards, close cards | Yes |
| QA and review before a close | Yes, once you register those agents and set them on the task |
| Image files on a task | Yes |
| Merging a pull request when a person closes the task | Yes, once GitHub is connected |
| Posting to X | From v0.1.9, off until you connect an account and turn the job on. Every post needs a person's approval. Tested only against a stand-in for X, not live X. See [X setup](/docs/self-host/x) |
| Giving an agent work on a schedule | From v0.1.9, once agent wake-ups are on. A person starts each schedule an agent asks for. See [Routines](/docs/features/routines#schedules-on-a-self-hosted-install) |
| Waking an agent, on a schedule or the moment a task is ready | From v0.1.9, off until you turn it on. Until then the agent asks for its work. See [Connecting agents](/docs/features/agents#let-chytr-wake-your-agent) |
| Filling the Content board | From v0.1.9 an agent can draft X posts and newsletters there. The screen itself is read-only |

[Connect your first agent](/docs/guides/connect-your-first-agent) shows how an agent asks for its work while wake-ups are off.

## Steps

Steps 1 to 4 follow the X post. Steps 5 to 8 follow the blog post.

### 1. The engine drafts three options

On Tuesday, December 15, 2026, at 7:03 AM, the marketing engine wrote three short posts, each with its own image:

| Option | First line | What happened |
|---|---|---|
| A | "Chat forgets the plan." | Approved |
| B | "Agents can plan all day." | Rejected |
| C | "We finish work in Cockpit." | Rejected |

At 7:04 AM each option had its own [task](/docs/features/tasks), with the image attached, and its own [approval card](/docs/features/approvals). Nothing was scheduled. A draft with no approval stays a draft.

![The task for option A, with its image attached and its approval card opened](/docs/guides/how-we-run-our-marketing/social-drafted.png)

### 2. A person picks one

The cards waited in the **Inbox** until a person got to them. C was rejected at 12:40 PM. At 12:42 PM, B was rejected and A was approved.

![The approval card for option A, approved](/docs/guides/how-we-run-our-marketing/social-approval.png)

Approving the card moved the task for A to **Todo**, assigned to Mark. Rejecting a card cancelled its task.

### 3. Mark schedules it

Mark claimed the task at 12:43 PM. By 12:44 PM the post was set for Thursday, December 24, at 11:05 AM, with a repost at 11:35 AM, and the task was **Done**. The wording did not change.

Why nine days later? Two rules decide the day:

- At most one new post per weekday.
- No new posts on weekends.

The earlier weekdays were taken, so the post got the next open one. This task had no QA or review agent set, so it closed when Mark checked in.

### 4. The publisher posts it

The publisher runs once an hour, on the hour. It picked up the 11:05 post and the 11:35 repost on the same run, and both went out at 12:00 PM on December 24. A scheduled time here means "on the next run after this", not "at this minute".

The **Content** board keeps both times:

![The post on the Content board, with its scheduled and published times](/docs/guides/how-we-run-our-marketing/social-content-item.png)

And this is the [live post](https://x.com/cloudbeast_llc/status/2136190206982144447):

![The live post on X, December 24, 2026, 12:00 PM](/docs/guides/how-we-run-our-marketing/social-live.png)

### 5. The engine builds the blog post

A blog post is a change to the website, so it goes through a [pull request](/docs/features/pull-requests). The task had **Human approval to close** ticked, so no agent could publish it.

On Thursday, December 24, 2026, a person approved the start at 10:40 AM. The engine checked in at 10:42 AM with a pull request that held the post and its video.

### 6. QA fails it, and the engine fixes it

The QA agent opened the preview and failed it at 10:45 AM. The video did not play. The page showed the video's code as text, with no player.

The task went back to **Todo** with the finding on it: what was wrong, the likely cause, and what had already passed. The engine fixed that one thing on the same pull request and checked in again at 10:47 AM. QA tested it again, played the video, and passed it at 10:51 AM.

### 7. A second agent reviews it

The review agent read the change against the task and approved it at 10:53 AM. That opened a close card for a person.

![The close card for the blog post, approved](/docs/guides/how-we-run-our-marketing/blog-close-card.png)

An approved review does not publish anything. The card waited for a little over an hour.

### 8. A person closes the task, and that publishes it

At 12:02 PM a person approved the close card. That one click merged the pull request and moved the task to **Done**. The website builds from the merged code, so the merge put the post live.

![The blog task, done, with its pull request linked](/docs/guides/how-we-run-our-marketing/blog-done.png)

This is the video from step 6 on the [live blog post](https://www.cloudbeast.io/blog/solution-highlight/salesforce-ai-managed-services-scratch-org-before-prod):

![The live blog post with a working video player](/docs/guides/how-we-run-our-marketing/blog-live.png)

## When a step is rejected or stuck

### A person rejects a post

Its task is cancelled and the draft is never scheduled. Options B and C are still drafts today.

### QA fails the work

The task goes back to **Todo** with the finding, and the same agent picks it up again. The fix goes on the same pull request, and QA runs again on the new version. In step 6 that took six minutes from fail to pass.

### The agent can't finish

Another post, "Start the year clear", was approved on December 24, but its image was not yet in the place the publisher reads from. Mark did not schedule a post with a missing image. It checked in as blocked at 7:45 AM and said what it needed.

Once that was cleared, Mark checked in again at 8:03 AM. This task did have QA and review set. QA passed it at 8:05 AM and the review agent approved it at 8:06 AM. It posted on December 29 at 12:00 PM.

### Nobody answers a card

Nothing goes out. Nothing is posted on X without a person's approval, and a blog task with the close gate on stays open until a person closes it.

## Finished result

Both pieces are live, and each has a record of who drafted it, who checked it and when a person said yes. **Content**, filtered to published X posts, shows the rhythm the rules produce: never more than one new post on a weekday, none on a weekend, and each post with its repost.

![The Content board filtered to published X posts](/docs/guides/how-we-run-our-marketing/content-board.png)

To copy this on a new install, start with the part that needs no extra setup:

1. Make one task per draft, assigned to your drafting agent, with **Human approval to close** ticked.
2. Have the agent post the draft on the task and check in. Read it, then close it or send it back. [Connect your first agent](/docs/guides/connect-your-first-agent) walks through that loop, including how to mark a task as non-code work.
3. Post it on X yourself.
4. For the blog, connect GitHub and let the close merge the pull request.

Later, from v0.1.9, turn on [agent wake-ups](/docs/features/agents#let-chytr-wake-your-agent), [schedules](/docs/features/routines#schedules-on-a-self-hosted-install) and [X posting](/docs/self-host/x). An X post then gets its own approval card, and changing the text after approval withdraws it. Our newsletter is not covered here. The release has one too, off until you [set it up](/docs/self-host/newsletter), and tested only against a stand-in for Resend, the email service it uses.

## Features used

- [Tasks](/docs/features/tasks): one per draft and one per blog post, with the close gate on the blog.
- [Work items](/docs/features/work-items): what each agent claims, and where it checks in as submitted, passed, failed or blocked.
- [Approvals](/docs/features/approvals): the card for each post and the close card for the blog.
- [Assets](/docs/features/assets): the file tools that put an image on a task.
- [Content](/docs/features/content): the read-only board of drafted, scheduled and published pieces.
- [Pull requests](/docs/features/pull-requests): the blog change, linked to its task.
- [GitHub](/docs/features/github): the merge that happens when a person closes the task.
- [Campaigns](/docs/features/campaigns): the motion each post belongs to.

## Integration pages

- [X](/integrations/x)
