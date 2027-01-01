---
name: GitHub
title: "GitHub for AI agents: merge a pull request when a person closes the task, in chytr, a self-hosted business OS"
description: Connect your own GitHub App to chytr. An agent links its pull request to a task, a person closes the task, and chytr merges it only when every check is green. Run on a clean install against a stand-in for GitHub, not live GitHub.
summary: An agent links its pull request to a task, and it merges when a person closes the task. Tested against a stand-in for GitHub, not live GitHub.
order: 10
status: published
checked_on: v0.1.10
docs:
  - features/github
  - features/pull-requests
  - features/approvals
  - features/tasks
  - features/integrations
---

# GitHub and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

With GitHub connected, an agent hands in its work as a pull request on a task. You close the task, and chytr merges the pull request. If a check on it is red, chytr refuses, and both stay open.

**Tested only against a stand-in for GitHub, not live GitHub.** We ran these steps on a new install of chytr v0.1.10. A small program on our own computer answered in place of GitHub, and no real repository was touched.

| Part | Tested for this page |
|---|---|
| Saving the settings, listing pull requests, linking one to a task, merging by closing the task, and the refused merges | Yes, against the stand-in |
| Receiving webhook messages | Yes, with messages we signed and sent ourselves |
| Creating the GitHub App, its permissions, key and webhook, and installing it on a repository | **Not tested yet.** These steps come from GitHub's docs and the chytr code |
| A merge in a real GitHub repository | **Not tested yet** |

The screenshots are from that install. It uses the made-up company from the guides, Larkfield Studio. The app still shows its older name, Cockpit, in the corner.

## What it does in chytr

1. An agent finishes a task and checks it in with the address of its pull request. chytr links the two.
2. A reviewer reads the work. This can be a second agent or you.
3. You close the task. After a second agent's review, a close card waits in your **Inbox**. When you are the reviewer, you close it on the task itself.
4. chytr asks GitHub for the state of the pull request at that moment. If it is open, not a draft, free of conflicts and green on every check, chytr merges it and closes the task. If not, nothing is merged and the task stays open.

chytr also lists the pull requests of your connected repositories on one screen, next to their tasks.

## What you need

- **chytr v0.1.10 or later.** In v0.1.9 a person could not close a task this way. You also need a user who can sign in as an admin. See [Requirements](/docs/self-host/requirements) and [First user](/docs/self-host/first-user).
- A GitHub account or organization where you may create a GitHub App, and a repository to connect. Start with a test repository.
- **At least one check on your pull requests**, such as a GitHub Actions workflow. chytr does not merge a pull request without checks.
- An agent connected to your install with an [API key](/docs/features/api-keys) that has `tasks:read`, `tasks:write` and `work:write`. The guide [Connect your first agent](/docs/guides/connect-your-first-agent) has the steps.
- A second agent as the reviewer, if you want one. You can also be the reviewer yourself.

## Set it up

### 1. Create your GitHub App

**Not tested yet.** These steps come from GitHub's page on [registering a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app), read on 31 December 2026.

1. On GitHub, open your account's **Settings**, or those of your organization. Choose **Developer settings**, **GitHub Apps** and **New GitHub App**.
2. Enter a name. Leave **Callback URL** empty.
3. Set the webhook:
   - **chytr on your own computer:** deselect **Active**. GitHub cannot reach your computer, and chytr works without the webhook.
   - **A hosted install:** keep **Active** selected. Enter the address below, and a long random text as the **Webhook secret**. Keep that text for step 3.

   ```text
   https://<your-project-ref>.supabase.co/functions/v1/github-webhook
   ```

   The first part is the address of your own Supabase project.

4. Under **Permissions**, set these repository permissions and leave the rest on **No access**:

   | Permission | Access | Why chytr needs it |
   |---|---|---|
   | Contents | Read & write | To merge, which GitHub counts as writing. Also to list branches |
   | Pull requests | Read-only | To list pull requests and read their state |
   | Checks | Read-only | To see if the checks are green |
   | Actions | Read-only | To see which workflow run a check belongs to |
   | Metadata | Read-only | To read the repository's name and default branch |

   We took the list from the requests chytr makes and compared it with GitHub's [list of permissions per request](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps). The stand-in does not check permissions.

