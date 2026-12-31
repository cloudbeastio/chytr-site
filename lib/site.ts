// The address that answers 200 with no redirect. The bare domain redirects to www, so canonical
// tags, og:url and the sitemap must all use www. No trailing slash.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.chytr.ai"

// Early-access destination. TODO: wire a real form/list; until NEXT_PUBLIC_WAITLIST_URL is set
// the CTA scrolls to the #early-access section.
export const WAITLIST_URL = process.env.NEXT_PUBLIC_WAITLIST_URL ?? "#early-access"

// Public source repository. It is private until the public release, so this link 404s for
// visitors before then; the landing link ships only after the repo is public.
export const REPO_URL = "https://github.com/cloudbeastio/chytr"

// The X profile the docs landing page asks readers to reply to. Change it here only: the page,
// llms-full.txt and the link all come from this line (run `npm run sync:guides` after a change).
export const X_HANDLE = "cloudbeast_llc"
