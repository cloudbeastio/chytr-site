import Link from "next/link"

// License line shown under every /docs page.
export function DocsFooter() {
  return (
    <footer className="mt-16 border-t border-border pt-6 font-mono text-sm text-muted-foreground">
      <p>
        Licensed under FSL-1.1-ALv2.{" "}
        <Link href="/license" className="underline underline-offset-4 hover:text-foreground">
          Read the license
        </Link>
      </p>
    </footer>
  )
}
