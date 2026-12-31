import { readFile } from "node:fs/promises"
import path from "node:path"

/** The docs landing page (/docs) in parts. `intro` is the first two paragraphs; the video goes after it. */
export function parseLanding(markdown, xHandle) {
  const replaced = markdown.replaceAll("{{X_LINK}}", `[@${xHandle}](https://x.com/${xHandle})`)
  if (replaced.includes("{{")) {
    throw new Error("landing page: unresolved placeholder remains")
  }
  const trimmed = replaced.trim()
  const blocks = trimmed.split(/\n{2,}/)
  if (!blocks[0] || !blocks[0].startsWith("# ")) {
    throw new Error(`landing page: the first line is not a title`)
  }
  const title = blocks[0].slice(2)
  if (!blocks[1] || blocks[1].startsWith("#")) {
    throw new Error(`landing page: the first paragraph is missing`)
  }
  if (!blocks[2] || blocks[2].startsWith("#")) {
    throw new Error(`landing page: the second paragraph is missing`)
  }
  const intro = blocks[1] + "\n\n" + blocks[2]
  const rest = blocks.slice(3).join("\n\n")
  const claimIdx = blocks.indexOf("## The claim")
  if (claimIdx === -1 || !blocks[claimIdx + 1] || blocks[claimIdx + 1].startsWith("#")) {
    throw new Error(`landing page: no paragraph under The claim`)
  }
  const claim = blocks[claimIdx + 1]
  return { title, intro, rest, claim, markdown: trimmed }
}

/** Extract the X_HANDLE string literal from site source code. */
export function readXHandle(siteSource) {
  const m = siteSource.match(/export const X_HANDLE = "([A-Za-z0-9_]+)"/)
  if (!m) {
    throw new Error("X_HANDLE not found in site source")
  }
  return m[1]
}

/** Read thesis.md and site.ts under siteRoot, then parse the landing page. */
export async function readLanding(siteRoot) {
  const [text, siteText] = await Promise.all([
    readFile(path.join(siteRoot, "content/docs-landing/thesis.md"), "utf8"),
    readFile(path.join(siteRoot, "lib/site.ts"), "utf8"),
  ])
  return parseLanding(text, readXHandle(siteText))
}
