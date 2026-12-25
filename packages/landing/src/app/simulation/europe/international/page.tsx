import type { Metadata } from "next";
import Link from "next/link";
import type { FC } from "react";
import { PiArrowRight, PiTrophy, PiListNumbers } from "react-icons/pi";

export const metadata: Metadata = {
  title: "UEFA International Simulators",
  description:
    "Simulate UEFA national-team football: a 55-association single-elimination cup and a 20/20/15 three-division league.",
  alternates: { canonical: "/simulation/europe/international" },
};

const FORMATS = [
  {
    href: "/simulation/europe/international/cup",
    name: "UEFA Championship Cup",
    tagline: "55 associations · 23 qualifiers · 54 matches",
    description:
      "A seeded single-elimination cup: seeds 1–9 advance directly to the round of 32, while seeds 10–55 play highest-vs-lowest qualifying ties.",
    icon: PiTrophy,
  },
  {
    href: "/simulation/europe/international/league",
    name: "UEFA Three-Division League",
    tagline: "20 + 20 + 15 associations · 970 matches per season",
    description:
      "Three seeded divisions play double round robins with direct three-up/three-down promotion and relegation across seasons.",
    icon: PiListNumbers,
  },
];

const UefaInternationalHub: FC = () => (
  <main className="mx-auto w-full max-w-6xl px-5 py-10">
    <h1 className="mb-2 text-3xl font-bold">UEFA international simulations</h1>
    <p className="mb-8 text-sm opacity-70">
      National-team tournaments covering all 55 UEFA member associations,
      powered by the FIFA world ranking snapshot.
    </p>
    <div className="grid gap-4 md:grid-cols-2">
      {FORMATS.map((format) => {
        const Icon = format.icon;
        return (
          <Link
            key={format.href}
            href={format.href}
            className="card bg-base-100 border-base-300 hover:border-primary border shadow transition-colors"
          >
            <div className="card-body">
              <div className="flex items-center justify-between">
                <h2 className="card-title">{format.name}</h2>
                <span className="bg-base-200 flex h-10 w-10 items-center justify-center rounded-xl">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="text-xs font-semibold opacity-60">
                {format.tagline}
              </p>
              <p className="text-sm">{format.description}</p>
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

export default UefaInternationalHub;
