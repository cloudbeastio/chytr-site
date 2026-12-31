export type HubEntry = {
  name: string
  /** Shown while there is no page. A published page brings its own summary. */
  summary?: string
  /** Set once content/integrations/<slug>.md is published. */
  slug?: string
}
export type HubFile = { groups: { title: string; note?: string; providers: HubEntry[] }[] }
export type HubProvider = { name: string; summary: string; href: string | null }
export type HubGroup = { title: string; note?: string; providers: HubProvider[] }

export function hubProblems(hub: HubFile, publishedSlugs: string[]): string[]
export function hubJsonLd(groups: HubGroup[], siteUrl: string, description: string): object
export function jsonLdText(data: object): string
