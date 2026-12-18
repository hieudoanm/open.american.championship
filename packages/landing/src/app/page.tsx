import Link from "next/link";
import { AMERICAN_TEAMS } from "@open.american.championship/simulation";
import { flagEmoji } from "@/lib/flags";
import {
  PiArrowRight,
  PiBracketsCurly,
  PiRanking,
  PiRepeat,
  PiRows,
  PiTrophy,
  PiUsersThree,
} from "react-icons/pi";

const topEight = AMERICAN_TEAMS.slice(0, 8);
const topSeed = AMERICAN_TEAMS[0];

const features = [
  {
    icon: PiUsersThree,
    title: "51 American associations",
    text: "Every CONMEBOL nation and all 41 CONCACAF member associations, including six clearly marked non-FIFA ranking estimates.",
  },
  {
    icon: PiRows,
    title: "Four-division league",
    text: "Seeded divisions of 13, 13, 13 and 12 teams play single round robins, then promotion playoffs and the Division A championship path resolve the season.",
  },
  {
    icon: PiTrophy,
    title: "51-team knockout cup",
    text: "Thirteen teams advance directly to the round of 32 while 38 teams contest 19 qualifying ties for the remaining places.",
  },
  {
    icon: PiBracketsCurly,
    title: "Deterministic engine",
    text: "Every score is generated from the tournament seed and match id, so a shared seed reproduces the entire championship exactly.",
  },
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
          <p className="mt-6 max-w-2xl text-lg opacity-75">
            Run a four-division league with promotion, relegation and playoffs,
            or a 51-team cup beginning with a 38-team qualifying round.
            FIFA-ranked teams, a deterministic engine, entirely in your browser.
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
          <div className="bg-base-100 border-base-300 rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm opacity-70">Top American seed</p>
                <p className="mt-1 text-3xl font-black">
                  {flagEmoji(topSeed.countryCode)} {topSeed.name}
                </p>
              </div>
              <span className="badge badge-neutral badge-lg">
                FIFA #{topSeed.fifaRank}
              </span>
            </div>
            <div className="mt-5 grid gap-2">
              {topEight.map((team, index) => (
                <div
                  key={team.id}
                  className="border-base-300 flex items-center justify-between rounded-xl border px-3 py-2 text-sm"
                >
                  <span className="font-semibold">
                    {index + 1}. {flagEmoji(team.countryCode)} {team.name}
                  </span>
                  <span className="opacity-60">#{team.fifaRank}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-base-300 border-y">
        <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="border-base-300 bg-base-100 rounded-3xl border p-5"
            >
              <feature.icon className="h-7 w-7" aria-hidden="true" />
              <h2 className="mt-4 text-lg font-black">{feature.title}</h2>
              <p className="mt-2 text-sm opacity-70">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-14">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold tracking-[0.25em] uppercase">
            Tournament formats
          </p>
          <h2 className="mt-3 text-4xl font-black tracking-tight">
            Choose league chaos or knockout drama.
          </h2>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <Link
            href="/simulation/league/division-3"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiRows className="h-9 w-9" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-2xl font-black">Three-Division League</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              51 teams · 411 league matches · 24 playoff/knockout matches
            </p>
            <p className="mt-4 text-sm opacity-75">
              Divisions A–C of 16, 16 and 19 teams play single round robins.
              Positions 1–2 promote automatically, 3–6 playoff for one more
              place, and relegation playoffs decide one additional demotion.
            </p>
          </Link>
          <Link
            href="/simulation/league/division-4"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiRows className="h-9 w-9" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-2xl font-black">Four-Division League</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              51 teams · 300 league matches · 26 playoff/knockout matches
            </p>
            <p className="mt-4 text-sm opacity-75">
              Divisions A–D play single round robins. Lower divisions send two
              teams up automatically and one more through playoffs. The bottom
              two demote automatically, while four more playoff to avoid one
              additional demotion. Division A positions 3–6 playoff for two
              semi-final places beside the top two.
            </p>
          </Link>
          <Link
            href="/simulation/cup"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiTrophy className="h-9 w-9" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-2xl font-black">Championship Cup</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              51 teams · 19 qualifiers · 31 bracket matches
            </p>
            <p className="mt-4 text-sm opacity-75">
              Seeds 1–13 enter the round of 32. Seeds 14–51 play highest versus
              lowest in qualifying, then every tie is a single decisive neutral
              match through the final.
            </p>
          </Link>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-16">
        <div className="border-base-300 bg-base-100 rounded-3xl border p-6">
          <div className="flex items-start gap-4">
            <PiRanking className="mt-1 h-7 w-7 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-black">Ranking provenance</h2>
              <p className="mt-2 max-w-4xl text-sm opacity-75">
                The 45 FIFA members are extracted from the frozen FIFA men’s
                world-ranking snapshot of 18 November 2026. Martinique,
                Guadeloupe, French Guiana, Sint Maarten, Saint Martin and
                Bonaire are CONCACAF members but not FIFA members, so their
                positions are marked as estimates informed by the Concacaf
                Ranking Index rather than official FIFA ranks.
              </p>
            </div>
            <PiRepeat
              className="mt-1 ml-auto h-7 w-7 shrink-0 opacity-40"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
