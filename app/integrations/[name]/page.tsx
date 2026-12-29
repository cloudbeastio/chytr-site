import { getIntegration, listIntegrations } from "@/lib/integrations"
import { SITE_URL } from "@/lib/site"
import { DocBody } from "@/components/docs/DocBody"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

export const dynamicParams = false

type PageProps = { params: Promise<{ name: string }> }

export function generateStaticParams() {
  return listIntegrations().map((item) => ({ name: item.slug }))
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { name } = await props.params
  const item = getIntegration(name)
  if (!item || item.status !== "published") return { title: "chytr integrations" }
  const canonical = `${SITE_URL}${item.href}`
  return {
    title: { absolute: item.title },
    description: item.description,
    alternates: { canonical },
    openGraph: {
      title: item.title,
      description: item.description,
      url: canonical,
    },
  }
}

export default async function IntegrationPage(props: PageProps) {
  const { name } = await props.params
  const item = getIntegration(name)
  if (!item || item.status !== "published") notFound()

  return (
    <article>
      <p className="mb-6 font-mono text-sm text-muted-foreground"><Link href="/integrations" className="underline underline-offset-4 hover:text-foreground">Integrations</Link> / {item.name}</p>
      <DocBody content={item.content} />
      {item.checkedOn ? <p className="mt-10 border-l-2 border-border pl-4 text-sm text-muted-foreground">Steps on this page were run on a clean install of chytr {item.checkedOn}.</p> : null}
    </article>
  )
}
