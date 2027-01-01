/**
 * File side of the guides layer. Used by the docs sync (after the release pages are
 * written) and by `npm run sync:guides` (guides only, on the pages already here).
 * Both runs give the same result: applying twice changes nothing.
 */
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { findPrivateData } from "./docs-transform.mjs"
import { GUIDES_SECTION, applyBacklinks, backlinksFor, mergeGuidesNav, parseGuide, sortGuides, stripBacklinks } from "./guides.mjs"
import { readLanding } from "./landing.mjs"

const isDir = (dir) => stat(dir).then((s) => s.isDirectory(), () => false)

/** Reads content/docs-guides/guides/*.md. Returns parsed guides plus every problem found. */
export async function readGuides(siteRoot) {
  const dir = path.join(siteRoot, "content", "docs-guides", GUIDES_SECTION.id)
  const guides = []
  const problems = []
  if (!(await isDir(dir))) return { guides, problems }
  for (const name of (await readdir(dir)).sort()) {
    if (!name.endsWith(".md")) continue
    const guide = parseGuide(name.slice(0, -3), await readFile(path.join(dir, name), "utf8"))
    problems.push(...guide.problems)
    for (const hit of findPrivateData(guide.text)) problems.push(`guides/${name}: ${hit.name} "${hit.match}"`)
    guides.push(guide)
  }
  return { guides: sortGuides(guides), problems }
}

/**
 * Writes the guides into content/docs: the pages, the nav section, and the back-links
 * on the feature pages. Returns problems; the caller decides whether to stop.
 */
export async function applyGuides(siteRoot) {
  const dest = path.join(siteRoot, "content", "docs")
  const { guides, problems } = await readGuides(siteRoot)

  const sectionDir = path.join(dest, GUIDES_SECTION.id)
  await rm(sectionDir, { recursive: true, force: true })
  if (guides.length > 0) await mkdir(sectionDir, { recursive: true })
  for (const guide of guides) await writeFile(path.join(sectionDir, `${guide.slug}.md`), guide.text, "utf8")

  // The shared example every guide uses. Guides link it at /docs/guides/larkfield.json.
  const example = path.join(siteRoot, "content", "docs-guides", "_example", "larkfield.json")
  const exampleText = await readFile(example, "utf8").catch(() => null)
  if (exampleText === null) {
    if (guides.length > 0) problems.push("content/docs-guides/_example/larkfield.json is missing")
  } else {
    try {
      JSON.parse(exampleText)
    } catch {
      problems.push("content/docs-guides/_example/larkfield.json is not valid JSON")
    }
    for (const hit of findPrivateData(exampleText)) problems.push(`_example/larkfield.json: ${hit.name} "${hit.match}"`)
    const publicDir = path.join(siteRoot, "public", "docs", "guides")
    await mkdir(publicDir, { recursive: true })
    await copyFile(example, path.join(publicDir, "larkfield.json"))
  }

  const navPath = path.join(dest, "_nav.json")
  const nav = JSON.parse(await readFile(navPath, "utf8"))
  if (nav.sections.some((s) => s.id === GUIDES_SECTION.id && s.site !== true)) {
    problems.push(`_nav.json: the source docs now have their own "${GUIDES_SECTION.id}" section. Rename one of them.`)
  }
  const merged = mergeGuidesNav(nav, guides)
  for (const section of merged.sections) if (section.id === GUIDES_SECTION.id) section.site = true
  await writeFile(navPath, JSON.stringify(merged, null, 2) + "\n", "utf8")

  // Back-links: every listed page gets its block rewritten, so a link that a guide
  // no longer names goes away on the next run.
  const links = backlinksFor(guides)
  const seen = new Set()
  for (const section of merged.sections) {
    if (section.id === GUIDES_SECTION.id) continue
    for (const page of section.pages) {
      const key = `${section.id}/${page.slug}`
      const file = path.join(dest, section.id, `${page.slug}.md`)
      const text = await readFile(file, "utf8").catch(() => null)
      if (text === null) continue
      seen.add(key)
      const next = links.has(key) ? applyBacklinks(text, links.get(key)) : stripBacklinks(text)
      if (next !== text) await writeFile(file, next, "utf8")
    }
  }
  for (const key of links.keys()) {
    if (!seen.has(key)) problems.push(`guides: "${key}" is named in a guide's features but is not a page in the docs`)
  }
  return { guides, problems }
}

/** llms.txt and llms-full.txt, from the published pages in nav order. */
export async function writeAgentIndexes(siteRoot) {
  const dest = path.join(siteRoot, "content", "docs")
  const destPublic = path.join(siteRoot, "public", "docs")
  const problems = []
  await mkdir(destPublic, { recursive: true })
  const nav = JSON.parse(await readFile(path.join(dest, "_nav.json"), "utf8"))
  const landing = await readLanding(siteRoot)
  const index = [
    "# chytr docs", "",
    `> ${landing.claim}`, "",
    `- [${landing.title}](https://chytr.ai/docs)`,
    "- [Full text of every page in one file](https://chytr.ai/docs/llms-full.txt)", "",
  ]
  // The landing page video, when there is one: title and link only.
  const videoText = await readFile(path.join(siteRoot, "content", "docs-landing", "video.json"), "utf8").catch(() => null)
  if (videoText !== null) {
    const video = JSON.parse(videoText)
    index.push(`Video: [${video.title}](https://chytr.ai${video.src})`, "")
  }
  const full = [`# source: https://chytr.ai/docs\n\n${landing.markdown}\n`]
  for (const section of [...nav.sections].sort((a, b) => a.order - b.order)) {
    index.push(`## ${section.title}`, "")
    let group = ""
    for (const page of [...section.pages].sort((a, b) => a.order - b.order)) {
      if (page.status !== "published" || page.unlisted) continue
      if ((page.group || "") !== group) {
        group = page.group || ""
        if (group) index.push(...(index[index.length - 1] === "" ? [] : [""]), `### ${group}`, "")
      }
      const body = await readFile(path.join(dest, section.id, `${page.slug}.md`), "utf8")
      const url = `https://chytr.ai/docs/${section.id}/${page.slug}`
      index.push(`- [${page.title}](${url})`)
      full.push(`# source: ${url}\n\n${body.replace(/^---[\s\S]*?---\n/, "").trim()}\n`)
    }
    index.push("")
  }
  await writeFile(path.join(destPublic, "llms.txt"), index.join("\n"), "utf8")
  await writeFile(path.join(destPublic, "llms-full.txt"), full.join("\n"), "utf8")
  for (const f of ["llms.txt", "llms-full.txt"]) {
    for (const hit of findPrivateData(await readFile(path.join(destPublic, f), "utf8"))) {
      problems.push(`public/docs/${f}: ${hit.name} "${hit.match}"`)
    }
  }
  return problems
}
