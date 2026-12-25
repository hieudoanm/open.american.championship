import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowRight, PiRows, PiTrophy } from "react-icons/pi";

export const metadata: Metadata = {
  title: "OFC Simulator",
  description:
    "Choose the 13-team OFC knockout cup or single-division round-robin league.",
};

const formats = [
  {
    href: "/simulation/oceania/cup",
    icon: PiTrophy,
    name: "OFC Championship Cup",
    tagline: "13 teams · qualifying + quarter-finals · 12 matches",
    description:
      "Seeds 1–3 advance directly to the quarter-finals. Seeds 4–13 contest five qualifying ties, highest against lowest, before a seeded single-elimination bracket.",
    details: [
      "5 qualifying ties",
      "4 quarter-final ties",
      "Single decisive neutral matches throughout",
    ],
  },
  {
    href: "/simulation/oceania/league",
    icon: PiRows,
    name: "OFC Single-Division League",
    tagline: "13 teams · one division · 78 matches",
    description:
      "All 13 OFC member associations play a single round robin in one division. Every team plays 12 matches and receives one bye across 13 rounds.",
    details: [
      "13 rounds",
      "78 total matches",
      "Top of the table is the champion",
    ],
  },
];

export default function OceaniaSimulationHubPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        OFC simulation hub
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose an Oceania championship format.
      </h1>
      <p className="mt-4 max-w-3xl opacity-75">
        Both formats use all 13 OFC member associations and the same
        deterministic Rust match engine. Tuvalu and Kiribati are explicitly
        marked as estimated entries because they are not FIFA-ranked. Change the
        seed for a new sporting universe, simulate match by match, or
        fast-forward an entire cup or season.
      </p>
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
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
