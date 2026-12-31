import { SITE_URL } from "@/lib/site"
import { getHub } from "@/lib/integrations"
import { hubJsonLd, jsonLdText } from "@/scripts/lib/integration-hub.mjs"
import type { Metadata } from "next"
import Link from "next/link"

const TITLE = "chytr integrations: connect AI agents to the tools your business runs on"
const DESCRIPTION = "What chytr does with Google, Notion, Exa, GitHub, Cursor, Vercel, Anthropic, xAI, X, Resend, Instagram, TikTok and Supabase, with setup pages for AI agents."
const SOFTWARE_DESCRIPTION = "A source-available business OS for AI agents that you run yourself."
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
  const groups = getHub()

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(hubJsonLd(groups, SITE_URL, SOFTWARE_DESCRIPTION)) }} />
      <h1 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Integrations</h1>
      <p className="mb-4 text-lg text-muted-foreground">chytr is a source-available business OS for AI agents. You run it yourself, and it connects to the services your business already uses. Below is every provider on its Integrations settings screen, in the same groups, plus AI agents and Supabase, the database it runs on.</p>
      <p className="mb-10 text-base text-muted-foreground">A linked name has its own page: what it does in chytr, what you need, the setup steps, what it can access, and its limits. Those pages are written from a clean install, and where a part has not been tested yet, the page says so.</p>
      {groups.map((group) => (
        <section key={group.title} className="mb-10">
          <h2 className="mb-4 text-xl font-semibold tracking-tight text-foreground">{group.title}</h2>
          <ul className="space-y-6">
            {group.providers.map((provider) => (
              <li key={provider.name}>
                {provider.href ? (
                  <Link href={provider.href} className="text-lg font-medium text-primary underline underline-offset-2">{provider.name}</Link>
                ) : (
                  <p className="text-lg font-medium text-foreground">{provider.name} <span className="ml-2 text-sm font-normal text-muted-foreground">Page coming soon</span></p>
                )}
                <p className="mt-1 text-base text-muted-foreground">{provider.summary}</p>
              </li>
            ))}
          </ul>
          {group.note ? <p className="mt-6 text-sm text-muted-foreground">{group.note}</p> : null}
        </section>
      ))}
      <p className="mt-12 text-sm text-muted-foreground">The connect screen inside the app is described in the docs: <Link href="/docs/features/integrations" className="underline underline-offset-4 hover:text-foreground">Integrations</Link>.</p>
    </article>
  )
}
