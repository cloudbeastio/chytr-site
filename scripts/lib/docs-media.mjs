/**
 * Screenshots in the source docs.
 *
 * The source keeps an image beside the page that shows it:
 *   <section>/media/<page>/<name>.<ext>     e.g. features/media/cases/cases-new.png
 * and the page links it relatively:
 *   ![alt](media/<page>/<name>.<ext>)
 * The sync copies each image to public/docs/<section>/<page>/<name>.<ext> and points the link at
 * /docs/<section>/<page>/<name>.<ext>, the path this site serves it from.
 */
import { findPrivateData } from "./docs-transform.mjs"

export const MEDIA_RE = /\.(png|jpe?g|webp|gif)$/i

const MEDIA_PATH = /^([a-z0-9-]+)\/media\/([a-z0-9-]+)\/([a-z0-9-]+\.(?:png|jpe?g|webp|gif))$/

export function isMedia(rel) {
  return MEDIA_RE.test(rel)
}

/**
 * Where a source image goes under public/docs, or the problem with it.
 * File names are checked for private data too: they end up in a public URL.
 */
export function mediaDest(rel) {
  const m = MEDIA_PATH.exec(rel)
  if (!m) return { problem: `${rel}: images go in <section>/media/<page>/<lowercase-name>.<ext>` }
  const hits = findPrivateData(rel)
  if (/\b[tw]0{2,}\d+/i.test(m[3])) hits.push({ name: "task id", match: m[3] })
  if (hits.length) return { problem: `${rel}: ${hits.map((h) => `${h.name} "${h.match}"`).join(", ")} in file name` }
  return { dest: `${m[1]}/${m[2]}/${m[3]}` }
}

/**
 * Points a page's relative image links at the served path. `rel` is the page's path in the
 * source (features/cases.md). Returns the new text and the served paths it links, so the sync
 * can check each one was copied.
 */
export function rewriteMediaLinks(text, rel) {
  const section = rel.split("/")[0]
  const linked = []
  const out = text.replace(/(!\[[^\]]*\]\()(?:\.\/)?media\/([a-z0-9-]+\/[^)\s]+)\)/g, (_m, head, rest) => {
    const served = `${section}/${rest}`
    linked.push(served)
    return `${head}/docs/${served})`
  })
  return { text: out, linked }
}
