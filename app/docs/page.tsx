import type { Metadata } from "next"
import { DocBody } from "@/components/docs/DocBody"
import { DocsVideo } from "@/components/docs/DocsVideo"
import { getDocsVideo, getLandingPage } from "@/lib/docs"
import { SITE_URL } from "@/lib/site"

export function generateMetadata(): Metadata {
  const { title, claim } = getLandingPage()
  return {
    title: { absolute: `${title} | chytr docs` },
    description: claim,
    alternates: { canonical: `${SITE_URL}/docs` },
    openGraph: { title, description: claim, url: `${SITE_URL}/docs` },
  }
}

export default function DocsIndexPage() {
  const page = getLandingPage()
  return (
    <article>
      <DocBody content={`# ${page.title}\n\n${page.intro}`} />
      <DocsVideo video={getDocsVideo()} className="my-10" />
      <DocBody content={page.rest} />
    </article>
  )
}
