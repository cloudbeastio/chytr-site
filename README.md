# chytr-site

Public site for chytr (chytr.ai). Next.js, static.

- `/` is the landing page.
- `/docs` is the product and self-host documentation, rendered from `content/docs/` (markdown plus `_nav.json`).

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
- regenerates `public/docs/llms*.txt`;
- fails if any private data (UUID, email, internal hostname, project ref, task id, key) or
  private wording survives.

Lowercase `cockpit` inside API paths (`/cockpit/api/...`), MCP tool names, and scopes is the real
wire format and is intentionally left as-is.

No login. Do not edit `content/docs/` by hand; fix the source and re-sync.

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

### Sidebar groups

A page in `_nav.json` may carry a `group`, with levels separated by ` · `
(`Organization · Departments · Sales`). The sidebar, the docs index and `llms.txt` show the pages
under those headings, in page order. Groups never change a URL.

## License wording

chytr is source-available under the Functional Source License (FSL-1.1-ALv2); each release becomes
Apache 2.0 after two years. Use that exact sentence wherever the site describes the license, and no
other licensing label.
