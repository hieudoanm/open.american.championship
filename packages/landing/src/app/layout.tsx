import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PiGithubLogo } from "react-icons/pi";
import {
  BASE_PATH,
  GITHUB_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: SITE_TITLE, template: `%s — ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: [
    "FIFA World Cup",
    "Americas",
    "Asia",
    "CONCACAF",
    "CONMEBOL",
    "ASEAN",
    "AFC",
    "Europe",
    "UEFA",
    "Champions League",
    "football",
    "soccer",
    "championship",
    "simulator",
    "FIFA rankings",
  ],
  authors: [{ name: "hieudoanm", url: "https://hieudoanm.github.io" }],
  creator: "hieudoanm",
  publisher: "hieudoanm",
  alternates: { canonical: SITE_URL },
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
  },
  icons: { icon: [{ url: `${BASE_PATH}/favicon.svg`, type: "image/svg+xml" }] },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="football-light" suppressHydrationWarning>
      <body className="bg-base-100 text-base-content m-0 leading-relaxed antialiased">
        <header className="border-base-300 bg-base-100/95 sticky top-0 z-40 border-b backdrop-blur">
          <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold tracking-tight"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${BASE_PATH}/logo.svg`}
                alt=""
                width={36}
                height={36}
                className="h-9 w-9"
              />
              <span className="hidden sm:inline">{SITE_NAME}</span>
              <span className="sm:hidden">FOOTBALL</span>
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/simulation" className="btn btn-ghost btn-sm">
                Simulator
              </Link>
              <Link href="/blog" className="btn btn-ghost btn-sm">
                Blog
              </Link>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm"
                aria-label="GitHub repository"
              >
                <PiGithubLogo className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">GitHub</span>
              </a>
            </div>
          </nav>
        </header>
        {children}
        <footer className="border-base-300 border-t py-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p>
              {SITE_NAME} — deterministic global, American, Asian and European
              football simulations.
            </p>
            <p>
              Ranking inputs: FIFA men’s world ranking, 18 November 2026; Opta
              club power rankings; marked estimates for non-FIFA associations.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
