import fs from "node:fs"
import path from "node:path"
import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/SiteHeader"
import { DocBody } from "@/components/docs/DocBody"
import { SITE_URL } from "@/lib/site"

const LICENSE_TEXT = fs.readFileSync(path.join(process.cwd(), "content", "license", "fsl-1.1-alv2.md"), "utf8")

const DESCRIPTION = "The Functional Source License (FSL-1.1-ALv2) that covers the chytr software."
const CANONICAL = `${SITE_URL}/license`

export const metadata: Metadata = {
  title: "License",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: { title: "License | chytr", description: DESCRIPTION, url: CANONICAL },
}

export default function LicensePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="mb-8 border-l-2 border-border pl-4 text-base text-muted-foreground">This license covers the chytr software.</p>
        <div className="break-words"><DocBody content={LICENSE_TEXT} /></div>
        <p className="mt-10 font-mono text-sm"><Link href="/" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">Back to home</Link></p>
      </main>
    </>
  )
}