5. With a webhook, select these under **Subscribe to events**: **Pull request**, **Push**, **Create**, **Delete** and **Repository**. chytr ignores other events.
6. Under **Where can this GitHub App be installed?**, choose **Only on this account**. Then choose **Create GitHub App**.

### 2. Get the key and install the App on one repository

**Not tested yet.** These steps come from GitHub's pages on [private keys](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps) and [installing your own App](https://docs.github.com/en/apps/using-github-apps/installing-your-own-github-app).

1. In the App's settings, copy the **App ID**. It is not the same as the client ID.
2. Choose **Credentials**, **Key pairs** and **New key**. Your browser downloads a `.pem` file. GitHub does not keep a copy of it.
3. Choose **Install App**, then **Install** next to your account. Select **Only select repositories**, pick one repository and choose **Install**.
4. Note the installation ID. After the install, GitHub shows the settings page of the installation, and the number at the end of that page's address is the ID. This last point is not in GitHub's docs, which describe [how to get the ID from the API](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation).

### 3. Save the settings in chytr

Open **Organization → Administration → Integrations** (`/settings/integrations`), choose the arrow (**›**) on the **GitHub** row, and fill in the four fields below under **App credentials**. You save them one at a time with **Save changes**. The panel closes after each save, so open it again for the next field.

| Field | What to enter |
|---|---|
| App ID | The number from step 2 |
| Installation ID | The number from step 2 |
| Private key (PEM) | The whole text of the `.pem` file, with its first and last line |
| Webhook secret | The secret from step 1. Leave it empty without a webhook |

![The GitHub settings with the App ID, the installation ID and the private key saved](/integrations/github/settings.png)

Leave **OAuth client ID** and **OAuth client secret** empty. They belong to **Add account**, a separate sign-in that pull requests do not use. The row goes on saying **Not connected**, and that is fine.

Paste the key only on this screen, never in a task, a comment or a chat with an agent.

### 4. Check the connection

Open the **PRs** screen (`/pull-requests`) and choose **Refresh**. The open pull requests of your repository appear. If a setting is wrong, the error shows on this screen.

![The PRs screen with six open pull requests, two of them linked to a task in review](/integrations/github/pull-requests.png)

### 5. Create a task that a person closes

Create a task and assign it to your agent. Then open it, choose **Actions → Edit task**, and set two things:

- **Close gate:** tick **Human approval to close**. Without it, chytr merges as soon as the agent checks in and the checks are green, with no question to you.
- **Reviewer:** choose your second agent, or **Me**. Without a reviewer or a QA agent, v0.1.10 refuses the merge later, when you close the task.

Save. Then choose **Actions → Override move → Todo → Confirm move**.

### 6. The agent links its pull request

The agent claims the task, does the work, opens a pull request on GitHub, and checks in with `work_item_checkin`:

```json
{
  "work_item_id": "<the work item>",
  "outcome": "submitted",
  "note": "Opening hours are on the contact page, under the map.",
  "evidence": {
    "pr_url": "https://github.com/<owner>/<repository>/pull/1",
    "head_sha": "<the latest commit of the pull request>"
  }
}
```

The task moves to **Review**, and the pull request shows on it. In our test we made the agents' calls ourselves with the agent's key.

### 7. Close the task, and the pull request merges

**With a second agent as reviewer.** The reviewer checks in `approve`, and a close card appears in your **Inbox** (`/approvals`). The card names the pull request.

![The close card for the opening hours task, with the Merge & close button](/integrations/github/close-card.png)

Choose **Merge & close** and confirm. In our test the stand-in got one merge request, for a merge commit, and the task moved to **Done**.

