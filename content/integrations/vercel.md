---
name: Vercel
title: "Vercel for AI agents: host the app of chytr, a self-hosted business OS, on your own account"
description: Host the chytr app on Vercel with your own Supabase project behind it, so your team and your AI agents reach it over the internet. The production build was run and signed in to on a local install; the Vercel steps are not tested yet.
summary: Host the chytr app on your own Vercel account. The production build was tested on a local install; the Vercel steps are not tested yet.
order: 9
status: published
checked_on: v0.1.9
docs:
  - self-host/requirements
  - self-host/database
  - self-host/app
  - self-host/first-user
  - features/integrations
---

# Vercel and chytr

chytr is a source-available business OS that you run yourself. People hand out tasks and approve results, agents do the work, and every decision is kept.

chytr has two parts: an app that you open in the browser, and a database with its background functions in your own Supabase project. Vercel can host the app. Your team and your agents then reach it over the internet, not only on your computer.

**We have not deployed chytr to Vercel for this page.** We ran the same production build on our own computer, on a new install of chytr v0.1.9 with a local database. A site on Vercel cannot reach a database on your computer, so that test could not include Vercel.

| Part | Tested for this page |
|---|---|
| The production build, starting it with the variables you would set in Vercel, signing in, inviting a person, an agent's connection, and what fails when a variable is missing | Yes, on a local install |
| Creating the Vercel project, its settings, the deployment | **Not tested yet.** These steps come from Vercel's docs and the release docs |
| A hosted Supabase project: the database, the functions, the email and address settings | **Not tested yet.** These steps come from Supabase's docs and the release docs, which say this path has not been rehearsed |

The screenshots are from the local install, not from Vercel. The app still shows its older name, Cockpit, in the corner.

CloudBeast, the company behind chytr, runs its own copy on Vercel with a hosted Supabase project. That is not a test of the steps on this page.

## What it does in chytr

| Part of chytr | Where it runs |
|---|---|
| The app: every screen, and the address agents connect to (`/api/mcp`) | Vercel |
| Records, sign-in, stored keys, background jobs and functions | Your hosted Supabase project |

Vercel is a choice, not a requirement. Any host that runs Node.js 22 or newer can run the app.

This page is about hosting only. The **Vercel** row on the app's Integrations screen is something else, and you can leave it empty. Nothing in v0.1.9 uses it, so chytr shows no Vercel logs or analytics.

## What you need

