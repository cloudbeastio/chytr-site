import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { SITE_URL } from "@/lib/site"

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", weight: ["400", "500", "800"] })

const DESCRIPTION =
  "Humans plan and decide. Agents do the work. The organization retains the knowledge. chytr is the receipt: a source-available business OS for AI agents."

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "chytr.ai: every AI action has a receipt", template: "%s | chytr" },
  description: DESCRIPTION,
  openGraph: { title: "chytr.ai", description: DESCRIPTION, url: SITE_URL },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${geist.variable} ${geistMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
