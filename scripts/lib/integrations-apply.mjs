import { readFile, readdir, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { findPrivateData } from "./docs-transform.mjs"
import { applyIntegrationLinks, integrationLinksFor, parseIntegration, sortIntegrations, stripIntegrationLinks } from "./integrations.mjs"

export async function readIntegrations(siteRoot) {
  const dir = path.join(siteRoot, "content", "integrations")
  let entries
  try {
    const s = await stat(dir)
    if (!s.isDirectory()) return { integrations: [], problems: [] }
    entries = await readdir(dir)
  } catch {
    return { integrations: [], problems: [] }
  }
  const problems = []
  const items = []
  for (const name of entries.sort()) {
    if (!name.endsWith(".md") || name.startsWith("_")) continue
    const fileText = await readFile(path.join(dir, name), "utf8")
    const item = parseIntegration(name.slice(0, -3), fileText)
    problems.push(...item.problems)
    for (const hit of findPrivateData(item.text)) {
      problems.push(`integrations/${name}: ${hit.name} "${hit.match}"`)
    }
    items.push(item)
  }
  const seenTitles = new Map()
  const seenDescs = new Map()
  const reportedTitles = new Set()
  const reportedDescs = new Set()
  for (const item of items) {
    if (item.title) {
      if (seenTitles.has(item.title)) {
        if (!reportedTitles.has(item.title)) {
          problems.push(`integrations: title "${item.title}" is used by more than one page`)
          reportedTitles.add(item.title)
        }
      } else {
        seenTitles.set(item.title, true)
      }
    }
    if (item.description) {
      if (seenDescs.has(item.description)) {
        if (!reportedDescs.has(item.description)) {
          problems.push(`integrations: description "${item.description}" is used by more than one page`)
          reportedDescs.add(item.description)
        }
      } else {
        seenDescs.set(item.description, true)
      }
    }
  }
  return { integrations: sortIntegrations(items), problems }
}

export async function applyIntegrations(siteRoot) {
  const { integrations, problems } = await readIntegrations(siteRoot)
  const dest = path.join(siteRoot, "content", "docs")
  const nav = JSON.parse(await readFile(path.join(dest, "_nav.json"), "utf8"))
  const links = integrationLinksFor(integrations)
  const seen = new Set()
  for (const section of nav.sections) {
    for (const page of section.pages) {
      const key = `${section.id}/${page.slug}`
      const file = path.join(dest, section.id, `${page.slug}.md`)
      let text
      try {
        text = await readFile(file, "utf8")
      } catch {
        text = null
      }
      if (text === null) continue
      seen.add(key)
      const next = links.has(key) ? applyIntegrationLinks(text, links.get(key)) : stripIntegrationLinks(text)
      if (next !== text) {
        await writeFile(file, next)
      }
    }
  }
  for (const key of links.keys()) {
    if (!seen.has(key)) {
      problems.push(`integrations: "${key}" is named in a page's docs but is not a page in the docs`)
    }
  }
  return { integrations, problems }
}
