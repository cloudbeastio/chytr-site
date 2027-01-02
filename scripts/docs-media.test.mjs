import test from "node:test"
import assert from "node:assert/strict"
import { isMedia, mediaDest, rewriteMediaLinks } from "./lib/docs-media.mjs"

test("an image beside its page is copied to /docs/<section>/<page>/", () => {
  assert.equal(isMedia("features/media/cases/cases-new.png"), true)
  assert.equal(isMedia("features/cases.md"), false)
  assert.deepEqual(mediaDest("features/media/cases/cases-new.png"), { dest: "features/cases/cases-new.png" })
})

test("an image anywhere else is refused", () => {
  assert.match(mediaDest("features/cases.png").problem, /images go in/)
  assert.match(mediaDest("features/media/cases/Cases New.png").problem, /images go in/)
})

test("a file name carrying a task id is refused", () => {
  assert.match(mediaDest("features/media/cases/t0001234-form.png").problem, /task id/)
})

test("relative image links point at the served path; other links are left alone", () => {
  const text = "![The Cases screen](media/cases/cases.png)\n\n![Form](./media/cases/cases-new.png)\n\n[Tasks](/docs/features/tasks)\n"
  const out = rewriteMediaLinks(text, "features/cases.md")
  assert.equal(
    out.text,
    "![The Cases screen](/docs/features/cases/cases.png)\n\n![Form](/docs/features/cases/cases-new.png)\n\n[Tasks](/docs/features/tasks)\n"
  )
  assert.deepEqual(out.linked, ["features/cases/cases.png", "features/cases/cases-new.png"])
})
