import { SITE_URL } from "@/lib/site"
import { listIntegrations } from "@/lib/integrations"
import type { Metadata } from "next"
import Link from "next/link"

const TITLE = "chytr integrations: connect AI agents to the tools your business runs on"
const DESCRIPTION = "Every service chytr connects to, one page each: what it does in chytr, what you need, the setup steps run on a clean install, what it can access, and its limits."
const CANONICAL = `${SITE_URL}/integrations`

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: CANONICAL,
  },
}

export default function IntegrationsHubPage() {
  const items = listIntegrations()

  return (
    <article>
      <h1 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Integrations</h1>
      <p className="mb-4 text-lg text-muted-foreground">chytr is a source-available business OS for AI agents. You run it yourself, and it connects to the services your business already uses. Each page below covers one of them: what it does in chytr, what you need, the setup steps, what it can access, and its limits.</p>
      <p className="mb-10 text-base text-muted-foreground">Every page is written from a clean install of the current release. A page is listed here only once its steps have been run. Where a part has not been tested yet, the page says so.</p>
      <ul className="space-y-6">
        {items.map((item) => (
          <li key={item.slug}>
            <Link href={item.href} className="text-lg font-medium text-primary underline underline-offset-2">{item.name}</Link>
            <p className="mt-1 text-base text-muted-foreground">{item.summary}</p>
          </li>
        ))}
      </ul>
      <p className="mt-12 text-sm text-muted-foreground">The connect screen inside the app is described in the docs: <Link href="/docs/features/integrations" className="underline underline-offset-4 hover:text-foreground">Integrations</Link>.</p>
    </article>
  )
}
