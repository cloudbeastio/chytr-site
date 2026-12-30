import test from "node:test"
import assert from "node:assert/strict"
import { readFile, stat } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const video = JSON.parse(await readFile(path.join(ROOT, "content", "docs-landing", "video.json"), "utf8"))
const inPublic = (url) => path.join(ROOT, "public", ...url.split("/"))

/** Top-level MP4 box names, in file order. */
function boxes(buf) {
  const names = []
  let at = 0
  while (at + 8 <= buf.length) {
    let size = buf.readUInt32BE(at)
    names.push(buf.toString("latin1", at + 4, at + 8))
    if (size === 1) size = Number(buf.readBigUInt64BE(at + 8))
    if (size < 8) break
    at += size
  }
  return names
}

test("landing video is 5 MB or less and its still image exists", async () => {
  assert.ok((await stat(inPublic(video.src))).size <= 5 * 1024 * 1024)
  assert.ok((await stat(inPublic(video.poster))).size > 0)
})

test("landing video can start before it is fully downloaded", async () => {
  const names = boxes(await readFile(inPublic(video.src)))
  assert.ok(names.includes("moov") && names.includes("mdat"))
  assert.ok(names.indexOf("moov") < names.indexOf("mdat"))
})

test("landing video has a transcript, and llms.txt has one line for it", async () => {
  assert.ok(video.transcript.length > 0)
  const llms = await readFile(path.join(ROOT, "public", "docs", "llms.txt"), "utf8")
  assert.equal(llms.split(video.src).length - 1, 1)
})
