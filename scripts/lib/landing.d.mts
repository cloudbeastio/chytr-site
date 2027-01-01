export type LandingPage = {
  title: string
  /** The first two paragraphs. The video goes after them. */
  intro: string
  rest: string
  /** The paragraph under "The claim". */
  claim: string
  /** The whole page, with the X link filled in. */
  markdown: string
}

export function parseLanding(markdown: string, xHandle: string): LandingPage
export function readXHandle(siteSource: string): string
export function readLanding(siteRoot: string): Promise<LandingPage>
