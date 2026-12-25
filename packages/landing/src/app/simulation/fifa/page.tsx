import type { Metadata } from "next";
import type { FC } from "react";
import Link from "next/link";
import {
  PiArrowRight,
  PiDiceFive,
  PiChartBar,
  PiRanking,
} from "react-icons/pi";

export const metadata: Metadata = {
  title: "FIFA Open World Cup",
  description:
    "Simulate the FIFA Open World Cup — play a single seeded tournament match by match, or run thousands of Monte Carlo editions to see who really wins it all.",
  alternates: { canonical: "/simulation/fifa" },
};

const MODES = [
  {
    title: "Seeded simulation",
    href: "/simulation/fifa/seed",
    icon: PiDiceFive,
    body: "Play one World Cup at a time. Pick a seed, simulate round by round or all at once, then explore the bracket, teams, matches, and statistics — fully deterministic and exportable.",
  },
  {
    title: "Monte Carlo",
    href: "/simulation/fifa/monte-carlo",
    icon: PiChartBar,
    body: "Run thousands of complete tournaments in the background and aggregate the results — championship odds per nation, titles by confederation and bracket seed, and the true upset rate.",
  },
  {
    title: "Federation divisions",
    href: "/simulation/fifa/divisions",
    icon: PiRanking,
    body: "Split all 211 federations into an 11-division league pyramid. Simulate full seasons, track tables and fixtures, then apply balanced three-up/three-down movement year after year.",
  },
];

const SimulationHub: FC = () => (
  <main className="bg-base-200/45 min-h-screen">
    <section className="border-base-300 bg-base-100 border-b">
      <div className="mx-auto w-full max-w-6xl px-5 py-8">
        <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
          FIFA Open World Cup Simulator
        </p>
        <h1 className="m-0 mt-2 max-w-3xl text-4xl font-bold tracking-tight text-balance">
          Choose how to simulate the World Cup
        </h1>
        <p className="text-base-content/60 mt-3 mb-0 max-w-2xl text-base leading-7">
          All 211 FIFA member associations, frozen at the official 18 November
          2026 ranking, progress through regional preliminaries and a fixed
          128-team seeded bracket — 210 matches from September to May.
        </p>
      </div>
    </section>

    <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-8 md:grid-cols-2 xl:grid-cols-3">
      {MODES.map((mode) => (
        <Link
          key={mode.href}
          href={mode.href}
          className="card border-base-300 bg-base-100 hover:border-primary/50 group border p-6 transition-colors"
        >
          <div className="flex items-center justify-between">
            <mode.icon className="text-primary h-8 w-8" aria-hidden="true" />
            <PiArrowRight
              className="text-primary h-5 w-5 opacity-0 transition-opacity group-hover:opacity-100"
              aria-hidden="true"
            />
          </div>
          <h2 className="text-base-content m-0 mt-4 text-xl font-bold">
            {mode.title}
          </h2>
          <p className="text-base-content/60 mt-2 mb-0 text-sm leading-6">
            {mode.body}
          </p>
        </Link>
      ))}
    </div>
  </main>
);

export default SimulationHub;
