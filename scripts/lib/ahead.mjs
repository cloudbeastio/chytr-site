/**
 * content/docs-site/_ahead.json lists the pages this site took before the release that ships
 * them: { release, pages: { "features/x.md": hash } }. The hash is the sha256 of the page file in
 * the older release, or null when that release has no such page.
 *
 * Returns one problem for each page a sync would take back to the older text. Any other text is
 * accepted, so a later release passes. `sourceHashes` maps page path to the sha256 of the file in
 * the checkout being synced.
 */
export function checkAhead(record, sourceHashes) {
  if (record === null) return []
  if (typeof record.pages !== "object" || record.pages === null) return ["content/docs-site/_ahead.json has no pages"]
  const problems = []
  for (const key of Object.keys(record.pages).sort()) {
    const recorded = record.pages[key]
    if (!sourceHashes.has(key)) {
      problems.push(`${key}: missing from this checkout, but the site already has it (content/docs-site/_ahead.json)`)
    } else if (recorded !== null && recorded === sourceHashes.get(key)) {
      problems.push(`${key}: this checkout still has the ${record.release} text, but the site is newer (content/docs-site/_ahead.json)`)
    }
  }
  return problems
}
