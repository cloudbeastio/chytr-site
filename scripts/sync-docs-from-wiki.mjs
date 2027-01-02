#!/usr/bin/env node
/**
 * Sync public docs into this site from a release checkout (preferred) or the source repo.
 *
 *   node scripts/sync-docs-from-wiki.mjs [/path/to/checkout]
 *
 * Source: <checkout>/docs/cockpit/ (release) or <checkout>/docs/public/cockpit/ (source repo)
 * Writes ONLY content/docs/**, public/docs/llms*.txt and the source screenshots
 * (public/docs/<section>/<page>/*, listed in public/docs/_synced-media.json).
 * Applies the rename (Cockpit -> chytr, /docs/cockpit -> /docs), publishes the
 * self-host install section (a preview in the source, live on this site), and
 * fails the sync if any private data survives the transform. Never writes
 * landing-page files.
 *
 * Guides: content/docs-guides/guides/<slug>.md are written on this site. Every run adds
 * them as the "Guides" nav section (after Getting started), lists them in llms.txt, and
 * adds a "Guides that use this" list to each feature page a guide names. See
 * scripts/lib/guides.mjs. `npm run sync:guides` runs only this step.
 *
 * Site-maintained pages: content/docs-site/<section>/<slug>.md replaces the synced
 * page of the same path. These pages hold text that exists only on this site, merged
 * by hand with the source page. content/docs-site/_sources.json records the hash of
 * the source text each one was merged from. When the source moves on, the sync stops
 * and names the page: merge the new source text in, then run again with
 * --record-site-pages to record the new hashes.
 *
 * Screenshots: an image at <section>/media/<page>/<name>.<ext> in the source is copied to
 * public/docs/<section>/<page>/<name>.<ext>, and the page's relative link to it is pointed there.
 * See scripts/lib/docs-media.mjs. Images from the last sync that the source no longer has are removed.
 *
 * Pages ahead of the release: content/docs-site/_ahead.json lists pages this site took before
 * the release that ships them. A checkout that would take one back stops the sync before anything
 * is written. See scripts/lib/ahead.mjs.
 */
import { cp, mkdir, readFile, readdir, rm, stat, writeFile, access } from "node:fs/promises"
import path from "node:path"
import { createHash } from "node:crypto"
import { fileURLToPath } from "node:url"
import { applyGuides, writeAgentIndexes } from "./lib/guides-apply.mjs"
import { checkAhead } from "./lib/ahead.mjs"
import { isMedia, mediaDest, rewriteMediaLinks } from "./lib/docs-media.mjs"
import { applyIntegrations } from "./lib/integrations-apply.mjs"
import { SITE_PUBLISHED_SECTIONS, findPrivateData, publishFrontmatter, renameText, transformNav } from "./lib/docs-transform.mjs"

const SITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DEST = path.join(SITE_ROOT, "content", "docs")
const SITE_PAGES = path.join(SITE_ROOT, "content", "docs-site")
const SITE_PAGE_SOURCES = path.join(SITE_PAGES, "_sources.json")
const AHEAD = path.join(SITE_PAGES, "_ahead.json")
const PUBLIC_DOCS = path.join(SITE_ROOT, "public", "docs")
const MEDIA_RECORD = path.join(PUBLIC_DOCS, "_synced-media.json")
const ARGS = process.argv.slice(2)
const RECORD_SITE_PAGES = ARGS.includes("--record-site-pages")
const WIKI_ROOT =
  ARGS.find((arg) => !arg.startsWith("--")) ||
  process.env.CB_WIKI_REPO_PATH ||
  path.resolve(SITE_ROOT, "..", "cb-wiki-2")
// A release checkout keeps the docs in docs/cockpit. The source repo keeps them in docs/public/cockpit.
const SRC_CANDIDATES = [path.join(WIKI_ROOT, "docs", "cockpit"), path.join(WIKI_ROOT, "docs", "public", "cockpit")]
let SRC = SRC_CANDIDATES[0]
const SKIP_FILES = new Set(["README.md", "llms.txt", "llms-full.txt"])

async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walk(full)))
    else out.push(full)
  }
  return out
}

const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("hex")

async function readSitePages() {
  const pages = new Map()
  const exists = await stat(SITE_PAGES).then((s) => s.isDirectory()).catch(() => false)
  if (!exists) return pages
  for (const file of await walk(SITE_PAGES)) {
    if (!file.endsWith(".md")) continue
    pages.set(path.relative(SITE_PAGES, file).split(path.sep).join("/"), await readFile(file, "utf8"))
  }
  return pages
}

