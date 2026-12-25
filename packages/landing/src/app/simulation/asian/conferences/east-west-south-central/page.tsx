import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowRight, PiMapTrifold, PiRows, PiTrophy } from "react-icons/pi";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Four-Conference Formats",
  description:
    "Choose between single-division, two-division and single-elimination cup East · West · Southeast · Central South championship formats.",
};

const formats = [
  {
    href: "/simulation/asian/conferences/east-west-south-central/1-division",
    icon: PiMapTrifold,
    name: "1 division",
    tagline: "47 teams · 4 conferences · 253 league matches",
    description:
      "East, West, Southeast and Central South each play a single round robin. Positions 7–10 contest playoffs to complete each eight-team bracket.",
  },
  {
    href: "/simulation/asian/conferences/east-west-south-central/2-division",
    icon: PiRows,
    name: "2 divisions",
    tagline: "47 teams · 8 divisions · 115 league matches",
    description:
      "Each conference splits into Elite and Challenger. Challenger top two promote, Elite bottom two demote; Elite top two per conference join a cross-conference knockout.",
  },
  {
    href: "/simulation/asian/conferences/east-west-south-central/cup",
    icon: PiTrophy,
    name: "Cup",
    tagline: "47 teams · 46 matches · qualifying + knockout",
    description:
      "One seeded single-elimination cup: seeds 1–17 advance directly to the round of 32 while seeds 18–47 play 15 qualifying ties.",
  },
];

export default function FourConferenceFormatsPage() {
  return (
    <>
      <SimulationHeader
        title="Four-conference formats"
        description="AFC championship across East, West, Southeast and Central South conferences — choose how many divisions each plays."
        backHref="/simulation/asian/conferences"
        backLabel="Conference formats"
      />
      <main className="mx-auto w-full max-w-7xl px-4 pt-8 pb-12">
        <div className="grid gap-5 lg:grid-cols-3">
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
    </>
  );
}
