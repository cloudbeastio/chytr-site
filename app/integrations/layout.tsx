import "highlight.js/styles/github-dark.css"
import "../docs/docs.css"
import { SiteHeader } from "@/components/SiteHeader"
import { DocsFooter } from "@/components/docs/DocsFooter"
import type { ReactNode } from "react"

export default function IntegrationsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {children}
        <DocsFooter />
      </main>
    </div>
  )
}
