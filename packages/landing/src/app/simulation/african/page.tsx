import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowRight, PiRows, PiTrophy } from "react-icons/pi";

export const metadata: Metadata = {
  title: "CAF Simulator",
  description:
    "Choose the 54-team CAF knockout cup or three-division promotion and relegation league.",
};

const formats = [
  {
    href: "/simulation/african/cup",
    icon: PiTrophy,
    name: "CAF Championship Cup",
    tagline: "54 teams · qualifying + round of 32 · 53 matches",
    description:
      "Seeds 1–10 advance directly to the round of 32. Seeds 11–54 contest 22 qualifying ties, highest against lowest, before a seeded single-elimination bracket.",
    details: [
      "22 qualifying ties",
      "16 round-of-32 ties",
      "Single decisive neutral matches throughout",
    ],
  },
  {
    href: "/simulation/african/league",
    icon: PiRows,
    name: "CAF Three-Division League",
    tagline: "54 teams · A/B/C · 18 each · 918 matches per season",
    description:
      "Three 18-team divisions each play a 34-round double round robin. Positions 1–3 promote directly from B and C; positions 16–18 relegate directly from A and B.",
    details: [
      "306 matches per division",
      "Direct three-up/three-down movement",
      "Season advancement reshuffles all divisions",
    ],
  },
];

export default function AfricanSimulationHubPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        CAF simulation hub
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose an African championship format.
      </h1>
      <p className="mt-4 max-w-3xl opacity-75">
        Both formats use all 54 CAF member associations and the same
        deterministic Rust match engine. Change the seed for a new sporting
        universe, simulate match by match, or fast-forward an entire cup or
        season.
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
