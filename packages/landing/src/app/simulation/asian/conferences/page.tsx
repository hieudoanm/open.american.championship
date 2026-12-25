import type { Metadata } from "next";
import Link from "next/link";
import {
  PiArrowLeft,
  PiArrowRight,
  PiGlobeHemisphereEast,
  PiMapTrifold,
} from "react-icons/pi";

export const metadata: Metadata = {
  title: "Conference Formats",
  description:
    "Choose between East–West and East · West · Southeast · Central South AFC championship formats.",
};

const formats = [
  {
    href: "/simulation/asian/conferences/east-west",
    icon: PiGlobeHemisphereEast,
    name: "East–West",
    tagline: "47 teams · 2 conferences",
    description:
      "East and West conference round robins with playoff play-ins and a cross-conference final — single-division or seeded-division (3 or 4 divisions) formats.",
  },
  {
    href: "/simulation/asian/conferences/east-west-south-central",
    icon: PiMapTrifold,
    name: "East · West · Southeast · Central South",
    tagline: "47 teams · 4 conferences",
    description:
      "East, West, Southeast and Central South conferences preserving the AFC subfederations — single-division round robins, Elite/Challenger two-division formats with a cross-conference knockout, or a 47-team single-elimination cup.",
  },
];

export default function ConferenceFormatsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <Link
        href="/simulation/asian"
        className="btn btn-ghost btn-sm mb-4 -ml-2"
      >
        <PiArrowLeft aria-hidden="true" /> Back to Simulator
      </Link>
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        Conferences
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a conference format
      </h1>
      <p className="mt-4 max-w-2xl">
        Two AFC-wide championship format groups using conference round robins,
        play-in games, conference brackets, and a cross-conference finale.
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
