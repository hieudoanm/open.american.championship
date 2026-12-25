import type { Metadata } from "next";
import Link from "next/link";
import {
  PiArrowRight,
  PiGlobe,
  PiGlobeHemisphereEast,
  PiGlobeHemisphereWest,
  PiIsland,
  PiFlagBanner,
  PiTrophy,
} from "react-icons/pi";

export const metadata: Metadata = {
  title: "Simulations",
  description:
    "Choose the FIFA Open World Cup, American championship, CAF championship, OFC championship, Asian championship, or European club and international simulator collections powered by the unified deterministic football engine.",
};

const championships = [
  {
    href: "/simulation/fifa",
    icon: PiGlobe,
    name: "FIFA Open World Cup",
    tagline: "All 211 FIFA member associations",
    description:
      "Regional preliminaries, a seeded 128-team bracket, Monte Carlo analysis, and an 11-division federation league pyramid.",
    details: [
      "3 simulation modes",
      "211 FIFA associations",
      "210-match open cup",
    ],
  },
  {
    href: "/simulation/american",
    icon: PiGlobeHemisphereWest,
    name: "American Championship",
    tagline: "51 CONCACAF and CONMEBOL associations",
    description:
      "Three- and four-division league systems with promotion, relegation and championship playoffs, plus the 51-team seeded championship cup.",
    details: ["3 league/cup formats", "CONCACAF + CONMEBOL", "51 teams"],
  },
  {
    href: "/simulation/african",
    icon: PiFlagBanner,
    name: "CAF Championship",
    tagline: "All 54 CAF member associations",
    description:
      "A seeded 54-team knockout cup plus a three-division league with 18 teams per division and direct three-up/three-down seasonal movement.",
    details: [
      "2 simulator formats",
      "54 CAF associations",
      "918-match seasons",
    ],
  },
  {
    href: "/simulation/oceania",
    icon: PiIsland,
    name: "OFC Championship",
    tagline: "All 13 OFC member associations",
    description:
      "A seeded 13-team knockout cup plus a single-division round-robin league. Tuvalu and Kiribati are included as explicitly estimated non-FIFA-ranked entries.",
    details: ["2 simulator formats", "13 OFC associations", "78-match season"],
  },
  {
    href: "/simulation/europe",
    icon: PiTrophy,
    name: "Europe",
    tagline: "Opta-ranked clubs plus all 55 UEFA associations",
    description:
      "Six club formats — full Swiss, Swiss plus top-eight knockout, round-robin leagues and elimination cups — plus a UEFA international cup and a 20/20/15 three-division league.",
    details: ["8 simulator formats", "16/32/128-club fields", "55 UEFA teams"],
  },
  {
    href: "/simulation/asian",
    icon: PiGlobeHemisphereEast,
    name: "Asian Championship",
    tagline: "ASEAN, East Asia and AFC conference formats",
    description:
      "ASEAN leagues and cups, East Asian expansions, and 47-team AFC conference championships with divisional and knockout variants.",
    details: ["16 simulator formats", "ASEAN + East Asia + AFC", "11–47 teams"],
  },
];

export default function SimulationHubPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        Simulation hub
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a football championship.
      </h1>
      <p className="mt-4 max-w-3xl opacity-75">
        One deterministic Rust and WebAssembly engine powers every competition.
        Pick a global or regional collection, change the seed for a new sporting
        universe, simulate match by match, or fast-forward the entire
        tournament.
      </p>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {championships.map((championship) => (
          <Link
            key={championship.href}
            href={championship.href}
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <championship.icon className="h-11 w-11" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h2 className="mt-5 text-3xl font-black">{championship.name}</h2>
            <p className="mt-1 text-sm font-semibold opacity-70">
              {championship.tagline}
            </p>
            <p className="mt-4 text-sm opacity-75">
              {championship.description}
            </p>
            <ul className="mt-5 grid gap-2 text-sm">
              {championship.details.map((detail) => (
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
