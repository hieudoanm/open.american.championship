import type { Metadata } from "next";
import Link from "next/link";
import {
  PiArrowLeft,
  PiArrowRight,
  PiGitBranch,
  PiLightning,
  PiTable,
} from "react-icons/pi";

export const metadata: Metadata = {
  title: "Cup Formats",
  description:
    "Choose between elimination cups and the league-phase ASEAN championship cup.",
};

const formats = [
  {
    href: "/simulation/asian/cup/single",
    icon: PiLightning,
    name: "Single elimination",
    tagline: "11 teams · 4 rounds · 10 matches",
    description:
      "A seeded knockout where the top five receive byes, seeds 6–11 contest three preliminary ties, and every tie is decisive.",
  },
  {
    href: "/simulation/asian/cup/double",
    icon: PiGitBranch,
    name: "Double elimination",
    tagline: "11 teams · 17–18 matches · two losses to eliminate",
    description:
      "A winners-and-losers bracket from the quarter-finals. Preliminary losers are out immediately; the grand final can require a reset.",
  },
  {
    href: "/simulation/asian/cup/league",
    icon: PiTable,
    name: "League phase",
    tagline: "12 teams · two groups of 6 · 30 league matches",
    description:
      "Twelve teams in two groups of six. One combined table sends positions 1–2 to the semi-finals and positions 3–6 to playoffs.",
  },
];

export default function CupFormatsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <Link
        href="/simulation/asian"
        className="btn btn-ghost btn-sm mb-4 -ml-2"
      >
        <PiArrowLeft aria-hidden="true" /> Back to Simulator
      </Link>
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">Cup</p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a cup type
      </h1>
      <p className="mt-4 max-w-2xl">
        Three decisive cup formats built from the same ASEAN field: straight
        knockout, double elimination, and the two-group league-phase
        championship.
      </p>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {formats.map((format) => (
          <Link
            key={format.href}
            href={format.href}
            className="group border-base-300 bg-base-100 rounded-2xl border p-4 transition hover:shadow-md"
          >
            <format.icon className="h-8 w-8" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-black">{format.name}</h2>
            <p className="mt-1 text-xs font-semibold">{format.tagline}</p>
            <p className="mt-3 line-clamp-3 text-sm">{format.description}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
              Open simulator{" "}
              <PiArrowRight
                className="transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
