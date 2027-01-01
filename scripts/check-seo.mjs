// Run after `next build`. Checks every prerendered page for its own title and description, a
// canonical tag and og:url on the site address, and that sitemap.xml lists exactly those pages.
import { readdirSync, readFileSync, existsSync } from "node:fs"
import { join, relative, sep } from "node:path"
import process from "node:process"

const APP_DIR = join(process.cwd(), ".next", "server", "app")

if (!existsSync(APP_DIR)) {
  process.stderr.write("check-seo: no build output, run `npm run build` first\n")
  process.exit(2)
}

// Keep the default in step with SITE_URL in lib/site.ts.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.chytr.ai"
const errors = []

function collectHtmlFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectHtmlFiles(full))
    } else if (entry.isFile() && entry.name.endsWith(".html") && !entry.name.startsWith("_")) {
      files.push(full)
    }
  }
  return files
}

const htmlFiles = collectHtmlFiles(APP_DIR)

const pages = []
for (const file of htmlFiles) {
  const rel = relative(APP_DIR, file).split(sep).join("/")
  let route
  if (rel === "index.html") {
    route = "/"
  } else {
    route = "/" + rel.slice(0, -5)
  }
  const expectedUrl = route === "/" ? SITE_URL : SITE_URL + route
  pages.push({ file, route, expectedUrl })
}

function decodeEntities(str) {
  return str
    .replace(/&quot;/g, "\"")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
}

const pageData = []
for (const page of pages) {
  const html = readFileSync(page.file, "utf-8")

  let title = null
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/)
  if (titleMatch) {
    title = decodeEntities(titleMatch[1]).trim()
  }

  let description = null
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"\s*\/?>/i)
  if (descMatch) {
    description = decodeEntities(descMatch[1])
  }

  let canonical = null
  const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"\s*\/?>/i)
  if (canonMatch) {
    canonical = decodeEntities(canonMatch[1])
  }

  let ogUrl = null
  const ogMatch = html.match(/<meta\s+property="og:url"\s+content="([^"]*)"\s*\/?>/i)
  if (ogMatch) {
    ogUrl = decodeEntities(ogMatch[1])
  }

  if (!title) {
    errors.push(`${page.route}: title is missing or empty`)
  }
  if (!description) {
    errors.push(`${page.route}: description is missing or empty`)
  }
  if (!canonical) {
    errors.push(`${page.route}: canonical is missing`)
  } else if (canonical !== page.expectedUrl) {
    errors.push(`${page.route}: canonical is not exactly the expected URL`)
  }
  if (!ogUrl) {
    errors.push(`${page.route}: ogUrl is missing`)
  } else if (ogUrl !== page.expectedUrl) {
    errors.push(`${page.route}: ogUrl is not exactly the expected URL`)
  }

  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(json)
      if (data["@context"] !== "https://schema.org") errors.push(`${page.route}: JSON-LD has no schema.org context`)
      for (const node of data["@graph"] ?? [data]) {
        if (!node["@type"]) errors.push(`${page.route}: JSON-LD node has no @type`)
        for (const item of node.itemListElement ?? []) {
          if (item.url && !pages.some((p) => p.expectedUrl === item.url)) errors.push(`${page.route}: JSON-LD links ${item.url}, which is not a page`)
        }
      }
    } catch {
      errors.push(`${page.route}: JSON-LD does not parse`)
    }
  }

  pageData.push({ route: page.route, title, description, canonical, ogUrl })
}

const titleGroups = new Map()
const descGroups = new Map()
for (const pd of pageData) {
  if (pd.title) {
    if (!titleGroups.has(pd.title)) titleGroups.set(pd.title, [])
    titleGroups.get(pd.title).push(pd.route)
  }
  if (pd.description) {
    if (!descGroups.has(pd.description)) descGroups.set(pd.description, [])
    descGroups.get(pd.description).push(pd.route)
  }
}
for (const [title, routes] of titleGroups) {
  if (routes.length >= 2) {
    errors.push(`duplicate title "${title}": ${routes.join(", ")}`)
  }
}
for (const [desc, routes] of descGroups) {
  if (routes.length >= 2) {
    errors.push(`duplicate description "${desc}": ${routes.join(", ")}`)
  }
}

const sitemapPath = join(APP_DIR, "sitemap.xml.body")
let sitemapUrls = []
if (!existsSync(sitemapPath)) {
  errors.push("sitemap.xml: not built")
} else {
  const sitemapContent = readFileSync(sitemapPath, "utf-8")
  const locRegex = /<loc>([\s\S]*?)<\/loc>/g
  let m
  while ((m = locRegex.exec(sitemapContent)) !== null) {
    sitemapUrls.push(m[1])
  }
}

const urlCount = new Map()
for (const url of sitemapUrls) {
  urlCount.set(url, (urlCount.get(url) ?? 0) + 1)
}
for (const [url, count] of urlCount) {
  if (count > 1) {
    errors.push(`sitemap.xml: duplicate ${url}`)
  }
}

const expectedUrls = new Set(pages.map((p) => p.expectedUrl))
for (const url of expectedUrls) {
  if (!sitemapUrls.includes(url)) {
    errors.push(`sitemap.xml: missing ${url}`)
  }
}
for (const url of new Set(sitemapUrls)) {
  if (!expectedUrls.has(url)) {
    errors.push(`sitemap.xml: unexpected ${url}`)
  }
}

const robotsPath = join(APP_DIR, "robots.txt.body")
if (!existsSync(robotsPath)) {
  errors.push("robots.txt: not built")
} else {
  const robotsContent = readFileSync(robotsPath, "utf-8")
  const sitemapLine = "Sitemap: " + SITE_URL + "/sitemap.xml"
  if (!robotsContent.includes(sitemapLine)) {
    errors.push("robots.txt: no sitemap line")
  }
  if (/^Disallow:\s*\/\s*$/im.test(robotsContent)) {
    errors.push("robots.txt: blocks crawling")
  }
}

if (errors.length > 0) {
  for (const err of errors) {
    process.stderr.write("check-seo: " + err + "\n")
  }
  process.exit(1)
} else {
  process.stdout.write(`check-seo: ${pages.length} pages ok, sitemap and robots ok\n`)
  process.exit(0)
}
