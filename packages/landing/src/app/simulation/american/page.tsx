import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowRight, PiRows, PiTrophy } from "react-icons/pi";

export const metadata: Metadata = {
  title: "Simulator",
  description:
    "Choose the football championship divisional leagues or 51-team knockout cup.",
};

const formats = [
  {
    href: "/simulation/american/league/division-3",
    icon: PiRows,
    name: "Three-Division League",
    tagline: "51 teams · A/B/C · 435 total matches",
    description:
      "Divisions of 16, 16 and 19 play single round robins. Division A positions 1–6 advance directly and 7–10 playoff for two quarter-final places. Divisions B and C promote two automatically plus one playoff winner; bottom two demote and four more enter relegation playoffs.",
    details: [
      "411 round-robin matches",
      "6 promotion + 9 relegation playoff matches",
      "2 championship playoffs + 4 quarter-finals + 2 semi-finals + final",
    ],
  },
  {
    href: "/simulation/american/league/division-4",
    icon: PiRows,
    name: "Four-Division League",
    tagline: "51 teams · A/B/C/D · 326 total matches",
    description:
      "Divisions of 13, 13, 13 and 12 play single round robins. Top two promote automatically, positions 3–6 enter playoffs, bottom two demote, and four more enter relegation playoffs. Division A produces a four-team championship knockout.",
    details: [
      "300 round-robin matches",
      "9 promotion + 12 relegation playoff matches",
      "2 Division A playoffs + 2 semi-finals + final",
    ],
  },
  {
    href: "/simulation/american/cup",
    icon: PiTrophy,
    name: "Championship Cup",
    tagline: "51 teams · qualifying + round of 32 · 50 matches",
    description:
      "Seeds 1–13 advance directly to the round of 32. Seeds 14–51 contest 19 qualifying ties, highest against lowest, before a seeded single-elimination bracket.",
    details: [
      "19 qualifying ties",
      "16 round-of-32 ties",
      "Single decisive neutral matches throughout",
    ],
  },
];

export default function SimulationHubPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12">
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        Simulation hub
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a championship format.
      </h1>
      <p className="mt-4 max-w-3xl opacity-75">
        All formats use the same 51 associations and deterministic match engine.
        Change the seed for a new sporting universe, simulate match by match, or
        fast-forward the entire competition.
      </p>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {formats.map((format) => (
          <Link
            key={format.href}
            href={format.href}
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <format.icon className="h-10 w-10" aria-hidden="true" />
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
            <ul className="mt-5 grid gap-2 text-sm">
              {format.details.map((detail) => (
                <li key={detail} className="flex items-center gap-2">
                  <span className="bg-neutral h-1.5 w-1.5 rounded-full" />
                  {detail}
                </li>
              ))}
            </ul>
          </Link>
        ))}
      </div>
    </main>
  );
}
