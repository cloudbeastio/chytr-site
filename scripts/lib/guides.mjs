/**
 * Guides: pages written on this site (content/docs-guides/guides/*.md), not in the
 * release docs. The sync adds them to the nav as their own section, right after
 * Getting started, and adds a "Guides that use this" list to every feature page a
 * guide names in its `features` frontmatter. Pure functions; file I/O is in guides-apply.mjs.
 */
import matter from "gray-matter"

export const GUIDES_SECTION = { id: "guides", title: "Guides" }
export const GUIDE_GROUPS = ["Start here", "Marketing", "Sales", "Client delivery", "Operations"]
export const GUIDE_HEADINGS = ["What you end up with", "What you need", "Steps", "When a step is rejected or stuck", "Finished result", "Features used"]
export const BACKLINK_HEADING = "Guides that use this"

export function parseGuide(slug, text) {
  const parsed = matter(text)
  const fm = parsed.data
  const title = typeof fm.title === "string" ? fm.title.trim() : ""
  const description = typeof fm.description === "string" ? fm.description.trim() : ""
  const group = typeof fm.group === "string" ? fm.group.trim() : ""
  const order = Number.isFinite(fm.order) ? fm.order : 0
  const status = fm.status === "published" ? "published" : "draft"
  const unlisted = typeof fm.unlisted === "boolean" ? fm.unlisted : true
  const features = Array.isArray(fm.features) ? fm.features : []
  const body = parsed.content
  const problems = []
  const prefix = `guides/${slug}.md: `

  if (!title) {
    problems.push(prefix + "title is empty")
  }
  if (!description) {
    problems.push(prefix + "description is empty")
  }
  if (fm.section !== "guides") {
    problems.push(prefix + "section is not \"guides\"")
  }
  if (!GUIDE_GROUPS.includes(group)) {
    problems.push(prefix + `group "${group}" is not one of: ${GUIDE_GROUPS.join(", ")}`)
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    problems.push(prefix + `slug "${slug}" does not match /^[a-z0-9]+(?:-[a-z0-9]+)*$/`)
  }

  const lines = body.split("\n")
  for (const heading of GUIDE_HEADINGS) {
    const expected = `## ${heading}`
    const found = lines.some(line => line.trimEnd() === expected)
    if (!found) {
      problems.push(prefix + `missing section "## ${heading}"`)
    }
  }

  if (features.length === 0) {
    problems.push(prefix + "features is empty")
  }

  const featurePattern = /^(features|reference)\/[a-z0-9-]+$/
  for (const entry of features) {
    if (!featurePattern.test(entry)) {
      problems.push(prefix + `feature "${entry}" does not match /^(features|reference)\/[a-z0-9-]+$/`)
    }
  }

  const featuresUsedIdx = lines.findIndex(line => line.trimEnd() === "## Features used")
  if (featuresUsedIdx !== -1) {
    const afterFeaturesUsed = lines.slice(featuresUsedIdx + 1).join("\n")
    for (const entry of features) {
      const link = `(/docs/${entry})`
      if (!afterFeaturesUsed.includes(link)) {
        problems.push(prefix + `"Features used" does not link /docs/${entry}`)
      }
    }
  }

  return { slug, text, title, description, group, order, status, unlisted, features, body, problems }
}

export function sortGuides(guides) {
  return [...guides].sort((a, b) => {
    const idxA = GUIDE_GROUPS.indexOf(a.group)
    const idxB = GUIDE_GROUPS.indexOf(b.group)
    const groupA = idxA === -1 ? Infinity : idxA
    const groupB = idxB === -1 ? Infinity : idxB
    if (groupA !== groupB) return groupA - groupB
    if (a.order !== b.order) return a.order - b.order
    if (a.slug < b.slug) return -1
    if (a.slug > b.slug) return 1
    return 0
  })
}

export function mergeGuidesNav(nav, guides) {
  const copy = structuredClone(nav)

  // The guides section belongs to this site. Drop a copy left by an earlier run.
  copy.sections = copy.sections.filter(s => s.id !== "guides")
  if (!copy.sections.some(s => s.id === "getting-started")) {
    throw new Error("source nav has no \"getting-started\" section")
  }

  copy.sections.sort((a, b) => a.order - b.order)

  if (guides.length === 0) {
    copy.sections.forEach((s, i) => {
      s.order = i + 1
    })
    return copy
  }

  const sortedGuides = sortGuides(guides)
  const pages = sortedGuides.map((g, i) => ({
    slug: g.slug,
    title: g.title,
    order: i + 1,
    status: g.status,
    unlisted: g.unlisted,
    group: g.group
  }))

  const newSection = { id: "guides", title: "Guides", order: 0, pages }

  const gsIdx = copy.sections.findIndex(s => s.id === "getting-started")
  copy.sections.splice(gsIdx + 1, 0, newSection)

  copy.sections.forEach((s, i) => {
    s.order = i + 1
  })

  return copy
}

export function backlinksFor(guides) {
  const map = new Map()
  const sorted = sortGuides(guides)
  for (const guide of sorted) {
    if (guide.status !== "published" || guide.unlisted) continue
    for (const feature of guide.features) {
      if (!map.has(feature)) {
        map.set(feature, [])
      }
      map.get(feature).push({ title: guide.title, href: `/docs/guides/${guide.slug}` })
    }
  }
  return map
}

/** Removes a "Guides that use this" block (always the last block of a page). */
export function stripBacklinks(markdown) {
  const lines = markdown.split("\n")
  const at = lines.findIndex(line => line.trimEnd() === `## ${BACKLINK_HEADING}`)
  if (at === -1) return markdown
  return lines.slice(0, at).join("\n").replace(/\s+$/, "") + "\n"
}

/** Idempotent: an existing block is replaced, and no links means no block. */
export function applyBacklinks(markdown, links) {
  const base = stripBacklinks(markdown)
  if (links.length === 0) return base
  const linkLines = links.map(l => `- [${l.title}](${l.href})`).join("\n")
  return base.replace(/\s+$/, "") + `\n\n## ${BACKLINK_HEADING}\n\n${linkLines}\n`
}
