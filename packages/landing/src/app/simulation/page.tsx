import type { Metadata } from 'next';
import Link from 'next/link';
import {
  PiArrowLeft,
  PiArrowRight,
  PiLightning,
  PiRows
} from 'react-icons/pi';

export const metadata: Metadata = {
  title: 'Simulator',
  description:
    'Deterministic American championship formats: a four-division league and a 51-team cup across CONCACAF and CONMEBOL.'
};

const groups = [
  {
    title: 'American Championship (League)',
    description:
      'Standings-driven formats where every result shapes promotion, relegation and the championship bracket.',
    formats: [
      {
        href: '/simulation/league/divisions',
        icon: PiRows,
        name: 'Four Division',
        tagline: '51 teams · A–D · 300 league + 14 knockout matches',
        description:
          'Divisions A (13), B (13), C (13) and D (12) seeded by FIFA rank. Top two of Divisions B–D auto-promote and positions 3–6 play promotion playoffs; bottom two of A–C relegate. Division A positions 3–6 contest championship playoffs before the top two meet in the semi-finals.'
      }
    ]
  },
  {
    title: 'American Championship (Cup)',
    description:
      'Decisive knockout formats beginning with a seeded qualifying round.',
    formats: [
      {
        href: '/simulation/cup',
        icon: PiLightning,
        name: 'American Cup',
        tagline: '51 teams · 50 matches · qualifying + knockout',
        description:
          'Seeds 1–13 advance directly to the round of 32; seeds 14–51 play 19 qualifying ties. Winners join a seeded single-elimination bracket through the final.'
      }
    ]
  }
];

export default function SimulationPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12">
      <Link href="/" className="btn btn-ghost btn-sm -ml-2 mb-4">
        <PiArrowLeft aria-hidden="true" /> Back to home
      </Link>
      <p className="text-sm font-semibold tracking-[0.25em] uppercase">
        Simulator
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
        Choose a championship format
      </h1>
      <p className="mt-4 max-w-2xl">
        American championship formats across CONCACAF and CONMEBOL — 45
        FIFA-ranked associations plus six estimated non-FIFA CONCACAF members,
        all seeded by rank. Pick one and simulate round by round or all at
        once.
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
                  className="group border-base-300 bg-base-100 hover:shadow-md rounded-2xl border p-4 transition"
                >
                  <format.icon className="h-8 w-8" aria-hidden="true" />
                  <h3 className="mt-3 text-xl font-black">{format.name}</h3>
                  <p className="mt-1 text-xs font-semibold">{format.tagline}</p>
                  <p className="mt-3 line-clamp-3 text-sm">
                    {format.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
                    Open simulator{' '}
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
