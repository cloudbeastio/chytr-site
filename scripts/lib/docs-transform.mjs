/**
 * Rename + private-data scrub for the public docs port.
 * Source docs are written for "Cockpit" under /docs/cockpit. This site publishes
 * them as "chytr" under /docs. Order matters: URLs first, then the product name.
 */

const RENAMES = [
  // Site paths: /docs/cockpit/x -> /docs/x
  [/\]\(https:\/\/cloudbeast\.io\/docs\/cockpit(?=[/)#])/g, "](https://chytr.ai/docs"],
  [/https:\/\/cloudbeast\.io\/docs\/cockpit/g, "https://chytr.ai/docs"],
  [/\/docs\/cockpit(?=[/)#`\s"']|$)/g, "/docs"],
  // Self-host banner: the release replaces the source's preview note with this line.
  [
    /> \*\*Preview\.\*\*[^\n]*/g,
    "> **Pre-release.** Not yet verified by an outside install. The baseline installs on a clean stack in CI (see EXPORT.md); report anything that does not match these steps.",
  ],
  // Example hostnames
  [/cockpit\.example\.com/g, "chytr.example.com"],
  // Product name
  [/\bCockpit\b/g, "chytr"],
  [/\bCOCKPIT\b/g, "CHYTR"],
]

/** Anything matching these must never reach the public site. */
export const PRIVATE_PATTERNS = [
  { name: "uuid", re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi },
  // Addresses on reserved example domains (RFC 2606) cannot belong to anyone, so the
  // guides' made-up company may use them.
  { name: "email", re: /\b[A-Z0-9._%+-]+@(?![A-Z0-9.-]*\.example\b)(?!example\.(?:com|org|net)\b)[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { name: "supabase-project-ref", re: /\b(?:oxouemuxadqcpkjzfatz|jxavpigmekqcinvabpzq)\b/g },
  { name: "internal-hostname", re: /\b(?:main\.cloudbeast\.io|[a-z0-9-]+\.supabase\.co)\b/gi },
  { name: "private-task-id", re: /\b[TW]\d{7}\b/g },
  { name: "jwt-or-key", re: /\b(?:eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|sb_secret_[A-Za-z0-9_-]+|sk-[A-Za-z0-9]{20,})/g },
  { name: "wiki-repo", re: /\bcb-wiki-2\b/g },
]

/**
 * Wording that is true only on the publisher's own install. The source docs are
 * shared with that install; this site is read by people running their own.
 * Each rule must keep the sentence true for any install. The rules match any
 * named person, so no name is kept in this repo.
 */
const PUBLIC_WORDING = [
  [/\bthen to (?:[A-Z][a-z]+|the operator)'s close card\b/g, "then to a person's close card"],
  [/\b(?:[A-Z][a-z]+|the operator)'s close card\b/g, "a person's close card"],
  [/\bneeds an admin\/(?:[A-Z][a-z]+|the operator) session\b/g, "needs an admin session"],
  [/, which is on in production\. A fresh database seeds it off, so check it on a new deployment\./g, ". A fresh database seeds it off, so turn it on before you rely on it."],
  [/, which is on in production\. A fresh database seeds it off\./g, ". A fresh database seeds it off."],
  [/ is on in production, so user grants are live\. A fresh database still seeds the flag off, so check it before relying on this on a new deployment\./g, " gates user grants. A fresh database seeds the flag off, so turn it on before you rely on this."]
]

/**
 * Extra names to fail the check on, from DOCS_PRIVATE_NAMES (comma-separated).
 * Set it in the shell that runs the sync; it is never committed.
 */
function extraPrivateNames() {
  const raw = process.env.DOCS_PRIVATE_NAMES
  if (!raw) return []
  const names = raw.split(",").map(s => s.trim()).filter(s => s.length > 0).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  if (names.length === 0) return []
  return [{ name: "private-person", re: new RegExp("\\b(?:" + names.join("|") + ")(?:'s)?\\b", "g") }]
}

/** Wording the transform must have removed. Checked on every shipped file. */
export const PRIVATE_WORDING = [
  { name: "private-person", re: /\b(?:[A-Z][a-z]+|the operator)'s close card\b/g },
  { name: "private-person", re: /\badmin\/(?:[A-Z][a-z]+|the operator) session\b/g },
  { name: "publisher-install", re: /\bon in production\b/gi },
  { name: "publisher-install", re: /\boperator fleet\b/gi },
  ...extraPrivateNames()
]

export function renameText(text) {
  let out = text
  for (const [re, to] of RENAMES) out = out.replace(re, to)
  for (const [re, to] of PUBLIC_WORDING) out = out.replace(re, to)
  return out
}

export function findPrivateData(text) {
  const hits = []
  for (const { name, re } of [...PRIVATE_PATTERNS, ...PRIVATE_WORDING]) {
    for (const m of text.matchAll(re)) hits.push({ name, match: m[0] })
  }
  return hits
}

/**
 * Sections the source keeps as preview (draft/unlisted) but this site publishes.
 * The self-host install pages ship in the repo export; chytr.ai is where people read them.
 */
export const SITE_PUBLISHED_SECTIONS = new Set(["self-host"])

/**
 * Puts pages of one sidebar group next to each other, so a page added at the end of a section does
 * not repeat a heading. Groups keep the order they first appear in; `order` is renumbered from 1.
 */
export function keepGroupsTogether(pages) {
  const groups = new Map()
  for (const page of [...pages].sort((a, b) => a.order - b.order)) {
    const key = page.group || ""
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(page)
  }
  return [...groups.values()].flat().map((page, i) => ({ ...page, order: i + 1 }))
}

/** Nav JSON: retarget basePath and publish the site-published sections. */
export function transformNav(raw) {
  const nav = JSON.parse(raw)
  nav.product = "chytr"
  nav.basePath = "/docs"
  for (const section of nav.sections) {
    if (section.pages.some((page) => page.group)) section.pages = keepGroupsTogether(section.pages)
    if (!SITE_PUBLISHED_SECTIONS.has(section.id)) continue
    for (const page of section.pages) {
      page.status = "published"
      page.unlisted = false
    }
  }
  return JSON.stringify(nav, null, 2) + "\n"
}

/** Page frontmatter: publish a page that belongs to a site-published section. */
export function publishFrontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text)
  if (!m) return text
  const fm = m[1]
    .replace(/^status:.*$/m, "status: published")
    .replace(/^unlisted:.*$/m, "unlisted: false")
  return `---\n${fm}\n---\n` + text.slice(m[0].length)
}
