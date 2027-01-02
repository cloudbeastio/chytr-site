# chytr-site

Think of this site as a thesis to be tested against. It is my point of view on how an organization adopts AI, written down as work you can copy.

A lot of what is sold about AI agents right now is snake oil. This is how it can really be done, shown on real work, with the code there for you to check.

A company can hand its work to AI agents and still own its business, if it keeps the decisions, keeps the record, and can check the work.

## What is here and where to find it

| If you want | Go to |
|---|---|
| What chytr is and how its screens are organized | [Overview](https://www.chytr.ai/docs/getting-started/overview) |
| The ideas: agents propose, people decide | [Core concepts](https://www.chytr.ai/docs/getting-started/core-concepts) |
| To see it working in a few minutes | [Quickstart](https://www.chytr.ai/docs/getting-started/quickstart) |
| A real job done start to finish | [Guides](https://www.chytr.ai/docs/guides), starting with [“Connect your first agent”](https://www.chytr.ai/docs/guides/connect-your-first-agent) |
| What each screen does | [Feature pages](https://www.chytr.ai/docs/features) |
| To run it yourself | [Self-host](https://www.chytr.ai/docs/self-host), starting with [Requirements](https://www.chytr.ai/docs/self-host/requirements) |
| What an agent can call, and with which permissions | [MCP tools](https://www.chytr.ai/docs/reference/mcp-tools), [Permissions](https://www.chytr.ai/docs/reference/permissions) and [API keys](https://www.chytr.ai/docs/features/api-keys) |
| The whole docs set in one file, for an agent | [llms.txt](https://www.chytr.ai/docs/llms.txt) |

## This repository

Public site for chytr (chytr.ai). Next.js, static.

- `/` is the landing page.
- `/docs` is the thesis page, from `content/docs-landing/thesis.md`. Under it is the product and self-host documentation, rendered from `content/docs/` (markdown plus `_nav.json`).
- `/integrations` is a hub with one page per service chytr connects to, rendered from `content/integrations/`.

## Docs sync

Docs are authored in the private source repo under `docs/public/cockpit/`. Each chytr release
ships them as `docs/cockpit/`, with the release's own renames applied. Sync from a checkout of the
release, so the site matches the code people install:

```bash
npm run sync:docs -- /path/to/chytr-release-checkout
npm run check:docs
```

The sync also accepts the source repo, for a preview of unreleased docs.

The sync:

- renames Cockpit to chytr and `/docs/cockpit` to `/docs`;
- publishes the `self-host` install section, which the source keeps as draft (this site is where
  people read it);
- replaces wording that is true only on the publisher's own install (see `PUBLIC_WORDING` in
  `scripts/lib/docs-transform.mjs`);
- applies the site-maintained pages (below);
- copies screenshots: an image kept beside its page in the source, at
  `<section>/media/<page>/<name>.png`, goes to `public/docs/<section>/<page>/<name>.png`, and the
  page's `![alt](media/<page>/<name>.png)` line is pointed there. `public/docs/_synced-media.json`
  lists what the last sync copied, so an image the source drops is removed. Put feature-page
  screenshots in the source, never in a site-maintained page;
- regenerates `public/docs/llms*.txt`;
- fails if any private data (UUID, email, internal hostname, project ref, task id, key) or
  private wording survives.

Lowercase `cockpit` inside API paths (`/cockpit/api/...`), MCP tool names, and scopes is the real
wire format and is intentionally left as-is.

No login. Do not edit `content/docs/` by hand; fix the source (or the guide) and re-sync.

### Site-maintained pages

A page under `content/docs-site/<section>/<slug>.md` replaces the synced page with the same path.
Use it only for text that exists on this site and not in the source, such as the self-host function
reference. Each of these pages is a hand merge of the source page and the site-only text.

`content/docs-site/_sources.json` records the hash of the source text each page was merged from.
When the source page changes, the sync stops and names the page. Merge the new source text into the
site page, check each fact against the release, then record the new hashes:

```bash
npm run sync:docs -- /path/to/chytr-release-checkout --record-site-pages
```

### Pages ahead of the release

Some pages can be published before the release that ships their text, when the installed version
already does what they describe. `content/docs-site/_ahead.json` lists them, with the older release
and the hash of each page file in it (`null` for a page that release does not have).

A sync from a checkout that still has the older text, or lacks one of the pages, stops before it
writes anything and names the pages. A later release that has them passes with no extra step. After
that sync, delete `_ahead.json`.

To publish pages this way, sync from an export of the source made with the release's own export
script, never from the raw source, and check that nothing else differs from the published release.

### Guides

Guides are written here, not in the release docs. They live in `content/docs-guides/`:

- `guides/<slug>.md` is one guide. Frontmatter: `title`, `description`, `section: guides`, `group`
  (one of Start here, Marketing, Sales, Client delivery, Operations), `order`, `status`, `unlisted`,
  and `features` (the feature and reference pages it uses, such as `features/tasks`).
- `_example/larkfield.json` is the one made-up company every guide uses. Take names from it and add
  new ones there, not in a page.

Every sync adds the guides as the **Guides** section, right after Getting started, lists them in
`llms.txt`, and writes a "Guides that use this" list at the end of each page named in `features`.
A group shows only when it has a page. To apply guides without a release checkout:

```bash
npm run sync:guides
npm run check:docs
npm test
```

Each guide has these sections, in this order, and the sync stops if one is missing: What you end up
with, What you need, Steps, When a step is rejected or stuck, Finished result, Features used.
"Features used" links every page in `features`.

Rules for a guide:

- Run it on a new install of the release before writing it up, with the made-up data. Screenshots
  come from that install and go in `public/docs/guides/<slug>/`.
- One exception: `how-we-run-our-marketing` shows CloudBeast's own published marketing instead of a
  test run, with cropped screenshots of our own posts. It may name CloudBeast, Mark and the
  marketing engine. Every other rule here still applies to it, and no other guide may do this.
- Describe only what the installable version does. From v0.1.9 a new install can wake
  agents and run schedules, but both are off until an admin turns them on. Say how the agent gets
  its work.
- No real client, contact or agent names, task numbers, session links or private URLs, in pages,
  images, commits or pull requests. Made-up email addresses use a `.example` domain; the check
  allows those and no others. Pass the names to block in `DOCS_PRIVATE_NAMES`.

### Promo video

The video shows on `/docs` and on the home page `/`, where it sits under the clone line and above
"The chyt". Both use the `DocsVideo` component and the same files, so there is one copy. The home
page leaves out the line above the player.

The video is written here, not in the release docs. `content/docs-landing/video.json` holds its
title, the line above it, the file paths, the size and the on-screen text. The files are in
`public/docs/media/`. A sync does not touch either. `/docs` in markdown and `llms.txt` get one line
with the title and link.

Keep the video at 5 MB or less, in H.264 with the index at the front of the file (`+faststart`), so
it plays before it is fully downloaded. The page loads only the still image until the reader presses
play. `npm test` checks the size, the index and the files.

### Integration pages

`/integrations` and `/integrations/<name>` sit outside `/docs`. They are for people who do not know
chytr yet and searched for a provider's name. Each page is one file, `content/integrations/<name>.md`.
Start from `content/integrations/_template.md`; a file that starts with `_` is never published.

Frontmatter: `name` (the provider, as the hub shows it), `title` (the page title, written for the
search "<name> + AI agents / business OS"), `description`, `summary` (one line for the hub),
`order`, `status` (`published` or `draft`), `checked_on` (the release tag the steps were run on),
and `docs` (the docs pages the page links, such as `self-host/database`).

The hub lists every provider on the app's Integrations settings screen, in the same groups, from
`content/integrations/_hub.json`. An entry has a `summary` while its page is not written, and shows
"Page coming soon" with no link. Do not add an empty page for it. When you publish a page, replace
that entry's `summary` with `"slug": "<name>"`; the hub then links the page and shows the page's own
`summary`. The build and `npm test` fail when a published page is missing from the list. The sitemap
lists published pages with no other edit. A draft is not built.

Each page has these sections, in this order, and the sync stops if one is missing or out of order:
What it does in chytr, What you need, Set it up (numbered steps), What it can access, Limits,
Related docs and guides. "Related docs and guides" links every page in `docs`.

Links go both ways. Every sync, and `npm run sync:guides`, writes an "Integration pages" list at
the end of each docs page named in `docs`, and on the docs page for the Integrations screen, which
also links the hub. Do not copy docs text into an integration page; link it.

Rules for an integration page:

- Run every step on a clean install of the current release before writing it, with its own project
  name and ports. If a step cannot be run, keep the page a draft and say so; do not write the step
  from the code.
- Screenshots come from that install, with the made-up company from the guides, and go in
  `public/integrations/<name>/`. No keys, tokens or real email addresses in an image.
- State the limits plainly. A new install has no scheduler, so nothing syncs, sends or wakes an
  agent on a clock. Say what does run and how the reader runs it.
- Check the provider's steps against the provider's own current docs. Follow the provider's rules
  on its name and logo, and use no wording that implies a partnership.
- The same privacy rules as a guide: no real names, internal ids or private links, in pages,
  images, commits or pull requests.
- Do not print a repository address or a `git clone` URL. Say "clone the repository" and link
  Requirements and the early-access list (`/#early-access`). `npm test` fails if a page has one.

```bash
npm run sync:guides
npm run check:docs
npm test
npm run build && npm run check:seo
```

### Docs landing page

`content/docs-landing/thesis.md` is the page at `/docs`. It is written here, so the docs sync never
changes it. The video in `video.json` shows after the first two paragraphs. `{{X_LINK}}` becomes the
link to the X profile in `X_HANDLE` (`lib/site.ts`). The sync puts the claim at the top of
`llms.txt`. The opening, the claim and the table at the top of this README are copies: change them
here too, or `npm test` fails. After an edit, run `npm run sync:guides`.

### Sidebar groups

A page in `_nav.json` may carry a `group`, with levels separated by ` · `
(`Organization · Departments · Sales`). The sidebar, the docs index and `llms.txt` show the pages
under those headings, in page order. The sync keeps pages of one group together. Groups never
change a URL.

## Sitemap, robots and page addresses

`/sitemap.xml` and `/robots.txt` are built by `app/sitemap.ts` and `app/robots.ts`. The sitemap
lists the home page, the license page and every published, listed docs page, so a new docs page
appears on the next build with no manual edit. The hub and every published integration page are
listed the same way. Any other new page outside `/docs` is added to `STATIC_PATHS` in
`app/sitemap.ts`.

`SITE_URL` in `lib/site.ts` is the address that answers without a redirect (`www`). Canonical
tags, `og:url` and the sitemap all use it. After a build, check them:

```bash
npm run build
npm run check:seo
```

The check fails when a page has no title or description of its own, shares one with another page,
has a canonical tag or `og:url` on another address, or is missing from the sitemap. It also reads the
JSON-LD: it must parse, and a list may only link pages in the sitemap.

## License wording

chytr is source-available under the Functional Source License (FSL-1.1-ALv2); each release becomes
Apache 2.0 after two years. Use that exact sentence wherever the site describes the license, and no
other licensing label.

## Agent log hooks

Claude Code (`.claude/settings.json`) and Cursor (`.cursor/hooks.json`) sessions in this repo send
their hook events to a Cockpit Logs page through `scripts/agent-hooks/agent-log.sh`. Set
`COCKPIT_URL` (the Cockpit origin) and `COCKPIT_INGEST_PAT` (a token with only the
`agent_logs:write` scope) in the agent's environment. With either unset, the hook makes no call
and prints nothing. It never blocks or fails a session. The script is the same one the Cockpit
release ships.
