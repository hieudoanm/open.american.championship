import type { Metadata } from "next";
import Link from "next/link";
import {
  PiArrowLeft,
  PiArrowRight,
  PiRanking,
  PiRows,
  PiUsersThree,
} from "react-icons/pi";

export const metadata: Metadata = {
  title: "League Formats",
  description:
    "Choose between the all-in ASEAN round robin, the two-tier double round robin, and the top-eight playoff format.",
};

const formats = [
  {
    href: "/simulation/asian/league/all",
    icon: PiUsersThree,
    name: "All",
    tagline: "11 teams · 11 rounds · 55 matches",
    description:
      "The complete single round robin — every ASEAN side meets every other once in one table, with one bye per round.",
  },
  {
    href: "/simulation/asian/league/tier",
    icon: PiRows,
    name: "Tier",
    tagline: "6 + 5 teams · 10 rounds · 50 matches",
    description:
      "Elite (ranks 1–6) and Challenger (ranks 7–11) each play a double round robin in lockstep rounds.",
  },
  {
    href: "/simulation/asian/league/top8",
    icon: PiRanking,
    name: "Top 8",
    tagline: "7 auto-qualify + 4-team playoff · 6 matches",
    description:
      "Ranks 1–7 auto-qualify; ranks 8–11 play a round robin, with the winner taking the eighth berth.",
  },
];

export default function LeagueFormatsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <Link
        href="/simulation/asian"
        className="btn btn-ghost btn-sm mb-4 -ml-2"
      >
        <PiArrowLeft aria-hidden="true" /> Back to Simulator
      </Link>
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        League
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a league type
      </h1>
      <p className="mt-4 max-w-2xl">
        Three table-driven formats covering the full ASEAN field, split tiers,
        and a qualifying route into a top-eight competition.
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
