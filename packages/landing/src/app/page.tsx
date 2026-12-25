import Link from "next/link";
import { AFRICAN_TEAMS, AMERICAN_TEAMS, OCEANIA_TEAMS } from "@/lib/simulation";
import { ASIAN_TEAMS, CONFERENCE_TEAMS } from "@/lib/asian-simulation";
import { ASSOCIATIONS as FIFA_ASSOCIATIONS } from "@/lib/fifa-simulation";
import { OPTA_PARTICIPANTS } from "@/lib/europe-simulation/participants";
import { flagEmoji } from "@/lib/flags";
import {
  PiArrowRight,
  PiBracketsCurly,
  PiGlobe,
  PiGlobeHemisphereEast,
  PiGlobeHemisphereWest,
  PiFlagBanner,
  PiIsland,
  PiRanking,
  PiTrophy,
  PiUsersThree,
} from "react-icons/pi";

const americanTopThree = AMERICAN_TEAMS.slice(0, 3);
const africanTopThree = AFRICAN_TEAMS.slice(0, 3);
const oceaniaTopThree = OCEANIA_TEAMS.slice(0, 3);
const asianTopThree = ASIAN_TEAMS.slice(0, 3);
const fifaTopThree = FIFA_ASSOCIATIONS.slice(0, 3);
const europeTopThree = OPTA_PARTICIPANTS.slice(0, 3);
const americanTopSeed = AMERICAN_TEAMS[0];
const africanTopSeed = AFRICAN_TEAMS[0];
const oceaniaTopSeed = OCEANIA_TEAMS[0];
const asianTopSeed = ASIAN_TEAMS[0];
const fifaTopSeed = FIFA_ASSOCIATIONS[0];

const features = [
  {
    icon: PiBracketsCurly,
    title: "One deterministic engine",
    text: "A unified Rust and WebAssembly engine generates every score from the tournament seed and match id — no hidden randomness.",
  },
  {
    icon: PiGlobe,
    title: "FIFA Open World Cup",
    text: "All 211 FIFA associations in regional preliminaries, a seeded 128-team bracket, Monte Carlo analysis and a federation division pyramid.",
  },
  {
    icon: PiGlobeHemisphereWest,
    title: "American championship",
    text: "51 CONCACAF and CONMEBOL associations across divisional leagues, promotion/relegation playoffs and a seeded 51-team cup.",
  },
  {
    icon: PiFlagBanner,
    title: "CAF championship",
    text: "All 54 CAF associations in a seeded knockout cup and a three-division league with direct three-up/three-down movement.",
  },
  {
    icon: PiIsland,
    title: "OFC championship",
    text: "All 13 OFC member associations in a seeded knockout cup and a one-division round-robin league.",
  },
  {
    icon: PiTrophy,
    title: "European championships",
    text: "Opta-ranked clubs across Swiss, league and cup formats plus all 55 UEFA associations in international cup and divisional-league simulations.",
  },
  {
    icon: PiGlobeHemisphereEast,
    title: "Asian championship",
    text: "ASEAN and East Asia formats plus 47-team AFC conference leagues, divisions and cups.",
  },
  {
    icon: PiUsersThree,
    title: "Browser-local simulations",
    text: "Change seeds, simulate round by round or all at once, import and export tournament JSON, and keep state in browser storage.",
  },
];

