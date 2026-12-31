import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { hubProblems, hubJsonLd, jsonLdText } from "./lib/integration-hub.mjs"

test("the hub list matches the published pages", () => {
  const hubUrl = new URL("../content/integrations/_hub.json", import.meta.url)
  const hub = JSON.parse(readFileSync(hubUrl, "utf8"))
  const dirUrl = new URL("../content/integrations/", import.meta.url)
  const files = readdirSync(dirUrl)
  const slugs = files
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => f.slice(0, -3))
    .filter((slug) => {
      const text = readFileSync(new URL(`${slug}.md`, dirUrl), "utf8")
      return /^status: published$/m.test(text)
    })
  assert.deepEqual(hubProblems(hub, slugs), [])
})

test("a published page missing from the list is reported", () => {
  const hub = { groups: [{ title: "G", providers: [{ name: "A", slug: "a" }] }] }
  const problems = hubProblems(hub, ["a", "b"])
  assert.equal(problems.length, 1)
  assert.match(problems[0], /content\/integrations\/b\.md/)
})

test("a link to a page that is not published is reported", () => {
  const hub = { groups: [{ title: "G", providers: [{ name: "A", slug: "a" }] }] }
  const problems = hubProblems(hub, [])
  assert.equal(problems.length, 1)
  assert.match(problems[0], /\/integrations\/a/)
})

test("an entry has a slug or a summary, not both and not neither", () => {
  const hubBoth = { groups: [{ title: "G", providers: [{ name: "A", slug: "a", summary: "s" }] }] }
  assert.equal(hubProblems(hubBoth, ["a"]).length, 1)
  const hubNeither = { groups: [{ title: "G", providers: [{ name: "A" }] }] }
  assert.equal(hubProblems(hubNeither, []).length, 1)
})

test("a name listed twice is reported", () => {
  const hub = { groups: [{ title: "G", providers: [{ name: "A", slug: "a" }, { name: "A", slug: "b" }] }] }
  const problems = hubProblems(hub, ["a", "b"])
  assert.equal(problems.length, 1)
  assert.match(problems[0], /listed twice/)
})

test("JSON-LD lists every provider and links only published pages", () => {
  const groups = [{ providers: [{ name: "A", summary: "s", href: "/integrations/a" }, { name: "B", summary: "t", href: null }] }]
  const siteUrl = "https://example.com"
  const doc = hubJsonLd(groups, siteUrl)
  const itemList = doc["@graph"].find((n) => n["@type"] === "ItemList")
  assert.equal(itemList.numberOfItems, 2)
  assert.equal(itemList.itemListElement[0].url, "https://example.com/integrations/a")
  assert.ok(!("url" in itemList.itemListElement[1]))
  assert.equal(itemList.itemListElement[0].position, 1)
  assert.equal(itemList.itemListElement[1].position, 2)
  const app = doc["@graph"].find((n) => n["@type"] === "SoftwareApplication")
  assert.ok(app)
})

test("JSON-LD text cannot close the script tag", () => {
  const original = { a: "</script>" }
  const text = jsonLdText(original)
  assert.ok(!text.includes("<"))
  assert.deepEqual(JSON.parse(text), original)
})
