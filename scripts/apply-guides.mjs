#!/usr/bin/env node
/**
 * Apply the guides (content/docs-guides) to the docs already in content/docs, without
 * a release checkout. The full sync runs the same step, so use this after editing a guide.
 *
 *   node scripts/apply-guides.mjs
 */
import path from "node:path"
import { fileURLToPath } from "node:url"
import { applyGuides, writeAgentIndexes } from "./lib/guides-apply.mjs"
import { applyIntegrations } from "./lib/integrations-apply.mjs"

const SITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

const { guides, problems } = await applyGuides(SITE_ROOT)
// Integration pages (content/integrations) link the docs; this writes the links back.
// It runs after the guides, which rewrite the end of each page.
const integrationRun = await applyIntegrations(SITE_ROOT)
problems.push(...integrationRun.problems)
problems.push(...(await writeAgentIndexes(SITE_ROOT)))
if (problems.length) {
  console.error("guides stopped:\n" + problems.join("\n"))
  process.exit(1)
}
console.log(`applied ${guides.length} guide(s), ${integrationRun.integrations.length} integration page(s) → content/docs/guides, _nav.json, feature back-links, public/docs/llms*.txt`)
