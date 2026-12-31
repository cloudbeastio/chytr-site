import fs from "fs"
import path from "path"
import matter from "gray-matter"
import { hubProblems, type HubFile, type HubGroup } from "@/scripts/lib/integration-hub.mjs"

const INTEGRATIONS_ROOT = path.join(process.cwd(), "content", "integrations")
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type Integration = {
  slug: string
  /** Provider name as shown on the hub, e.g. "Supabase". */
  name: string
  /** Page <title>, written for search. */
  title: string
  description: string
  /** One line for the hub, shown once the page is published. */
  summary: string
  order: number
  status: "draft" | "published"
  /** Release tag the steps were run on, e.g. "v0.1.7". */
  checkedOn: string
  /** Docs pages this page links, as "section/slug". */
  docs: string[]
  href: string
  content: string
}

function stripHtmlComments(markdown: string): string {
  const noComments = markdown.replace(/<!--[\s\S]*?-->/g, "")
  const collapsed = noComments.replace(/\n{3,}/g, "\n\n")
  return collapsed.trim()
}

export function getIntegration(slug: string): Integration | null {
  if (!SLUG_RE.test(slug)) return null

  let raw: string
  try {
    raw = fs.readFileSync(path.join(INTEGRATIONS_ROOT, `${slug}.md`), "utf8")
  } catch {
    return null
  }

  let parsed: matter.GrayMatterFile<string>
  try {
    parsed = matter(raw)
  } catch {
    return null
  }

  const data = parsed.data

  const name = (typeof data.name === "string" && data.name.trim()) || slug
  const title = (typeof data.title === "string" && data.title.trim()) || name
  const description = (typeof data.description === "string" && data.description.trim()) || title
  const summary = (typeof data.summary === "string" && data.summary.trim()) || description
  const order = Number.isFinite(data.order) ? data.order : 0
  const status: "draft" | "published" = data.status === "published" ? "published" : "draft"
  const checkedOn = typeof data.checked_on === "string" ? data.checked_on.trim() : ""
  const docs = Array.isArray(data.docs)
    ? data.docs.filter((d: unknown): d is string => typeof d === "string")
    : []

  return {
    slug,
    name,
    title,
    description,
    summary,
    order,
    status,
    checkedOn,
    docs,
    href: `/integrations/${slug}`,
    content: stripHtmlComments(parsed.content),
  }
}

export function listIntegrations(): Integration[] {
  let files: string[]
  try {
    files = fs.readdirSync(INTEGRATIONS_ROOT)
  } catch {
    return []
  }

  const slugs = files
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => f.slice(0, -3))
    .filter((s) => SLUG_RE.test(s))

  const items = slugs
    .map((s) => getIntegration(s))
    .filter((item): item is Integration => item !== null && item.status === "published")

  items.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return a.slug.localeCompare(b.slug)
  })

  return items
}

export function integrationPaths(): string[] {
  return ["/integrations", ...listIntegrations().map((item) => item.href)]
}

/** The hub list, from content/integrations/_hub.json. Throws, and so fails the build, when it is out of step with the published pages. */
export function getHub(): HubGroup[] {
  const hub: HubFile = JSON.parse(fs.readFileSync(path.join(INTEGRATIONS_ROOT, "_hub.json"), "utf8"))
  const pages = new Map(listIntegrations().map((item) => [item.slug, item]))
  const problems = hubProblems(hub, [...pages.keys()])
  if (problems.length > 0) throw new Error(problems.join("\n"))

  return hub.groups.map((group) => ({
    ...group,
    providers: group.providers.map(({ name, summary, slug }) => {
      const page = slug ? pages.get(slug) : undefined
      return { name, summary: page?.summary ?? summary ?? "", href: page?.href ?? null }
    }),
  }))
}
