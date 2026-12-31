import { test } from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { parseLanding, readLanding } from "./lib/landing.mjs"

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test("every docs link on the landing page is a published page", async () => {
  const page = await readLanding(ROOT)

  const linkRe = /\[[^\]]*\]\(([^)]+)\)/g
  const targets = []
  let m
  while ((m = linkRe.exec(page.markdown)) !== null) {
    if (m[1].startsWith("/docs/")) targets.push(m[1])
  }
  assert.ok(targets.length >= 12, `expected at least 12 docs links, got ${targets.length}`)

  const nav = JSON.parse(await readFile(join(ROOT, "content", "docs", "_nav.json"), "utf8"))
  const allowed = new Set(["/docs/llms.txt"])
  for (const section of nav.sections) {
    const hasPublished = section.pages.some(
      (p) => p.status === "published" && p.unlisted === false,
    )
    if (hasPublished) {
      allowed.add(`/docs/${section.id}`)
      for (const p of section.pages) {
        if (p.status === "published" && p.unlisted === false) {
          allowed.add(`/docs/${section.id}/${p.slug}`)
        }
      }
    }
  }

  const notAllowed = targets.filter((t) => !allowed.has(t))
  assert.deepEqual(notAllowed, [])
})

test("llms.txt opens with the claim and lists the landing page", async () => {
  const page = await readLanding(ROOT)

  const llms = await readFile(join(ROOT, "public", "docs", "llms.txt"), "utf8")
  const lines = llms.split("\n")
  assert.equal(lines[2], `> ${page.claim}`)
  assert.ok(llms.includes(`- [${page.title}](https://chytr.ai/docs)`))

  const llmsFull = await readFile(join(ROOT, "public", "docs", "llms-full.txt"), "utf8")
  assert.ok(llmsFull.includes(page.markdown))
})

test("README has the same opening, claim and where-to-find-it table", async () => {
  const page = await readLanding(ROOT)
  const readme = await readFile(join(ROOT, "README.md"), "utf8")

  assert.ok(readme.includes(page.intro))
  assert.ok(readme.includes(page.claim))

  const heading = "## What is here and where to find it"
  const idx = page.markdown.indexOf(heading)
  assert.ok(idx !== -1, "heading not found in landing markdown")
  const after = page.markdown.slice(idx + heading.length)
  const tableLines = []
  for (const line of after.split("\n")) {
    if (line.startsWith("|")) {
      tableLines.push(line)
    } else if (tableLines.length > 0) {
      break
    }
  }
  const table = tableLines.join("\n").replace(/\]\(\/docs/g, "](https://www.chytr.ai/docs")
  assert.ok(readme.includes(table))
})

test("landing page has no code repository link and is not called open source", async () => {
  const page = await readLanding(ROOT)
  assert.doesNotMatch(page.markdown, /github\.com/i)
  assert.doesNotMatch(page.markdown, /git clone/i)
  assert.doesNotMatch(page.markdown, /open[ -]source/i)
})

test("parseLanding fills in the X handle and refuses a page without a claim", () => {
  const sample = [
    "# Test Title",
    "",
    "Intro paragraph.",
    "",
    "Second paragraph.",
    "",
    "## The claim",
    "",
    "This is the claim text.",
    "",
    "Reply at {{X_LINK}}.",
    "",
  ].join("\n")

  const result = parseLanding(sample, "acme")
  assert.ok(result.rest.includes("[@acme](https://x.com/acme)"))

  const noClaim = sample.replace("## The claim\n\n", "")
  assert.throws(() => parseLanding(noClaim, "acme"), /no paragraph under The claim/)
})
