#!/usr/bin/env node
/**
 * Sync public docs into this site from a release checkout (preferred) or the source repo.
 *
 *   node scripts/sync-docs-from-wiki.mjs [/path/to/checkout]
 *
 * Source: <checkout>/docs/cockpit/ (release) or <checkout>/docs/public/cockpit/ (source repo)
 * Writes ONLY content/docs/** and public/docs/llms*.txt.
 * Applies the rename (Cockpit -> chytr, /docs/cockpit -> /docs), publishes the
 * self-host install section (a preview in the source, live on this site), and
 * fails the sync if any private data survives the transform. Never writes
 * landing-page files.
 *
 * Site-maintained pages: content/docs-site/<section>/<slug>.md replaces the synced
 * page of the same path. These pages hold text that exists only on this site, merged
 * by hand with the source page. content/docs-site/_sources.json records the hash of
 * the source text each one was merged from. When the source moves on, the sync stops
 * and names the page: merge the new source text in, then run again with
 * --record-site-pages to record the new hashes.
 */
import { cp, mkdir, readFile, readdir, rm, stat, writeFile, access } from "node:fs/promises"
import path from "node:path"
import { createHash } from "node:crypto"
import { fileURLToPath } from "node:url"
import { SITE_PUBLISHED_SECTIONS, findPrivateData, publishFrontmatter, renameText, transformNav } from "./lib/docs-transform.mjs"

const SITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DEST = path.join(SITE_ROOT, "content", "docs")
const DEST_PUBLIC = path.join(SITE_ROOT, "public", "docs")
const SITE_PAGES = path.join(SITE_ROOT, "content", "docs-site")
const SITE_PAGE_SOURCES = path.join(SITE_PAGES, "_sources.json")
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
  for (const file of await walk(SRC)) {
    const rel = path.relative(SRC, file)
    const [top] = rel.split(path.sep)
    if (SKIP_FILES.has(path.basename(rel))) continue
    let text = await readFile(file, "utf8")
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

  // Agent indexes: regenerate from the published pages rather than copy the wiki's
  // (those carry the source site's URLs).
  await mkdir(DEST_PUBLIC, { recursive: true })
  const nav = JSON.parse(await readFile(path.join(DEST, "_nav.json"), "utf8"))
  const index = ["# chytr docs", ""]
  const full = []
  for (const section of [...nav.sections].sort((a, b) => a.order - b.order)) {
    index.push(`## ${section.title}`, "")
    let group = ""
    for (const page of [...section.pages].sort((a, b) => a.order - b.order)) {
      if (page.status !== "published" || page.unlisted) continue
      if ((page.group || "") !== group) {
        group = page.group || ""
        if (group) index.push(...(index[index.length - 1] === "" ? [] : [""]), `### ${group}`, "")
      }
      const body = await readFile(path.join(DEST, section.id, `${page.slug}.md`), "utf8")
      const url = `https://chytr.ai/docs/${section.id}/${page.slug}`
      index.push(`- [${page.title}](${url})`)
      full.push(`# source: ${url}\n\n${body.replace(/^---[\s\S]*?---\n/, "").trim()}\n`)
    }
    index.push("")
  }
  await writeFile(path.join(DEST_PUBLIC, "llms.txt"), index.join("\n"), "utf8")
  await writeFile(path.join(DEST_PUBLIC, "llms-full.txt"), full.join("\n"), "utf8")
  for (const f of ["llms.txt", "llms-full.txt"]) {
    for (const hit of findPrivateData(await readFile(path.join(DEST_PUBLIC, f), "utf8"))) {
      problems.push(`public/docs/${f}: ${hit.name} "${hit.match}"`)
    }
  }

  if (problems.length) {
    console.error("sync stopped:\n" + problems.join("\n"))
    process.exit(1)
  }
  console.log(`synced ${written.length} files → content/docs, public/docs/llms*.txt (${Object.keys(sourceHashes).length} site-maintained)`)
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