- chytr v0.1.9, in a Git repository of your own that Vercel can read. The code is not open to everyone yet: [ask for early access](/#early-access), then see [Requirements](/docs/self-host/requirements).
- **A hosted Supabase project.** A database on your own computer does not work with Vercel.
- **Your own email sender (SMTP) in Supabase.** chytr signs people in with a code sent by email. Supabase's built-in email [sends only to members of your Supabase team, two messages an hour](https://supabase.com/docs/guides/auth/auth-smtp). On the Free plan, projects created since 3 June 2026 also [cannot change the email text](https://supabase.com/docs/guides/auth/auth-email-templates) without their own sender, and chytr needs that change.
- A Vercel account on a plan that fits:

| Vercel plan | What to know |
|---|---|
| Hobby, free | [Personal or non-commercial use only](https://vercel.com/legal/terms). It [cannot deploy a private repository that belongs to a GitHub organization](https://vercel.com/docs/git#using-hobby-teams) |
| Pro | [$20 a month](https://vercel.com/docs/plans/pro-plan) with one seat that can deploy, plus use above the included credit |

We read the plans and limits on 31 December 2026.

## Set it up

### 1. Prepare the hosted Supabase project

**Not tested yet.** Do this before the app, because the app needs the database.

1. Create a project in Supabase. A settings file in the chytr code, `apps/cockpit/vercel.json`, tells Vercel to run the app in its `iad1` region, in Washington, D.C. A Supabase region close to it keeps the app fast.
2. Link the project, apply the migrations and deploy the functions. The commands are in [Database and Edge Functions](/docs/self-host/database).
3. Create the first admin with the setup command. For a hosted project it needs three values first; see [First user](/docs/self-host/first-user).
4. Set up your email sender, then put the sign-in code in the **Magic Link** email. The text is in [App and environment](/docs/self-host/app#sign-in-email-must-carry-the-code).
5. Under **Settings**, open **API Keys**. Copy the publishable key and a secret key. You also need the project's address, `https://<your-project-ref>.supabase.co`.

### 2. Try the build on your computer first

This step is optional, and we ran it. It shows mistakes in the code or the variables before you involve Vercel.

Create the file `apps/cockpit/.env.local`. The first three values come from step 1, or from a [local database](/integrations/supabase) as in our test:

```bash
NEXT_PUBLIC_SUPABASE_URL=<the address of the Supabase project>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<the publishable key>
SUPABASE_SERVICE_ROLE_KEY=<the secret key>
COCKPIT_APP_URL=http://127.0.0.1:3000
```

Then:

```bash
cd apps/cockpit
npm ci
npm run build
npm run start
```

Open `http://127.0.0.1:3000/login`, enter the first admin's email and choose **Send code**. We used a local database, and the build took about 20 seconds. We signed in with the emailed code and landed on Home.

![The sign-in page of the production build on our own computer](/integrations/vercel/sign-in.png)

![Home after signing in, on our own computer](/integrations/vercel/home.png)

### 3. Create the Vercel project

**Not tested yet.** These steps come from Vercel's docs on [importing a repository](https://vercel.com/docs/monorepos#add-a-monorepo-through-the-vercel-dashboard) and [the root directory](https://vercel.com/docs/builds/configure-a-build#root-directory).

1. In the Vercel dashboard choose **Create New**, then **Project**. Choose **Import** next to your repository. Its production branch, usually `main`, should hold the release you want to run, not newer code.
2. Next to **Root Directory**, choose **Edit** and pick `apps/cockpit`.
3. Do not deploy yet. Add the variables in step 4 first.

Leave the setting **Include files outside the root directory in the Build Step** on, as it is by default. The build copies the help pages from a folder outside `apps/cockpit`. We ran a build with only that folder, and it stopped with "Cockpit docs were not copied".

New Vercel projects use [Node.js 26](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). On our computer the build finished on Node.js 26.15 and the sign-in page opened, but we did not sign in there. We did the full test, with signing in, on Node.js 24.12.

### 4. Add the variables

**Not tested yet in Vercel.** We gave the same four variables to the local build. In Vercel, add them on the project's setup page, or later under [**Environment Variables**](https://vercel.com/docs/environment-variables/managing-environment-variables).

- **`NEXT_PUBLIC_SUPABASE_URL`**: the address of the Supabase project from step 1. Without it, nobody can sign in and other pages show a server error.
- **`NEXT_PUBLIC_SUPABASE_ANON_KEY`**: the publishable key. Without it, the same happens.
- **`SUPABASE_SERVICE_ROLE_KEY`**: the secret key. Choose the type **Secret** in Vercel. Without it, signing in works, but inviting a person fails with "missing SUPABASE_SERVICE_ROLE_KEY".
- **`COCKPIT_APP_URL`**: the app's address with nothing after it, such as `https://larkfield-chytr.vercel.app`. Without it, inviting a person fails with "missing COCKPIT_APP_URL". Vercel also gives the app its address in a variable of its own. When we set that one by hand, the invite worked without `COCKPIT_APP_URL`.

These are the results of our local test.

**A finished build does not prove that the variables are right.** Without the first or second one, our build still ended without an error. The sign-in page then showed this:

![The sign-in page naming the two missing variables](/integrations/vercel/missing-variable.png)

The first two are built into the app. After any change to a variable, [redeploy](https://vercel.com/docs/environment-variables#build-time-and-runtime-environment-variables): Vercel applies it only to new deployments.

Set the variables for **Production** only. Vercel also builds a preview for every other branch, and a preview with these values would work on your real data.

### 5. Deploy and check the address

**Not tested yet.**

1. Choose **Deploy**.
2. Look up the production address of the project. If it is not the one in `COCKPIT_APP_URL`, correct the variable and redeploy.

To use your own domain, follow [Vercel's page on adding a domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain). Then change `COCKPIT_APP_URL` and the addresses in step 6 to match.

### 6. Tell Supabase the app's address

**Not tested yet on a hosted project.** In the Supabase dashboard, open [**URL Configuration**](https://supabase.com/docs/guides/auth/redirect-urls) under **Authentication**.

- **Redirect URLs:** add the app's sign-in page, such as `https://larkfield-chytr.vercel.app/login`.
- **Site URL:** set it to the Supabase project's own address, `https://<your-project-ref>.supabase.co`, not the app's. Supabase's docs suggest the app's address, but some agents connect by opening a page where you allow the access, and chytr serves that page from the Supabase address. [App and environment](/docs/self-host/app#auth-urls) explains it.

We tested the first setting on the local install. With the address missing from the list, the link in the invite email led to the Supabase address and not to the app. With the address on the list, the link carried the app's sign-in page.

If you connect Google, GitHub or X later, also set the function secret `OAUTH_UI_RETURN_ORIGINS` in Supabase to the app's address. Without it, the provider does not send you back to chytr.

### 7. Sign in and connect an agent

**Not tested yet on Vercel.** Open the app's address with `/login` at the end and sign in as the first admin.

Agents connect to `/api/mcp` on the same address, such as `https://larkfield-chytr.vercel.app/api/mcp`, with a key you create on **API Keys** (`/settings/keys`). On our local install an agent key got the list of 219 tools there, and a request without a key was refused. [The AI agents page](/integrations/ai-agents) shows how to give an agent its first task.

## What it can access

- **Vercel holds the secret key.** `SUPABASE_SERVICE_ROLE_KEY` passes by all row access rules in your database. Anyone who can change the code or the settings of the Vercel project can use it. Keep that group small, and never put this key in a variable that starts with `NEXT_PUBLIC_`.
- **Your data passes through Vercel.** The app runs there, so records go through it on the way to the browser and to agents. They are stored in Supabase.
- **The app's address is open to the internet.** Vercel's [standard protection](https://vercel.com/docs/deployment-protection) covers previews but not the production address. Only invited people can sign in to chytr, and agents need a key.
- Vercel gets read access to the Git repository you connect.

## Limits

- **Not tested on Vercel.** We made no deployment for this page. The release docs say the hosted Supabase path has not been rehearsed either. Try it with made-up data before you move real work to it.
- **A local database does not work with Vercel.** To keep everything on one computer, use the local setup on [the Supabase page](/integrations/supabase).
- **No Vercel logs or analytics in chytr.** The part that would receive them is not in v0.1.9, although the Integrations screen has a Vercel row.
- **Vercel does not run the background jobs.** They run in Supabase. Some start off, waking agents among them; see [Background jobs](/docs/self-host/database#background-jobs).
- **Deployment protection can block agents.** Vercel asks for a sign-in on protected addresses, previews among them. Give agents the production address.
- **Updates are up to you.** Vercel deploys each push to your production branch. Before you push a new chytr release, update the database first; see [Upgrading](/docs/self-host/upgrading).

## Related docs and guides

- [Requirements](/docs/self-host/requirements): versions, and how to get the code.
- [Database and Edge Functions](/docs/self-host/database): the commands for a hosted project.
- [App and environment](/docs/self-host/app): every variable, the sign-in email and the address settings.
- [First user](/docs/self-host/first-user): the first admin and the first agent key.
- [Integrations](/docs/features/integrations): the screen with the Vercel row you can leave empty.
- [Supabase](/integrations/supabase): the database side, run on a local install.
- [All integrations](/integrations)

*Vercel is a trademark of Vercel Inc. Supabase is a trademark of Supabase Inc. chytr is an independent project and is not affiliated with or endorsed by either.*