async function main() {
  let found = false
  for (const candidate of SRC_CANDIDATES) {
    if (await access(path.join(candidate, "_nav.json")).then(() => true, () => false)) {
      SRC = candidate
      found = true
      break
    }
  }
  if (!found) throw new Error(`missing source: ${SRC_CANDIDATES.map((c) => `${c}/_nav.json`).join(" or ")}`)

  const aheadText = await readFile(AHEAD, "utf8").catch(() => null)
  if (aheadText !== null) {
    const hashes = new Map()
    for (const file of await walk(SRC)) {
      hashes.set(path.relative(SRC, file).split(path.sep).join("/"), sha256(await readFile(file, "utf8")))
    }
    const behind = checkAhead(JSON.parse(aheadText), hashes)
    if (behind.length) throw new Error("sync stopped, nothing was changed:\n" + behind.join("\n"))
  }

  await rm(DEST, { recursive: true, force: true })
  await mkdir(DEST, { recursive: true })

  const sitePages = await readSitePages()
  let recorded = {}
  try {
    recorded = JSON.parse(await readFile(SITE_PAGE_SOURCES, "utf8").catch(() => "{}"))
  } catch {
    throw new Error("content/docs-site/_sources.json is not valid JSON")
  }
  const sourceHashes = {}
  const stale = []
  const problems = []
  const written = []
  const media = []
  const linkedMedia = []
  for (const file of await walk(SRC)) {
    const rel = path.relative(SRC, file)
    const [top] = rel.split(path.sep)
    if (SKIP_FILES.has(path.basename(rel))) continue
    if (isMedia(rel)) {
      const { dest, problem } = mediaDest(rel.split(path.sep).join("/"))
      if (problem) problems.push(problem)
      else media.push({ file, dest })
      continue
    }
    let text = await readFile(file, "utf8")
    if (rel.endsWith(".md")) {
      const rewritten = rewriteMediaLinks(text, rel.split(path.sep).join("/"))
      text = rewritten.text
      linkedMedia.push(...rewritten.linked.map((served) => ({ rel, served })))
    }
    text = path.basename(rel) === "_nav.json" ? transformNav(text) : renameText(text)
    if (SITE_PUBLISHED_SECTIONS.has(top) && rel.endsWith(".md")) text = publishFrontmatter(text)
    const key = rel.split(path.sep).join("/")
    if (sitePages.has(key)) {
      sourceHashes[key] = sha256(text)
      if (recorded[key] !== sourceHashes[key]) stale.push(key)
      text = sitePages.get(key)
      sitePages.delete(key)
    }
    for (const hit of findPrivateData(text)) problems.push(`${rel}: ${hit.name} "${hit.match}"`)
    const dest = path.join(DEST, rel)
    await mkdir(path.dirname(dest), { recursive: true })
    await writeFile(dest, text, "utf8")
    written.push(rel)
  }

  for (const key of sitePages.keys()) problems.push(`content/docs-site/${key}: no source page with this path`)
  if (RECORD_SITE_PAGES) {
    await writeFile(SITE_PAGE_SOURCES, JSON.stringify(sourceHashes, null, 2) + "\n", "utf8")
  } else if (stale.length) {
    problems.push(
      ...stale.map((key) => `content/docs-site/${key}: the source page changed. Merge it, then run with --record-site-pages`)
    )
  }

  // Screenshots: drop the ones the last sync copied, then copy this checkout's.
  const previous = JSON.parse(await readFile(MEDIA_RECORD, "utf8").catch(() => "[]"))
  for (const dest of previous) await rm(path.join(PUBLIC_DOCS, dest), { force: true })
  for (const { file, dest } of media) {
    await mkdir(path.dirname(path.join(PUBLIC_DOCS, dest)), { recursive: true })
    await cp(file, path.join(PUBLIC_DOCS, dest))
  }
  const copied = new Set(media.map((m) => m.dest))
  for (const { rel, served } of linkedMedia) {
    if (!copied.has(served)) problems.push(`${rel}: image /docs/${served} is not in the source`)
  }
  await writeFile(MEDIA_RECORD, JSON.stringify([...copied].sort(), null, 2) + "\n", "utf8")

  // Guides are written on this site (content/docs-guides). Add them to the fresh pages:
  // their own nav section, and a back-link on every feature page a guide uses.
  const guideRun = await applyGuides(SITE_ROOT)
  problems.push(...guideRun.problems)

  // Integration pages live outside /docs (content/integrations). Write their links onto the
  // docs pages they name, after the guides, which rewrite the end of each page.
  const integrationRun = await applyIntegrations(SITE_ROOT)
  problems.push(...integrationRun.problems)

  // Agent indexes: regenerate from the published pages rather than copy the wiki's
  // (those carry the source site's URLs).
  problems.push(...(await writeAgentIndexes(SITE_ROOT)))

  if (problems.length) {
    console.error("sync stopped:\n" + problems.join("\n"))
    process.exit(1)
  }
  console.log(`synced ${written.length} files, ${media.length} image(s) → content/docs, public/docs (${Object.keys(sourceHashes).length} site-maintained, ${guideRun.guides.length} guide(s))`)
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