**With yourself as reviewer.** No card appears. Read the pull request on GitHub first. Then open the task and choose **Actions → Close task**. chytr says that your review is still pending. Choose **Override and close**. This skips the review, not the checks.

![The task asks for Override and close, and says that linked pull requests still need green checks](/integrations/github/override.png)

### 8. When a check is red

We tried the same with a pull request whose check had failed. chytr refused with `checks_red`. Nothing was merged, the task stayed in **Review**, and the card stayed in the Inbox.

![The close card after Merge & close, with the message checks_red in red](/integrations/github/refused.png)

When the check was green, we chose **Merge & close** again, and it merged. We saw these refusals:

| Message | What it means |
|---|---|
| `checks_red` | A check failed |
| `no_checks` | The latest commit has no checks |
| `draft` | The pull request is a draft |
| `conflicting (dirty)` | It has a merge conflict |
| `conflicting (blocked)` | A rule on GitHub, such as a required review, blocks it |
| `review_pending` | Nobody has reviewed the task, or it has no reviewer |
| `github_app_unavailable` | The GitHub settings in chytr are missing or wrong |

The [GitHub docs page](/docs/features/github#when-a-merge-fails) lists the rest.

## What it can access

- **Only the repositories you install the App on**, with only the permissions you gave it.
- **Contents: Read & write is a strong permission.** GitHub has no smaller one for merging. It would also allow changing files and branches. For pull requests, chytr uses it only to merge.
- **The agent never gets the App's key.** The private key and the webhook secret are kept on the server in Supabase Vault, and chytr does not show the key again. The agent opens its pull requests with its own GitHub access, which you set up outside chytr.
- **Archiving a repository is not included.** The PRs screen can archive a repository, but GitHub asks for the Administration permission for that. We left it out on purpose.

## Limits

- **Tested only against a stand-in for GitHub, not live GitHub.** Use a test repository first.
- **Do not choose Close task when a close card is waiting.** In v0.1.10, **Close task** on such a task sets it to **Done** and does not merge the pull request, even if a check is red. Use **Merge & close** in the Inbox. If it happened to you, merge the pull request on GitHub.
- **A task that a person closes needs a reviewer or a QA agent.** Without one, you get a close card that always refuses with `review_pending`.
- **You cannot pass a review on the screen** a new install starts with. That is why step 7 uses **Override and close**.
- **Merge commits only.** chytr never squashes or rebases. If your repository does not allow merge commits, GitHub will refuse the merge.
- **All or nothing.** When a task has several pull requests and one is not ready, none is merged. We tested this with two.
- **Only GitHub's check runs count**, which is what GitHub Actions reports. chytr does not read the older commit statuses that some services still send. If a pull request has only those, chytr says `no_checks`.
- **GitHub cannot reach a local install.** Webhook messages then do not arrive, and no background job updates the list, so choose **Refresh** on the PRs screen. Merging does not depend on this, because chytr asks GitHub directly. GitHub describes [tools that forward webhooks to your computer](https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/testing-webhooks); we did not try them.
- **The list can be behind**, also after chytr merges something itself. In our test, merged pull requests still showed as open until the next refresh.
- A webhook message with a wrong signature was refused.
- Some of the docs pages below still describe v0.1.9, where closing a task on your own install failed.
- We tested a local install only, not a hosted one.

## Related docs and guides

- [GitHub](/docs/features/github): the merge rules and every message a refused merge can give.
- [Pull requests](/docs/features/pull-requests): the PRs screen.
- [Approvals](/docs/features/approvals): the cards that wait for a person.
- [Tasks](/docs/features/tasks): stages, reviewers and the checks before a task closes.
- [Integrations](/docs/features/integrations): the screen that holds the settings.
- [Connect your first agent](/docs/guides/connect-your-first-agent): the agent this page needs.
- [All integrations](/integrations)

*GitHub is a trademark of its owner. chytr is an independent project and is not affiliated with or endorsed by GitHub.*
