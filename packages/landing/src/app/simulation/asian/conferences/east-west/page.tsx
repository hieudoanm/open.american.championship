import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowRight, PiGlobeHemisphereEast, PiRows } from "react-icons/pi";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East–West Formats",
  description:
    "Choose the format for the AFC East–West championship — single division or seeded divisions.",
};

const formats = [
  {
    href: "/simulation/asian/conferences/east-west/1-division",
    icon: PiGlobeHemisphereEast,
    name: "1 division",
    tagline: "47 teams · 2 conferences · 529 league matches",
    description:
      "Each conference plays a single round robin — East has 23 teams with one bye per round, West has 24. Positions 13–20 contest playoffs to complete each 16-team bracket.",
  },
  {
    href: "/simulation/asian/conferences/east-west/2-division",
    icon: PiRows,
    name: "2 divisions",
    tagline: "47 teams · Elite/Challenger × 2 · 253 league matches",
    description:
      "East and West each split into Elite and Challenger divisions. Challenger top two auto-promote while positions 3–6 contest a promotion playoff; Elite bottom three demote; Elite ranks 3–6 of each conference play cross-conference playoffs; winners join the Elite top two of each conference in a seeded eight-team bracket (quarter-finals 1v8/4v5/3v6/2v7) decided by semi-finals and a final.",
  },
  {
    href: "/simulation/asian/conferences/east-west/3-division",
    icon: PiRows,
    name: "3 divisions",
    tagline: "47 teams · 6 divisions · 161 league matches",
    description:
      "East is 8/8/8 and West is 8/8/7 across Divisions A–C. Lower-division promotions are season outcomes; each Division A sends its top four to the conference knockout.",
  },
  {
    href: "/simulation/asian/conferences/east-west/4-division",
    icon: PiRows,
    name: "4 divisions",
    tagline: "47 teams · 8 divisions · 115 league matches",
    description:
      "Four divisions per conference — A through D (East 6/6/6/6, West 6/6/6/5). Top two of each lower division promote, bottom two of each upper division relegate; Division A leaders meet in cross-conference semi-finals.",
  },
];

export default function EastWestFormatsPage() {
  return (
    <>
      <SimulationHeader
        title="East–West formats"
        description="AFC-wide championship split into East and West conferences — choose a single-division or seeded-division format."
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
