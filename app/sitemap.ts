import type { MetadataRoute } from "next"
import { listedDocPaths } from "@/lib/docs"
import { integrationPaths } from "@/lib/integrations"
import { SITE_URL } from "@/lib/site"

// pages outside the docs tree; add a new top-level page here.
// /integrations and its pages come from content/integrations, with no edit here.
const STATIC_PATHS = ["/", "/license"]

export default function sitemap(): MetadataRoute.Sitemap {
  const allPaths = [...STATIC_PATHS, ...integrationPaths(), ...listedDocPaths()]
  const seen = new Set<string>()
  const uniquePaths = allPaths.filter((p) => {
    if (seen.has(p)) return false
    seen.add(p)
    return true
  })

  return uniquePaths.map((path) => ({
    url: path === "/" ? SITE_URL : SITE_URL + path,
  }))
}
