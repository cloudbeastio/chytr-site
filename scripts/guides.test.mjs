import test from "node:test"
import assert from "node:assert/strict"
import {
  BACKLINK_HEADING,
  GUIDE_HEADINGS,
  applyBacklinks,
  backlinksFor,
  mergeGuidesNav,
  parseGuide,
  sortGuides,
  stripBacklinks,
} from "./lib/guides.mjs"

function guideText(over = {}, body) {
  const fm = {
    title: "Connect your first agent",
    description: "One agent, one task.",
    section: "guides",
    group: "Start here",
    order: 1,
    status: "published",
    unlisted: false,
    features: ["features/agents", "reference/mcp-tools"],
    ...over,
  }
  const lines = ["---"]
  for (const [k, v] of Object.entries(fm)) {
    if (v === undefined) continue
    lines.push(Array.isArray(v) ? `${k}: [${v.map((x) => JSON.stringify(x)).join(", ")}]` : `${k}: ${JSON.stringify(v)}`)
  }
  lines.push("---", "", "# Title", "")
  const text =
    body ??
    GUIDE_HEADINGS.map((h) =>
      h === "Features used" ? `## ${h}\n\n- [Agents](/docs/features/agents)\n- [MCP](/docs/reference/mcp-tools)\n` : `## ${h}\n\ntext\n`
    ).join("\n")
  return lines.join("\n") + text
}

const nav = () => ({
  product: "chytr",
  basePath: "/docs",
  sections: [
    { id: "features", title: "Features", order: 3, pages: [{ slug: "agents", title: "Agents", order: 1 }] },
    { id: "getting-started", title: "Getting started", order: 1, pages: [] },
    { id: "self-host", title: "Self-host", order: 2, pages: [] },
  ],
})

test("a complete guide has no problems", () => {
  const g = parseGuide("connect-your-first-agent", guideText())
  assert.deepEqual(g.problems, [])
  assert.equal(g.status, "published")
  assert.equal(g.unlisted, false)
  assert.deepEqual(g.features, ["features/agents", "reference/mcp-tools"])
})

test("each missing or wrong field is reported", () => {
  const has = (text, needle, slug = "a-guide") =>
    assert.ok(parseGuide(slug, text).problems.some((p) => p.startsWith(`guides/${slug}.md: `) && p.includes(needle)), needle)
  has(guideText({ title: "" }), "title is empty")
  has(guideText({ description: "" }), "description is empty")
  has(guideText({ section: "features" }), "section")
  has(guideText({ group: "Finance" }), 'group "Finance"')
  has(guideText(), "slug", "Bad_Slug")
  has(guideText({ features: [] }), "features is empty")
  has(guideText({ features: ["https://example.com/x"] }), "does not match")
  has(guideText({ features: ["features/agents", "features/tasks"] }), '"Features used" does not link /docs/features/tasks')
  has(guideText({}, "## Steps\n\ntext\n"), 'missing section "## Finished result"')
})

test("a guide without status and unlisted stays hidden", () => {
  const g = parseGuide("a-guide", guideText({ status: undefined, unlisted: undefined }))
  assert.equal(g.status, "draft")
  assert.equal(g.unlisted, true)
})

test("guides sort by group order, then order, then slug", () => {
  const g = (slug, group, order) => ({ slug, group, order })
  const out = sortGuides([g("z", "Operations", 1), g("b", "Start here", 2), g("a", "Start here", 2), g("m", "Marketing", 9), g("x", "Nope", 0)])
  assert.deepEqual(out.map((x) => x.slug), ["a", "b", "m", "z", "x"])
})

test("the guides section goes right after getting started and orders are renumbered", () => {
  const input = nav()
  const before = JSON.stringify(input)
  const guide = parseGuide("connect-your-first-agent", guideText())
  const out = mergeGuidesNav(input, [guide])
  assert.equal(JSON.stringify(input), before)
  assert.deepEqual(out.sections.map((s) => `${s.order}:${s.id}`), ["1:getting-started", "2:guides", "3:self-host", "4:features"])
  assert.deepEqual(out.sections[1].pages, [
    { slug: "connect-your-first-agent", title: "Connect your first agent", order: 1, status: "published", unlisted: false, group: "Start here" },
  ])
  assert.equal(out.product, "chytr")
})

test("merging twice gives the same nav, and no guides means no section", () => {
  const guide = parseGuide("connect-your-first-agent", guideText())
  const once = mergeGuidesNav(nav(), [guide])
  assert.deepEqual(mergeGuidesNav(once, [guide]), once)
  assert.deepEqual(mergeGuidesNav(once, []).sections.map((s) => s.id), ["getting-started", "self-host", "features"])
})

test("a nav without getting started is refused", () => {
  assert.throws(() => mergeGuidesNav({ sections: [{ id: "features", order: 1, pages: [] }] }, []), /getting-started/)
})

test("only published, listed guides give back-links", () => {
  const live = parseGuide("live", guideText())
  const draft = parseGuide("draft", guideText({ status: "draft" }))
  const hidden = parseGuide("hidden", guideText({ unlisted: true }))
  const links = backlinksFor([draft, hidden, live])
  assert.deepEqual([...links.keys()], ["features/agents", "reference/mcp-tools"])
  assert.deepEqual(links.get("features/agents"), [{ title: "Connect your first agent", href: "/docs/guides/live" }])
})

test("back-links are appended once and replaced on a re-run", () => {
  const links = [{ title: "A", href: "/docs/guides/a" }, { title: "B", href: "/docs/guides/b" }]
  const once = applyBacklinks("# Page\n\nBody.\n\n", links)
  assert.equal(once, `# Page\n\nBody.\n\n## ${BACKLINK_HEADING}\n\n- [A](/docs/guides/a)\n- [B](/docs/guides/b)\n`)
  assert.equal(applyBacklinks(once, links), once)
  assert.equal(applyBacklinks(once, [links[1]]), `# Page\n\nBody.\n\n## ${BACKLINK_HEADING}\n\n- [B](/docs/guides/b)\n`)
  assert.equal(applyBacklinks(once, []), "# Page\n\nBody.\n")
  assert.equal(stripBacklinks("# Page\n\nBody.\n"), "# Page\n\nBody.\n")
})
