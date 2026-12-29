import { test } from "node:test"
import assert from "node:assert/strict"
import {
  INTEGRATION_HEADINGS,
  INTEGRATION_LINKS_HEADING,
  HUB_DOC,
  parseIntegration,
  sortIntegrations,
  integrationLinksFor,
  stripIntegrationLinks,
  applyIntegrationLinks,
} from "./lib/integrations.mjs"

function pageText(over = {}, body) {
  const fm = { name: "Supabase", title: "Supabase for AI agents", description: "Run it on Supabase.", summary: "The database.", order: 1, status: "published", checked_on: "v0.1.7", docs: ["self-host/database"], ...over }
  const lines = ["---"]
  for (const [k, v] of Object.entries(fm)) {
    if (v === undefined) continue
    lines.push(Array.isArray(v) ? `${k}: [${v.map((x) => JSON.stringify(x)).join(", ")}]` : `${k}: ${JSON.stringify(v)}`)
  }
  lines.push("---", "", "# Supabase", "")
  const text = body ?? INTEGRATION_HEADINGS.map((h) => h === "Set it up" ? `## ${h}\n\n### 1. Start\n\ntext\n` : h === "Related docs and guides" ? `## ${h}\n\n- [Database](/docs/self-host/database)\n` : `## ${h}\n\ntext\n`).join("\n")
  return lines.join("\n") + text
}

test("a complete page has no problems", () => {
  const result = parseIntegration("supabase", pageText())
  assert.deepEqual(result.problems, [])
})

test("each missing frontmatter field is reported", () => {
  for (const field of ["name", "title", "description", "summary"]) {
    const result = parseIntegration("supabase", pageText({ [field]: "" }))
    assert.ok(result.problems.includes(`integrations/supabase.md: ${field} is empty`))
  }
})

test("checked_on without v prefix is not a release tag", () => {
  const result = parseIntegration("supabase", pageText({ checked_on: "0.1.7" }))
  assert.ok(result.problems.some((p) => p.includes("is not a release tag")))
})

test("a missing section is reported", () => {
  const headings = INTEGRATION_HEADINGS.filter((h) => h !== "Limits")
  const body = headings.map((h) => {
    if (h === "Set it up") return `## ${h}\n\n### 1. Start\n\ntext\n`
    if (h === "Related docs and guides") return `## ${h}\n\n- [Database](/docs/self-host/database)\n`
    return `## ${h}\n\ntext\n`
  }).join("\n")
  const result = parseIntegration("supabase", pageText({}, body))
  assert.ok(result.problems.includes(`integrations/supabase.md: missing section "## Limits"`))
})

test("sections out of order", () => {
  const headings = ["What it does in chytr", "What you need", "Set it up", "Limits", "What it can access", "Related docs and guides"]
  const body = headings.map((h) => {
    if (h === "Set it up") return `## ${h}\n\n### 1. Start\n\ntext\n`
    if (h === "Related docs and guides") return `## ${h}\n\n- [Database](/docs/self-host/database)\n`
    return `## ${h}\n\ntext\n`
  }).join("\n")
  const result = parseIntegration("supabase", pageText({}, body))
  assert.ok(result.problems.includes("integrations/supabase.md: sections are out of order"))
})

test("\"Set it up\" without numbered steps", () => {
  const body = INTEGRATION_HEADINGS.map((h) => {
    if (h === "Set it up") return `## ${h}\n\ntext\n`
    if (h === "Related docs and guides") return `## ${h}\n\n- [Database](/docs/self-host/database)\n`
    return `## ${h}\n\ntext\n`
  }).join("\n")
  const result = parseIntegration("supabase", pageText({}, body))
  assert.ok(result.problems.includes(`integrations/supabase.md: "Set it up" has no numbered steps`))
})

test("a doc not linked under Related", () => {
  const result = parseIntegration("supabase", pageText({ docs: ["self-host/database", "self-host/requirements"] }))
  assert.ok(result.problems.includes(`integrations/supabase.md: "Related docs and guides" does not link /docs/self-host/requirements`))
})

test("a bad docs entry", () => {
  const result = parseIntegration("supabase", pageText({ docs: ["Self-Host/x y"] }))
  assert.ok(result.problems.some((p) => p.includes("is not a docs page path")))
})

test("sortIntegrations: by order then slug, input not mutated", () => {
  const items = [
    { slug: "vercel", name: "Vercel", order: 2, status: "published", docs: [] },
    { slug: "supabase", name: "Supabase", order: 1, status: "published", docs: [] },
    { slug: "zeta", name: "Zeta", order: 1, status: "published", docs: [] },
  ]
  const copy = JSON.parse(JSON.stringify(items))
  const sorted = sortIntegrations(items)
  assert.deepEqual(sorted, [
    { slug: "supabase", name: "Supabase", order: 1, status: "published", docs: [] },
    { slug: "zeta", name: "Zeta", order: 1, status: "published", docs: [] },
    { slug: "vercel", name: "Vercel", order: 2, status: "published", docs: [] },
  ])
  assert.deepEqual(items, copy)
})

test("integrationLinksFor", () => {
  const items = [
    { slug: "supabase", name: "Supabase", order: 1, status: "published", docs: ["self-host/database"] },
    { slug: "vercel", name: "Vercel", order: 2, status: "draft", docs: ["self-host/app"] },
  ]
  const map = integrationLinksFor(items)
  assert.deepEqual(map.get("features/integrations"), [
    { title: "All integrations", href: "/integrations" },
    { title: "Supabase", href: "/integrations/supabase" },
  ])
  assert.deepEqual(map.get("self-host/database"), [
    { title: "Supabase", href: "/integrations/supabase" },
  ])
  assert.equal(map.has("self-host/app"), false)
  const map2 = integrationLinksFor([
    { slug: "vercel", name: "Vercel", order: 2, status: "draft", docs: ["self-host/app"] },
  ])
  assert.equal(map2.size, 0)
})

test("applyIntegrationLinks appends the block and is idempotent", () => {
  const links = [{ title: "Supabase", href: "/integrations/supabase" }]
  const md = "# Title\n\ntext\n"
  const once = applyIntegrationLinks(md, links)
  const twice = applyIntegrationLinks(once, links)
  assert.equal(once, twice)
  const removed = applyIntegrationLinks(once, [])
  assert.equal(removed, md)
})

test("stripIntegrationLinks removes only its own block", () => {
  const input = "# T\n\ntext\n\n## Integration pages\n\n- [A](/integrations/a)\n\n## Guides that use this\n\n- [G](/docs/guides/g)\n"
  const result = stripIntegrationLinks(input)
  assert.equal(result, "# T\n\ntext\n\n## Guides that use this\n\n- [G](/docs/guides/g)\n")
  const noBlock = "# T\n\ntext\n"
  assert.equal(stripIntegrationLinks(noBlock), noBlock)
})