const seedRows = [
  {
    label: "Top seeds — World",
    teams: fifaTopThree.map((team) => ({
      key: team.id,
      name: team.name,
      countryCode: team.countryCode,
      rankLabel: `FIFA #${team.fifaRank}`,
      positionLabel: `#${team.fifaRank}`,
    })),
  },
  {
    label: "Top seeds — Americas",
    teams: americanTopThree.map((team) => ({
      key: team.id,
      name: team.name,
      countryCode: team.countryCode,
      rankLabel: `FIFA #${team.fifaRank}`,
      positionLabel: `#${team.fifaRank}`,
    })),
  },
  {
    label: "Top seeds — Africa",
    teams: africanTopThree.map((team) => ({
      key: team.id,
      name: team.name,
      countryCode: team.countryCode,
      rankLabel: `FIFA #${team.fifaRank}`,
      positionLabel: `#${team.fifaRank}`,
    })),
  },
  {
    label: "Top seeds — Oceania",
    teams: oceaniaTopThree.map((team) => ({
      key: team.id,
      name: team.name,
      countryCode: team.countryCode,
      rankLabel: `FIFA #${team.fifaRank}`,
      positionLabel: `#${team.fifaRank}`,
    })),
  },
  {
    label: "Top seeds — Asia",
    teams: asianTopThree.map((team) => ({
      key: team.id,
      name: team.name,
      countryCode: team.countryCode,
      rankLabel: `FIFA #${team.fifaRank}`,
      positionLabel: `#${team.fifaRank}`,
    })),
  },
  {
    label: "Top clubs — Europe",
    teams: europeTopThree.map((club, index) => ({
      key: club.id,
      name: club.name,
      countryCode: undefined,
      rankLabel: `Opta ${club.rating.toFixed(1)}`,
      positionLabel: `#${index + 1}`,
    })),
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-14">
        <div>
          <p className="mb-4 text-sm font-semibold tracking-[0.25em] uppercase">
            6 collections · 34 formats · 1 engine
          </p>
          <h1 className="max-w-4xl text-5xl font-black tracking-tight sm:text-6xl lg:text-7xl">
            Simulate football championships from first whistle to trophy.
          </h1>
          <p className="mt-6 max-w-2xl text-lg opacity-75">
            Run a 211-team FIFA Open World Cup plus American, CAF, OFC, Asian,
            UEFA international and Champions League universes powered by one
            deterministic Rust engine: global brackets, Monte Carlo analysis,
            divisional leagues, promotion and relegation playoffs, conference
            systems, Swiss formats and knockout cups — entirely in your browser.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/simulation" className="btn btn-primary">
              Browse championships <PiArrowRight aria-hidden="true" />
            </Link>
            <Link href="/simulation/fifa" className="btn btn-outline">
              FIFA World Cup <PiGlobe aria-hidden="true" />
            </Link>
            <Link href="/simulation/african" className="btn btn-outline">
              CAF formats <PiFlagBanner aria-hidden="true" />
            </Link>
            <Link href="/simulation/oceania" className="btn btn-outline">
              OFC formats <PiIsland aria-hidden="true" />
            </Link>
            <Link href="/simulation/asian" className="btn btn-outline">
              Asian formats <PiGlobeHemisphereEast aria-hidden="true" />
            </Link>
            <Link href="/simulation/europe" className="btn btn-outline">
              European formats <PiTrophy aria-hidden="true" />
            </Link>
            <Link href="/simulation/american" className="btn btn-outline">
              American formats <PiGlobeHemisphereWest aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="border-base-300 bg-base-100 rounded-3xl border p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            {seedRows.map((section) => (
              <div
                key={section.label}
                className="bg-base-100 border-base-300 rounded-2xl border p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs opacity-70">{section.label}</p>
                    <p className="mt-0.5 truncate text-lg font-black">
                      {flagEmoji(section.teams[0].countryCode)}{" "}
                      {section.teams[0].name}
                    </p>
                  </div>
                  <span className="badge badge-neutral shrink-0">
                    {section.teams[0].rankLabel}
                  </span>
                </div>
                <div className="mt-2 grid gap-1">
                  {section.teams.map((team, index) => (
                    <div
                      key={team.key}
                      className="border-base-300 flex items-center justify-between gap-2 rounded-lg border px-2 py-1 text-xs"
                    >
                      <span className="truncate font-semibold">
                        {index + 1}. {flagEmoji(team.countryCode)} {team.name}
                      </span>
                      <span className="shrink-0 opacity-60">
                        {team.positionLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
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
            Championship collections
          </p>
          <h2 className="mt-3 text-4xl font-black tracking-tight">
            Choose a region, then choose a format.
          </h2>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <Link
            href="/simulation/fifa"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiGlobe className="h-10 w-10" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-3xl font-black">FIFA Open World Cup</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              211 teams · 3 modes · 210-match open bracket
            </p>
            <p className="mt-4 text-sm opacity-75">
              Regional preliminaries, a fixed 128-team seeded bracket, Monte
              Carlo championship odds and an 11-division federation pyramid. Top
              seed: {fifaTopSeed.name}.
            </p>
          </Link>
          <Link
            href="/simulation/american"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiGlobeHemisphereWest className="h-10 w-10" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-3xl font-black">American Championship</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              51 teams · 3 formats · up to 435 matches
            </p>
            <p className="mt-4 text-sm opacity-75">
              Three- and four-division league pyramids with promotion,
              relegation and championship playoffs, plus a 51-team cup with a
              38-team qualifying round. Top seed: {americanTopSeed.name}.
            </p>
          </Link>
          <Link
            href="/simulation/african"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiFlagBanner className="h-10 w-10" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-3xl font-black">CAF Championship</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              54 teams · 2 formats · up to 918 matches per season
            </p>
            <p className="mt-4 text-sm opacity-75">
              A 22-tie qualifying round feeding a seeded 32-team knockout cup,
              plus three 18-team divisions with direct three-up/three-down
              movement across seasons. Top seed: {africanTopSeed.name}.
            </p>
          </Link>
          <Link
            href="/simulation/oceania"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiIsland className="h-10 w-10" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-3xl font-black">OFC Championship</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              13 teams · 2 formats · one-division league
            </p>
            <p className="mt-4 text-sm opacity-75">
              A five-tie qualifying round feeding an eight-team knockout cup,
              plus all 13 OFC member associations in one round-robin division.
              Top seed: {oceaniaTopSeed.name}.
            </p>
          </Link>
          <Link
            href="/simulation/europe"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiTrophy className="h-10 w-10" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-3xl font-black">Europe</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              16–128 clubs + 55 UEFA teams · 8 formats · clubs and
              internationals
            </p>
            <p className="mt-4 text-sm opacity-75">
              Opta-rated European clubs in Swiss, round-robin and cup systems,
              plus all 55 UEFA associations in a seeded international cup and a
              20/20/15 three-division league. Top club:{" "}
              {europeTopThree[0].name}.
            </p>
          </Link>
          <Link
            href="/simulation/asian"
            className="group border-base-300 bg-base-100 hover:border-neutral rounded-3xl border p-6 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <PiGlobeHemisphereEast className="h-10 w-10" aria-hidden="true" />
              <PiArrowRight
                className="h-5 w-5 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-5 text-3xl font-black">Asian Championship</h3>
            <p className="mt-2 text-sm font-semibold opacity-70">
              11–47 teams · 16 formats · ASEAN, East Asia and AFC
            </p>
            <p className="mt-4 text-sm opacity-75">
              Round-robin leagues, tiered formats, single and double elimination
              cups, league-phase cups and multi-division conference
              championships. Top seed: {asianTopSeed.name}; conference set:{" "}
              {CONFERENCE_TEAMS.length} teams.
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
                FIFA national-team championships use the frozen FIFA men’s
                world-ranking snapshot of 18 November 2026. Six CONCACAF members
                that are not FIFA members use explicitly marked estimates
                informed by the Concacaf Ranking Index; Northern Mariana Islands
                is included in the AFC conference set as an unranked lowest
                seed; Tuvalu and Kiribati are explicitly marked estimated OFC
                entries. Champions League club fields are selected from the Opta
                power rankings, with only European top-flight leagues donating
                clubs.
              </p>
            </div>
            <PiTrophy
              className="mt-1 ml-auto h-7 w-7 shrink-0 opacity-40"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
