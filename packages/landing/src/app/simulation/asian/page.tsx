import type { Metadata } from "next";
import Link from "next/link";
import {
  PiArrowLeft,
  PiArrowRight,
  PiDivide,
  PiGitBranch,
  PiGlobeHemisphereEast,
  PiMapTrifold,
  PiRanking,
  PiRepeat,
  PiRows,
  PiTrophy,
} from "react-icons/pi";

export const metadata: Metadata = {
  title: "Simulator",
  description:
    "Deterministic championship formats: ASEAN and East Asia leagues and cups plus AFC conference systems.",
};

const groups = [
  {
    title: "ASEAN Championship (League)",
    description:
      "Round-robin formats where every result shapes a standings table.",
    formats: [
      {
        href: "/simulation/asian/league/all",
        icon: PiRepeat,
        name: "All",
        tagline: "11 teams · 11 rounds · 55 matches",
        description:
          "The complete single round robin — every ASEAN side meets every other once in one table, with one bye per round.",
      },
      {
        href: "/simulation/asian/league/tier",
        icon: PiDivide,
        name: "Tier",
        tagline: "Two tiers · 10 rounds · 50 matches",
        description:
          "Elite (ranks 1–6) and Challenger (ranks 7–11) each play a double round robin in lockstep rounds.",
      },
      {
        href: "/simulation/asian/league/top8",
        icon: PiRanking,
        name: "Top 8",
        tagline: "7 auto + playoff · 6 matches",
        description:
          "Ranks 1–7 auto-qualify; ranks 8–11 play a round robin, with the winner taking the eighth berth.",
      },
    ],
  },
  {
    title: "ASEAN Championship (Cup)",
    description:
      "Decisive knockout formats beginning with the same seeded preliminary round.",
    formats: [
      {
        href: "/simulation/asian/cup/single",
        icon: PiTrophy,
        name: "Single elimination",
        tagline: "11 teams · 10 matches · one loss ends it",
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
        icon: PiTrophy,
        name: "League phase",
        tagline: "12 teams · two groups of 6 · 30 league matches",
        description:
          "Twelve teams in two groups of six. One combined table sends positions 1–2 to the semi-finals and positions 3–6 to playoffs.",
      },
    ],
  },
  {
    title: "ASEAN + East Asia Championship",
    description:
      "The same three formats expanded to 20 teams — 11 ASEAN plus nine East Asian associations.",
    formats: [
      {
        href: "/simulation/asian/east-asia/league",
        icon: PiRepeat,
        name: "All",
        tagline: "20 teams · 19 rounds · 190 matches",
        description:
          "The complete single round robin across the combined region — every team meets every other once in one table.",
      },
      {
        href: "/simulation/asian/east-asia/tier",
        icon: PiDivide,
        name: "Tier",
        tagline: "10 + 10 teams · 9 rounds · 45 matches each",
        description:
          "Elite (top ten seeds) and Challengers (bottom ten) each play a single round robin in parallel.",
      },
      {
        href: "/simulation/asian/east-asia/cup",
        icon: PiGitBranch,
        name: "Cup",
        tagline: "20 teams · 19 matches · qualifying + knockout",
        description:
          "Seeds 1–12 enter the round of 16; seeds 13–20 contest four qualifying ties before a decisive knockout.",
      },
    ],
  },
  {
    title: "AFC East–West Conferences",
    description:
      "Two-conference AFC formats with conference round robins or seeded divisions.",
    formats: [
      {
        href: "/simulation/asian/conferences/east-west/1-division",
        icon: PiGlobeHemisphereEast,
        name: "1 Division",
        tagline: "47 teams · 2 conferences · 529 league matches",
        description:
          "East and West conference round robins with playoff play-ins and a cross-conference final.",
      },
      {
        href: "/simulation/asian/conferences/east-west/2-division",
        icon: PiMapTrifold,
        name: "2 Division",
        tagline: "47 teams · Elite/Challenger × 2",
        description:
          "East and West each split into Elite and Challenger divisions — Challenger top two auto-promote with positions 3–6 contesting a promotion playoff and Elite bottom three demote; Elite ranks 3–6 play cross-conference playoffs; winners join the Elite top two of each conference in a seeded eight-team bracket decided by quarter-finals, semi-finals and a final.",
      },
      {
        href: "/simulation/asian/conferences/east-west/3-division",
        icon: PiRows,
        name: "3 Division",
        tagline: "47 teams · 6 divisions · 161 league matches",
        description:
          "East 8/8/8 and West 8/8/7 across Divisions A–C — promotion outcomes marked, Division A top four reach the conference knockout.",
      },
      {
        href: "/simulation/asian/conferences/east-west/4-division",
        icon: PiRows,
        name: "4 Division",
        tagline: "47 teams · 8 divisions · 115 league matches",
        description:
          "Divisions A–D inside each conference — top two of each lower division promote, bottom two of each upper division relegate; Division A leaders meet in cross-conference semi-finals.",
      },
    ],
  },
  {
    title: "East · West · Southeast · Central South Conference",
    description: "Four-conference AFC formats preserving the subfederations.",
    formats: [
      {
        href: "/simulation/asian/conferences/east-west-south-central/1-division",
        icon: PiMapTrifold,
        name: "1 Division",
        tagline: "47 teams · 4 conferences",
        description:
          "Four conferences preserving AFC subfederations — single round robins with playoff play-ins and a cross-conference final.",
      },
      {
        href: "/simulation/asian/conferences/east-west-south-central/2-division",
        icon: PiMapTrifold,
        name: "2 Division",
        tagline: "47 teams · Elite/Challenger × 4",
        description:
          "Each conference split into Elite and Challenger — promotions, relegations, and an Elite top-two cross-conference knockout.",
      },
      {
        href: "/simulation/asian/conferences/east-west-south-central/cup",
        icon: PiTrophy,
        name: "Cup",
        tagline: "47 teams · 46 matches",
        description:
          "One seeded single-elimination cup — seeds 1–17 advance to the round of 32; seeds 18–47 play 15 qualifying ties.",
      },
    ],
  },
];

export default function SimulationPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <Link href="/simulation" className="btn btn-ghost btn-sm mb-4 -ml-2">
        <PiArrowLeft aria-hidden="true" /> Back to simulation hub
      </Link>
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        Simulator
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a championship format
      </h1>
      <p className="mt-4 max-w-2xl">
        ASEAN and East Asia championship formats plus AFC conference systems —
        all seeded by FIFA ranking. Pick one and simulate round by round or all
        at once.
      </p>

      <div className="mt-12 grid gap-12">
        {groups.map((group) => (
          <section key={group.title}>
            <div className="border-base-300 border-b pb-4">
              <h2 className="text-3xl font-black tracking-tight">
                {group.title}
              </h2>
              <p className="mt-2 opacity-70">{group.description}</p>
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-3">
              {group.formats.map((format) => (
                <Link
                  key={format.href}
                  href={format.href}
                  className="group border-base-300 bg-base-100 rounded-2xl border p-4 transition hover:shadow-md"
                >
                  <format.icon className="h-8 w-8" aria-hidden="true" />
                  <h3 className="mt-3 text-xl font-black">{format.name}</h3>
                  <p className="mt-1 text-xs font-semibold">{format.tagline}</p>
                  <p className="mt-3 line-clamp-3 text-sm">
                    {format.description}
                  </p>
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
          </section>
        ))}
      </div>
    </main>
  );
}
