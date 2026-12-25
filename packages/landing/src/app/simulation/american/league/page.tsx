import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowLeft, PiArrowRight, PiRows } from "react-icons/pi";

export const metadata: Metadata = {
  title: "League Formats",
  description:
    "Choose the football championship three-division or four-division league format.",
};

const formats = [
  {
    href: "/simulation/american/league/division-3",
    name: "3 Divisions",
    tagline: "51 teams · A/B/C · 16/16/19 · 435 total matches",
    description:
      "Three large divisions. Division A positions 1–6 advance directly and 7–10 playoff for two quarter-final places. Divisions B and C promote two automatically plus one playoff winner; bottom two demote and four more enter relegation playoffs.",
  },
  {
    href: "/simulation/american/league/division-4",
    name: "4 Divisions",
    tagline: "51 teams · A/B/C/D · 13/13/13/12 · 326 total matches",
    description:
      "Four compact divisions. Top two promote automatically, positions 3–6 contest playoffs, bottom two demote, four more enter relegation playoffs, and Division A positions 3–6 join the championship path.",
  },
];

export default function LeagueFormatsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <Link
        href="/simulation/american"
        className="btn btn-ghost btn-sm mb-4 -ml-2"
      >
        <PiArrowLeft aria-hidden="true" /> Back to simulation hub
      </Link>
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        League formats
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a divisional league.
      </h1>
      <p className="mt-4 max-w-2xl opacity-75">
        Both systems use the same 51 associations, seeded contiguously into
        divisions and simulated with deterministic single round robins.
      </p>
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {formats.map((format) => (
          <Link
            key={format.href}
            href={format.href}
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiRows className="h-10 w-10" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h2 className="mt-5 text-2xl font-black">{format.name}</h2>
            <p className="mt-1 text-sm font-semibold opacity-70">
              {format.tagline}
            </p>
            <p className="mt-4 text-sm opacity-75">{format.description}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
