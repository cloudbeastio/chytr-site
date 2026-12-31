import test from "node:test"
import assert from "node:assert/strict"
import { checkAhead } from "./lib/ahead.mjs"
import { keepGroupsTogether } from "./lib/docs-transform.mjs"

const record = { release: "v1", pages: { "features/new.md": null, "features/changed.md": "old" } }

test("no record, nothing to check", () => {
  assert.deepEqual(checkAhead(null, new Map()), [])
})

test("a sync from the older release is stopped, page by page", () => {
  const problems = checkAhead(record, new Map([["features/changed.md", "old"]]))
  assert.equal(problems.length, 2)
  assert.match(problems[0], /^features\/changed\.md: this checkout still has the v1 text/)
  assert.match(problems[1], /^features\/new\.md: missing from this checkout/)
})

test("a later release passes, with the same text or a newer one", () => {
  assert.deepEqual(checkAhead(record, new Map([["features/new.md", "a"], ["features/changed.md", "b"]])), [])
})

test("a record without pages is reported", () => {
  assert.equal(checkAhead({ release: "v1" }, new Map()).length, 1)
})

test("a page added last joins its group instead of repeating the heading", () => {
  const pages = [
    { slug: "a", group: "One", order: 1 },
    { slug: "b", group: "Two", order: 2 },
    { slug: "c", group: "One", order: 44 },
  ]
  assert.deepEqual(keepGroupsTogether(pages).map((p) => [p.slug, p.order]), [["a", 1], ["c", 2], ["b", 3]])
})
