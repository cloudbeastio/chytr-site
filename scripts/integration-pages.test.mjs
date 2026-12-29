import { test } from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const REPO_LINK = /git\s+clone\s+\S*:\/\/|github\.com\/[\w.-]+\/chytr(?![\w-])/i

test("no integration page gives a repository address or a clone URL", () => {
  const dir = fileURLToPath(new URL("../content/integrations/", import.meta.url))
  const files = readdirSync(dir).filter((f) => f.endsWith(".md"))
  assert.ok(files.length > 0, "expected at least one .md file in integrations")
  const hits = []
  for (const file of files) {
    const content = readFileSync(dir + file, "utf8")
    const lines = content.split("\n")
    for (let i = 0; i < lines.length; i++) {
      if (REPO_LINK.test(lines[i])) {
        hits.push(`${file}:${i + 1}`)
      }
    }
  }
  assert.deepEqual(hits, [])
})

test("the repository link check catches a clone URL and leaves plain wording alone", () => {
  assert.equal(REPO_LINK.test("git clone https://example.com/x.git"), true)
  assert.equal(REPO_LINK.test("see github.com/acme/chytr for code"), true)
  assert.equal(REPO_LINK.test("Clone the repository, then cd chytr"), false)
  assert.equal(REPO_LINK.test("github.com/acme/chytr-site"), false)
})
