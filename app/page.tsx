import { SiteHeader } from "@/components/SiteHeader"
import type { Metadata } from "next"
import { DocsVideo } from "@/components/docs/DocsVideo"
import { getDocsVideo } from "@/lib/docs"
import { SITE_URL, WAITLIST_URL, REPO_URL } from "@/lib/site"

// Title, description and og:url come from the root layout. The canonical tag is set here so
// other pages do not inherit the home address.
export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
}

const PILLARS = [
  {
    name: "Humans plan and decide",
    body: "You set the goals, and you choose what runs on its own and what waits for approval. Gates sit where the stakes are.",
  },
  {
    name: "Agents do the work",
    body: "They pick up tasks, draft and propose changes. Each action leaves a chyt in plain language: what the agent did, for whom, and why.",
  },
  {
    name: "The organization retains the knowledge",
    body: "Work links to the campaigns, accounts, contacts and deals it touches. Swap an agent and the history stays: every approval, every rejection, and the reason.",
  },
]

const DIAGRAMS = [
  {
    file: "chytr-diagram-A-ring-flywheel-dark.svg",
    title: "One trigger layer, seven business flywheels",
    alt: "Ring diagram: chytr at the centre, connected to marketing, meetings, projects, approvals, outreach, support and success.",
    caption: "chytr sits in the middle as the trigger layer and source of truth. Insights from every flywheel feed marketing.",
  },
  {
    file: "chytr-diagram-B-trigger-layer-dark.svg",
    title: "Bring your own agents",
    alt: "Layer diagram: Claude, Cursor, Codex and Grok runtimes feed the chytr trigger layer, which drives seven business flywheels.",
    caption: "Claude, Cursor, Codex, Grok or your own. Agents are swappable; the record and the gates stay yours.",
  },
  {
    file: "chytr-diagram-C-pipeline-hitl-dark.svg",
    title: "A human gate at every step that matters",
    alt: "Pipeline diagram: campaigns, deals, projects, agent work, support, success and marketing, each with a human review and approve gate.",
    caption: "Agents do the work. Approvals are where a person says yes or no, and that decision becomes part of the receipt.",
  },
]

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-20 sm:px-6 sm:pt-28">
          <p className="mb-5 font-mono text-sm text-muted-foreground">
            <span className="mr-2 inline-block h-2.5 w-2.5 bg-chyt align-baseline" aria-hidden />
            Source-available business OS for AI agents
          </p>
          <h1 className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Every AI action has a receipt.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
            Humans plan and decide. Agents do the work. The organization retains the knowledge. chytr is the receipt: a{" "}
            <span className="font-mono text-foreground">chyt (chit)</span> for each action, with the reason and the decision.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href={WAITLIST_URL}
              className="rounded-md bg-primary px-5 py-3 font-mono text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Get early access
            </a>
            <a href="/docs" className="font-mono text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
              Read the docs
            </a>
            <a
              href={REPO_URL}
              className="font-mono text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Source on GitHub
            </a>
          </div>
          <pre className="mt-6 inline-block max-w-full overflow-x-auto rounded-md border border-border px-4 py-3 font-mono text-sm text-muted-foreground">
            <code>{`git clone ${REPO_URL}.git`}</code>
          </pre>
          <DocsVideo video={getDocsVideo()} showIntro={false} className="mt-12" />
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="font-mono text-sm uppercase tracking-widest text-muted-foreground">The chyt</h2>
            <div className="mt-6 grid gap-10 lg:grid-cols-2">
              <div className="space-y-4 text-lg text-muted-foreground">
                <p>
                  A chyt is the receipt for one agent action. It says what the agent did, what it touched, why it did it,
                  and who approved it.
                </p>
                <p>
                  Agents are fast and they are not always right. Instead of trusting them blindly or watching them
                  constantly, you read the chyts that matter and approve the ones that need you.
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted p-5 font-mono text-sm" aria-label="Example chyt">
                <div className="mb-3 flex items-center justify-between text-muted-foreground">
                  <span>chyt · example</span>
                  <span className="text-foreground">
                    <span className="mr-2 inline-block h-2 w-2 bg-chyt" aria-hidden />
                    awaiting approval
                  </span>
                </div>
                <dl className="space-y-2">
                  <div><dt className="inline text-muted-foreground">action: </dt><dd className="inline">draft follow-up email</dd></div>
                  <div><dt className="inline text-muted-foreground">agent: </dt><dd className="inline">outreach-agent</dd></div>
                  <div><dt className="inline text-muted-foreground">why: </dt><dd className="inline">meeting ended with an open pricing question</dd></div>
                  <div><dt className="inline text-muted-foreground">gate: </dt><dd className="inline">human approval before send</dd></div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="font-mono text-sm uppercase tracking-widest text-muted-foreground">Humans, agents, organization</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {PILLARS.map((p) => (
                <article key={p.name} className="rounded-lg border border-border p-6">
                  <h3 className="font-mono text-lg font-medium">{p.name}</h3>
                  <p className="mt-3 text-muted-foreground">{p.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:px-6">
            <h2 className="font-mono text-sm uppercase tracking-widest text-muted-foreground">How it fits together</h2>
            {DIAGRAMS.map((d) => (
              <figure key={d.file}>
                <h3 className="mb-4 text-2xl font-semibold tracking-tight">{d.title}</h3>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/diagrams/${d.file}`} alt={d.alt} width={1280} height={720} className="w-full rounded-lg border border-border" />
                <figcaption className="mt-3 text-sm text-muted-foreground">{d.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="font-mono text-sm uppercase tracking-widest text-muted-foreground">Source-available, self-host</h2>
              <h3 className="mt-4 text-3xl font-semibold tracking-tight">Your data, your server, your rules.</h3>
            </div>
            <div className="space-y-4 text-lg text-muted-foreground">
              <p>
                chytr is source-available under the{" "}
                <a href="/license" className="text-foreground underline underline-offset-4">
                  Functional Source License (FSL-1.1-ALv2)
                </a>
                ; each release becomes
                Apache 2.0 after two years. Run it yourself, read the code, and bring the agents you already use.
              </p>
              <p>
                Self-hosting is free. There is no platform fee on your existing subscriptions. An optional Stripe module
                is there if you want billing built in.
              </p>
              <p><a href="/docs/self-host/requirements" className="text-foreground underline underline-offset-4">Self-hosting guide in the docs</a></p>
            </div>
          </div>
        </section>

        <section id="early-access" className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Get early access.
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              We are letting people in a few at a time. Join the list and we will tell you when it is your turn.
            </p>
            {/* TODO: wire the real waitlist form / destination (NEXT_PUBLIC_WAITLIST_URL). */}
            <p className="mt-6 font-mono text-sm text-muted-foreground">Sign-up form coming soon.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 font-mono text-sm text-muted-foreground sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/chytr-wordmark-light.svg" alt="chytr.ai" className="h-6 w-auto" />
          <div className="flex items-center gap-5">
            <a href="/license" className="underline underline-offset-4 hover:text-foreground">
              License
            </a>
            <span>© {new Date().getFullYear()} chytr</span>
          </div>
        </div>
      </footer>
    </>
  )
}
