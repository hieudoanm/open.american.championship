import type { Metadata } from "next";
import Link from "next/link";
import type { FC } from "react";
import { PiArrowRight, PiBuildings, PiFlag } from "react-icons/pi";

export const metadata: Metadata = {
  title: "Europe Simulators",
  description:
    "Choose European club championships or UEFA international national-team cup and divisional league simulations.",
  alternates: { canonical: "/simulation/europe" },
};

const SECTIONS = [
  {
    href: "/simulation/europe/clubs",
    name: "Clubs",
    tagline: "16–128 elite clubs · cup, league, and Swiss formats",
    description:
      "Six Champions League-inspired formats powered by Opta club power rankings: seeded knockout cups, round-robin leagues, and Swiss systems.",
    icon: PiBuildings,
  },
  {
    href: "/simulation/europe/international",
    name: "International",
    tagline: "55 UEFA associations · cup and three divisions",
    description:
      "National-team simulations powered by the FIFA ranking snapshot: a single-elimination cup and a 20/20/15 three-division league.",
    icon: PiFlag,
  },
];

const EuropeHub: FC = () => (
  <main className="mx-auto w-full max-w-6xl px-5 py-10">
    <h1 className="mb-2 text-3xl font-bold">Europe simulations</h1>
    <p className="mb-8 text-sm opacity-70">
      Pick club football or international football — every match is simulated
      deterministically in your browser.
    </p>
    <div className="grid gap-4 md:grid-cols-2">
      {SECTIONS.map((section) => {
        const Icon = section.icon;
        return (
          <Link
            key={section.href}
            href={section.href}
            className="card bg-base-100 border-base-300 hover:border-primary border shadow transition-colors"
          >
            <div className="card-body">
              <div className="flex items-center justify-between">
                <h2 className="card-title">{section.name}</h2>
                <span className="bg-base-200 flex h-10 w-10 items-center justify-center rounded-xl">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="text-xs font-semibold opacity-60">
                {section.tagline}
              </p>
              <p className="text-sm">{section.description}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold">
                Open <PiArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  </main>
);

export default EuropeHub;
