import type { Metadata } from "next";
import Link from "next/link";
import {
  PiArrowLeft,
  PiArrowRight,
  PiDivide,
  PiGitBranch,
  PiUsersThree,
} from "react-icons/pi";

export const metadata: Metadata = {
  title: "East Asia Simulator",
  description:
    "Simulate the combined 20-team East Asia + ASEAN championship across league, tiered league, and single-elimination cup formats.",
};

const formats = [
  {
    href: "/simulation/asian/east-asia/league",
    icon: PiUsersThree,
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
];

export default function EastAsiaPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <Link
        href="/simulation/asian"
        className="btn btn-ghost btn-sm mb-4 -ml-2"
      >
        <PiArrowLeft aria-hidden="true" /> Back to Simulator
      </Link>
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        East Asia + ASEAN
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a format
      </h1>
      <p className="mt-4 max-w-2xl">
        Twenty teams — the 11 ASEAN associations plus Japan, South Korea, China,
        Hong Kong, North Korea, Chinese Taipei, Macau, Mongolia and Guam —
        seeded by combined FIFA ranking.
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
