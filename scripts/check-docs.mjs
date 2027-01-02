#!/usr/bin/env node
// Fails if any shipped doc text contains private data or a link still on the source site's /docs/cockpit path.
import { readFile, readdir, stat } from "node:fs/promises"
import path from "node:path"
import { findPrivateData } from "./lib/docs-transform.mjs"

async function walk(dir) {
  const out = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...(await walk(p)))
    else out.push(p)
  }
  return out
}

const errors = []
const BINARY = /\.(png|jpe?g|webp|gif|mp4)$/i
for (const root of ["content/docs", "content/docs-site", "content/docs-guides", "content/docs-landing", "content/integrations", "public/docs"]) {
  for (const file of await walk(root)) {
    if (BINARY.test(file)) continue
    const text = await readFile(file, "utf8")
    for (const hit of findPrivateData(text)) errors.push(`${file}: ${hit.name} "${hit.match}"`)
    if (/\/docs\/cockpit\b/.test(text)) errors.push(`${file}: stale docs link`)
    // Every image a docs page shows must be a file this site serves.
    for (const m of text.matchAll(/!\[[^\]]*\]\((\/docs\/[^)\s]+)\)/g)) {
      const target = path.join("public", m[1])
      if (!(await stat(target).then((s) => s.isFile(), () => false))) errors.push(`${file}: image ${m[1]} is missing`)
    }
  }
}
if (errors.length) {
  console.error(errors.join("\n"))
  process.exit(1)
}
console.log("docs check ok")
