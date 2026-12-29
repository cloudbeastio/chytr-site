import matter from "gray-matter"

/** Integration section headings in required order. */
export const INTEGRATION_HEADINGS = ["What it does in chytr", "What you need", "Set it up", "What it can access", "Limits", "Related docs and guides"]

/** Heading for the auto-generated integration links section. */
export const INTEGRATION_LINKS_HEADING = "Integration pages"

/** Docs path for the integrations hub page. */
export const HUB_DOC = "features/integrations"

/** Parse an integration markdown file into a structured object. */
export function parseIntegration(slug, text) {
  const parsed = matter(text)
  const fm = parsed.data
  const name = typeof fm.name === "string" ? fm.name.trim() : ""
  const title = typeof fm.title === "string" ? fm.title.trim() : ""
  const description = typeof fm.description === "string" ? fm.description.trim() : ""
  const summary = typeof fm.summary === "string" ? fm.summary.trim() : ""
  const order = Number.isFinite(fm.order) ? fm.order : 0
  const status = fm.status === "published" ? "published" : "draft"
  const checkedOn = typeof fm.checked_on === "string" ? fm.checked_on.trim() : ""
  const docs = Array.isArray(fm.docs) ? fm.docs : []
  const body = parsed.content
  const problems = []
  const prefix = `integrations/${slug}.md: `

  if (!name) problems.push(prefix + "name is empty")
  if (!title) problems.push(prefix + "title is empty")
  if (!description) problems.push(prefix + "description is empty")
  if (!summary) problems.push(prefix + "summary is empty")
  if (!/^v\d+\.\d+\.\d+$/.test(checkedOn)) problems.push(prefix + `checked_on "${checkedOn}" is not a release tag like v0.1.7`)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) problems.push(prefix + `slug "${slug}" is not lowercase words joined by hyphens`)

  const bodyLines = body.split("\n")

  for (const heading of INTEGRATION_HEADINGS) {
    const target = `## ${heading}`
    const found = bodyLines.some(line => line.trimEnd() === target)
    if (!found) problems.push(prefix + `missing section "## ${heading}"`)
  }

  const presentIdx = []
  for (const heading of INTEGRATION_HEADINGS) {
    const target = `## ${heading}`
    const idx = bodyLines.findIndex(line => line.trimEnd() === target)
    if (idx !== -1) presentIdx.push(idx)
  }
  let outOfOrder = false
  for (let i = 1; i < presentIdx.length; i++) {
    if (presentIdx[i] < presentIdx[i - 1]) {
      outOfOrder = true
      break
    }
  }
  if (outOfOrder) problems.push(prefix + "sections are out of order")

  const setUpIdx = bodyLines.findIndex(line => line.trimEnd() === "## Set it up")
  if (setUpIdx !== -1) {
    let hasSteps = false
    for (let i = setUpIdx + 1; i < bodyLines.length; i++) {
      if (bodyLines[i].startsWith("## ")) break
      if (/^(?:### 1\. |1\. )/.test(bodyLines[i])) {
        hasSteps = true
        break
      }
    }
    if (!hasSteps) problems.push(prefix + `"Set it up" has no numbered steps`)
  }

  if (docs.length === 0) problems.push(prefix + "docs is empty")
  for (const entry of docs) {
    if (!/^(features|reference|self-host|getting-started|guides)\/[a-z0-9-]+$/.test(entry)) {
      problems.push(prefix + `doc "${entry}" is not a docs page path`)
    }
  }

  const relatedIdx = bodyLines.findIndex(line => line.trimEnd() === "## Related docs and guides")
  if (relatedIdx !== -1) {
    const relatedText = bodyLines.slice(relatedIdx + 1).join("\n")
    for (const entry of docs) {
      if (!relatedText.includes(`(/docs/${entry})`)) {
        problems.push(prefix + `"Related docs and guides" does not link /docs/${entry}`)
      }
    }
  }

  return { slug, text, name, title, description, summary, order, status, checkedOn, docs, body, problems }
}

/** Return a new array sorted by order ascending, then slug ascending. */
export function sortIntegrations(list) {
  return [...list].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0
  })
}

/** Build a Map of docs page keys to integration link arrays. */
export function integrationLinksFor(list) {
  const sorted = sortIntegrations(list)
  const published = sorted.filter(item => item.status === "published")
  const map = new Map()

  if (published.length === 0) return map

  const hubLinks = [{ title: "All integrations", href: "/integrations" }]
  const hubHrefs = new Set(["/integrations"])
  for (const item of published) {
    const href = `/integrations/${item.slug}`
    if (!hubHrefs.has(href)) {
      hubLinks.push({ title: item.name, href })
      hubHrefs.add(href)
    }
  }
  map.set(HUB_DOC, hubLinks)

  for (const item of published) {
    const href = `/integrations/${item.slug}`
    for (const entry of item.docs) {
      if (!map.has(entry)) {
        map.set(entry, [])
      }
      const arr = map.get(entry)
      const exists = arr.some(l => l.href === href)
      if (!exists) {
        arr.push({ title: item.name, href })
      }
    }
  }

  return map
}

/** Remove the integration links section from markdown. */
export function stripIntegrationLinks(markdown) {
  const lines = markdown.split("\n")
  const headingLine = `## ${INTEGRATION_LINKS_HEADING}`
  const startIdx = lines.findIndex(line => line.trimEnd() === headingLine)
  if (startIdx === -1) return markdown

  let endIdx = lines.length
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      endIdx = i
      break
    }
  }

  const before = lines.slice(0, startIdx).join("\n").replace(/\s+$/, "")
  const afterRaw = lines.slice(endIdx).join("\n")
  const afterTrimmed = afterRaw.replace(/^(?:[ \t]*\n)+/, "").replace(/\s+$/, "")

  let result = before
  if (afterTrimmed.length > 0) {
    result = before + "\n\n" + afterTrimmed
  }

  return result.replace(/\n*$/, "") + "\n"
}

/** Append integration links section to markdown (idempotent). */
export function applyIntegrationLinks(markdown, links) {
  const base = stripIntegrationLinks(markdown)
  if (links.length === 0) return base

  const trimmed = base.replace(/\s+$/, "")
  const linkLines = links.map(l => `- [${l.title}](${l.href})`).join("\n")
  return trimmed + `\n\n## ${INTEGRATION_LINKS_HEADING}\n\n` + linkLines + "\n"
}
