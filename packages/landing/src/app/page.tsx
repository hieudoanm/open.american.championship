import Link from 'next/link';
import { AMERICAN_TEAMS } from '@open.american.championship/simulation';
import { flagEmoji } from '@/lib/flags';
import {
  PiArrowRight,
  PiBracketsCurly,
  PiLightning,
  PiRanking,
  PiRepeat,
  PiRows,
  PiSoccerBall,
  PiTrophy
} from 'react-icons/pi';

const americanTopEight = AMERICAN_TEAMS.slice(0, 8);
const topSeed = americanTopEight[0];

const features = [
  {
    icon: PiRanking,
    title: 'Official ranking foundation',
    text: '45 CONCACAF and CONMEBOL associations come from the frozen FIFA men’s world-ranking snapshot; six non-FIFA CONCACAF members carry clearly marked estimated rankings.'
  },
  {
    icon: PiRepeat,
    title: 'League formats',
    text: 'A four-division league splits all 51 teams into seeded Divisions A–D with promotion playoffs and a Division A championship knockout.'
  },
  {
    icon: PiTrophy,
    title: 'Cup formats',
    text: 'A 51-team single-elimination cup where the top 13 seeds advance straight to the round of 32 and the remaining 38 play 19 qualifying ties first.'
  },
  {
    icon: PiBracketsCurly,
    title: 'Deterministic engine',
    text: 'Every score is generated from the tournament seed and match id, so a shared seed reproduces the entire championship exactly.'
  }
];

const formatGroups = [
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
          'Divisions A (13), B (13), C (13) and D (12) seeded by FIFA rank. Top two of Divisions B–D auto-promote and positions 3–6 play promotion playoffs; bottom two of A–C relegate. Division A positions 3–6 contest championship playoffs before the top two meet in the semi-finals.',
        gamesPerTeam: '11–12 league matches each + playoff path'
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
          'Seeds 1–13 advance directly to the round of 32; seeds 14–51 play 19 qualifying ties. Winners join a seeded single-elimination bracket through the final.',
        gamesPerTeam: '1–6 (qualifying losers 1, champion 6)'
      }
    ]
  }
];

export default function HomePage() {
  return (
    <main>
      <section className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
        <div>
          <p className="mb-4 text-sm font-semibold tracking-[0.25em] uppercase">
            51 nations · 2 formats · 1 seed
          </p>
          <h1 className="max-w-4xl text-5xl font-black tracking-tight sm:text-6xl lg:text-7xl">
            Simulate an American championship from first whistle to trophy.
          </h1>
          <p className="mt-6 max-w-2xl text-lg">
            Run a four-division league with promotion playoffs and a Division A
            championship knockout, or a 51-team cup with a seeded qualifying
            round — across CONCACAF and CONMEBOL. FIFA-ranked teams (plus six
            clearly marked estimated non-FIFA CONCACAF associations), a
            deterministic engine, entirely in your browser.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/simulation" className="btn btn-primary">
              Browse formats <PiArrowRight aria-hidden="true" />
            </Link>
            <Link href="/simulation/cup" className="btn btn-outline">
              Start cup <PiTrophy aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="border-base-300 bg-base-100 rounded-3xl border p-5 shadow-sm">
          <div className="bg-base-100 border border-base-300 rounded-2xl p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm">Top American seed</p>
                <p className="mt-1 text-3xl font-black">
                  {flagEmoji(topSeed?.countryCode)} {topSeed?.name}
                </p>
              </div>
              <PiSoccerBall className="h-14 w-14" aria-hidden="true" />
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3 text-center text-sm">
              <div className="border-base-300 rounded-xl border p-3">
                <strong className="block text-2xl">{topSeed?.fifaRank}</strong>
                FIFA rank
              </div>
              <div className="border-base-300 rounded-xl border p-3">
                <strong className="block text-2xl">51</strong>teams
              </div>
              <div className="border-base-300 rounded-xl border p-3">
                <strong className="block text-2xl">2</strong>tournament formats
              </div>
            </div>
          </div>
          <div className="mt-4 grid gap-2 text-sm">
            {americanTopEight.slice(1).map((team, index) => (
              <div
                key={team.id}
                className="bg-base-100 border-base-300 flex items-center justify-between rounded-xl border px-4 py-3"
              >
                <span>
                  {index + 2}. {flagEmoji(team.countryCode)} {team.name}
                </span>
                <span>#{team.fifaRank}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-base-300 bg-base-100 border-y">
        <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-14 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="bg-base-100 border-base-300 rounded-2xl border p-5"
            >
              <feature.icon className="h-7 w-7" aria-hidden="true" />
              <h2 className="mt-4 font-bold">{feature.title}</h2>
              <p className="mt-2 text-sm">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl px-4 py-14">
        <h2 className="text-3xl font-black tracking-tight">All 2 formats</h2>
        <p className="mt-3">
          Both formats run on the same 51 teams — 45 CONCACAF and CONMEBOL
          associations from the FIFA world ranking plus six non-FIFA CONCACAF
          members with estimated rankings. Everything is seeded by rank and
          fully deterministic.
        </p>
        <div className="mt-8 flex flex-col gap-10">
          {formatGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-xl font-black tracking-tight">
                {group.title}
              </h3>
              <p className="mt-1 text-sm">{group.description}</p>
              <div className="mt-4 flex flex-col gap-3">
                {group.formats.map((format) => (
                  <div
                    key={format.href}
                    className="collapse collapse-arrow border-base-300 bg-base-100 rounded-2xl border"
                  >
                    <input type="checkbox" />
                    <div className="collapse-title flex items-center gap-3 text-lg font-bold">
                      <format.icon
                        className="h-6 w-6 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {format.name}
                        <span className="ml-2 text-sm font-semibold">
                          {format.tagline}
                        </span>
                      </span>
                    </div>
                    <div className="collapse-content">
                      <p>{format.description}</p>
                      <p className="mt-2 text-sm font-semibold">
                        Games per team: {format.gamesPerTeam}
                      </p>
                      <Link
                        href={format.href}
                        className="mt-3 inline-flex items-center gap-2 font-semibold"
                      >
                        Open simulator <PiArrowRight aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
