"use client";

import { useMemo, useState } from "react";
import type { FC, ReactNode } from "react";
import {
  ASSOCIATIONS,
  advanceDivisionalSeason,
  createDivisionalLeague,
  divisionalLeagueConstants,
  divisionalLeagueInfo,
  divisionalMovement,
  exportDivisionalLeagueJson,
  leagueInfo,
  leagueStandings,
  randomSeedString,
  simulateDivisionalMatch,
  simulateDivisionalRound,
  simulateWholeDivision,
  simulateWholeDivisionalLeague,
  validateDivisionalLeague,
} from "@/lib/fifa-simulation";
import type {
  Association,
  DivisionLeague,
  DivisionalLeagueTournament,
  LeagueMatch,
  LeagueRound,
  LeagueStandingRow,
} from "@/lib/fifa-simulation";
import { Flag, cx } from "./shared";

const DEFAULT_SEED = "open-world-divisions-2026";

const downloadText = (filename: string, text: string, type: string): void => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

const pct = (value: number, total: number): string =>
  total === 0 ? "0%" : `${Math.round((value / total) * 100)}%`;

const scoreLabel = (match: LeagueMatch): string =>
  match.firstGoals === undefined || match.secondGoals === undefined
    ? "—"
    : `${match.firstGoals}–${match.secondGoals}`;

const resultFor = (
  match: LeagueMatch,
  teamId: string,
): "W" | "D" | "L" | "—" => {
  if (match.firstGoals === undefined || match.secondGoals === undefined)
    return "—";
  if (match.firstGoals === match.secondGoals) return "D";
  const firstWon = match.firstGoals > match.secondGoals;
  return (match.firstTeamId === teamId && firstWon) ||
    (match.secondTeamId === teamId && !firstWon)
    ? "W"
    : "L";
};

const nextOpenRound = (division: DivisionLeague): number =>
  division.league.rounds.find((round) =>
    round.matches.some((match) => match.firstGoals === undefined),
  )?.number ?? division.league.rounds.length;

const zoneFor = (
  row: LeagueStandingRow,
  divisionId: number,
  divisionCount: number,
  promotionCount: number,
  relegationCount: number,
  teamCount: number,
): "champion" | "promotion" | "relegation" | "none" => {
  if (divisionId === 1 && row.rank === 1) return "champion";
  if (divisionId > 1 && row.rank <= promotionCount) return "promotion";
  if (divisionId < divisionCount && row.rank > teamCount - relegationCount)
    return "relegation";
  return "none";
};

const zoneLabel = (zone: ReturnType<typeof zoneFor>): string => {
  switch (zone) {
    case "champion":
      return "Champion zone";
    case "promotion":
      return "Promotion zone";
    case "relegation":
      return "Relegation zone";
    default:
      return "";
  }
};

const zoneClass = (zone: ReturnType<typeof zoneFor>): string => {
  switch (zone) {
    case "champion":
      return "bg-amber-100/80";
    case "promotion":
      return "bg-green-100/80";
    case "relegation":
      return "bg-red-100/80";
    default:
      return "";
  }
};

const zoneBadgeClass = (zone: ReturnType<typeof zoneFor>): string => {
  switch (zone) {
    case "champion":
      return "border-amber-300 bg-amber-200/70 text-amber-950";
    case "promotion":
      return "border-green-300 bg-green-200/70 text-green-950";
    case "relegation":
      return "border-red-300 bg-red-200/70 text-red-950";
    default:
      return "border-base-300 text-base-content/40";
  }
};

const StatCard: FC<{ label: string; value: ReactNode; detail?: string }> = ({
  label,
  value,
  detail,
}) => (
  <div className="border-base-300 bg-base-100 rounded-xl border p-4">
    <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
      {label}
    </p>
    <p className="m-0 mt-2 text-2xl font-bold tabular-nums">{value}</p>
    {detail ? (
      <p className="text-base-content/55 m-0 mt-1 text-xs">{detail}</p>
    ) : null}
  </div>
);

const movementName = (
  teamId: string,
  teams: Map<string, Association>,
): string => teams.get(teamId)?.name ?? teamId;

const MovementList: FC<{
  title: string;
  teamIds: string[];
  teams: Map<string, Association>;
  empty: string;
}> = ({ title, teamIds, teams, empty }) => (
  <div>
    <h4 className="m-0 text-xs font-semibold tracking-wide uppercase">
      {title}
    </h4>
    {teamIds.length === 0 ? (
      <p className="text-base-content/50 mt-2 mb-0 text-sm">{empty}</p>
    ) : (
      <ol className="m-0 mt-2 list-decimal space-y-1 pl-5 text-sm">
        {teamIds.map((teamId) => (
          <li key={teamId}>{movementName(teamId, teams)}</li>
        ))}
      </ol>
    )}
  </div>
);

interface DivisionTableProps {
  division: DivisionLeague;
  constants: ReturnType<typeof divisionalLeagueConstants>;
  teams: Map<string, Association>;
  selectedTeamId?: string;
  onSelectTeam: (teamId: string) => void;
}

const DivisionTable: FC<DivisionTableProps> = ({
  division,
  constants,
  teams,
  selectedTeamId,
  onSelectTeam,
}) => {
  const rows = useMemo(() => leagueStandings(division.league), [division]);
  return (
    <div className="overflow-x-auto">
      <table className="table-xs table">
        <thead>
          <tr>
            <th>#</th>
            <th>Association</th>
            <th className="text-right">P</th>
            <th className="text-right">W</th>
            <th className="text-right">D</th>
            <th className="text-right">L</th>
            <th className="text-right">GF</th>
            <th className="text-right">GA</th>
            <th className="text-right">GD</th>
            <th className="text-right">Pts</th>
            <th>Zone</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const association = teams.get(row.teamId);
            const zone = zoneFor(
              row,
              division.id,
              constants.divisionCount,
              constants.promotionCount,
              constants.relegationCount,
              division.league.teams.length,
            );
            return (
              <tr
                key={row.teamId}
                className={cx(
                  zoneClass(zone),
                  selectedTeamId === row.teamId &&
                    "outline-base-content/30 outline-1",
                )}
              >
                <td className="tabular-nums">{row.rank}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => onSelectTeam(row.teamId)}
                    className="hover:text-primary flex min-w-44 items-center gap-2 text-left font-medium"
                  >
                    <Flag association={association} />
                    <span className="truncate">{row.teamName}</span>
                    <span className="text-base-content/40 text-[10px] tabular-nums">
                      R{Math.round(row.fifaRank)}
                    </span>
                  </button>
                </td>
                <td className="text-right tabular-nums">{row.played}</td>
                <td className="text-right tabular-nums">{row.won}</td>
                <td className="text-right tabular-nums">{row.drawn}</td>
                <td className="text-right tabular-nums">{row.lost}</td>
                <td className="text-right tabular-nums">{row.goalsFor}</td>
                <td className="text-right tabular-nums">{row.goalsAgainst}</td>
                <td className="text-right tabular-nums">
                  {row.goalDifference}
                </td>
                <td className="text-right font-bold tabular-nums">
                  {row.points}
                </td>
                <td className="text-xs whitespace-nowrap">
                  {zoneLabel(zone) ? (
                    <span
                      className={cx(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                        zoneBadgeClass(zone),
                      )}
                    >
                      {zoneLabel(zone)}
                    </span>
                  ) : (
                    <span className="text-base-content/30">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

interface FixtureListProps {
  division: DivisionLeague;
  round: LeagueRound;
  teams: Map<string, Association>;
  onSimulateMatch: (divisionId: number, matchId: string) => void;
}

const FixtureList: FC<FixtureListProps> = ({
  division,
  round,
  teams,
  onSimulateMatch,
}) => (
  <div className="border-base-300 divide-base-300 divide-y overflow-hidden rounded-xl border">
    {round.matches.map((match) => {
      const first = teams.get(match.firstTeamId);
      const second = teams.get(match.secondTeamId);
      const played =
        match.firstGoals !== undefined && match.secondGoals !== undefined;
      return (
        <div
          key={match.id}
          className="bg-base-100 grid grid-cols-[1fr_auto_1fr_auto] items-center gap-3 px-3 py-2"
        >
          <div className="flex min-w-0 items-center justify-end gap-2 text-right text-sm">
            <span className="truncate font-medium">{first?.name}</span>
            <Flag association={first} />
          </div>
          <div className="bg-base-200 min-w-16 rounded-lg px-2 py-1 text-center font-bold tabular-nums">
            {scoreLabel(match)}
          </div>
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <Flag association={second} />
            <span className="truncate">{second?.name}</span>
          </div>
          {played ? (
            <span className="text-base-content/40 text-xs uppercase">
              Final
            </span>
          ) : (
            <button
              type="button"
              className="btn btn-xs btn-outline rounded-full"
              onClick={() => onSimulateMatch(division.id, match.id)}
            >
              Simulate
            </button>
          )}
        </div>
      );
    })}
    {round.byeTeamId ? (
      <div className="bg-base-200/60 text-base-content/60 px-3 py-2 text-sm">
        Bye: {teams.get(round.byeTeamId)?.name ?? round.byeTeamId}
      </div>
    ) : null}
  </div>
);

const DivisionsView: FC = () => {
  const constants = useMemo(() => divisionalLeagueConstants(), []);
  const [seedInput, setSeedInput] = useState(DEFAULT_SEED);
  const [tournament, setTournament] = useState<DivisionalLeagueTournament>(() =>
    createDivisionalLeague(ASSOCIATIONS, DEFAULT_SEED),
  );
  const [divisionId, setDivisionId] = useState(1);
  const [roundOverride, setRoundOverride] = useState<number | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | undefined>();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const teams = useMemo(
    () => new Map(tournament.teams.map((team) => [team.id, team])),
    [tournament],
  );
  const info = useMemo(() => divisionalLeagueInfo(tournament), [tournament]);
  const valid = useMemo(() => {
    try {
      return validateDivisionalLeague(tournament);
    } catch {
      return false;
    }
  }, [tournament]);
  const movement = useMemo(() => {
    try {
      return divisionalMovement(tournament);
    } catch {
      return [];
    }
  }, [tournament]);
  const division =
    tournament.divisions.find((candidate) => candidate.id === divisionId) ??
    tournament.divisions[0];
  const divisionInfo = useMemo(() => leagueInfo(division.league), [division]);
  const defaultRound = nextOpenRound(division);
  const roundNumber = roundOverride ?? defaultRound;
  const selectedRound =
    division.league.rounds.find((round) => round.number === roundNumber) ??
    division.league.rounds[0];
  const selectedTeam = selectedTeamId ? teams.get(selectedTeamId) : undefined;
  const selectedRow = selectedTeamId
    ? leagueStandings(division.league).find(
        (row) => row.teamId === selectedTeamId,
      )
    : undefined;
  const normalizedSearch = search.trim().toLowerCase();
  const pyramidDivisions = tournament.divisions.map((candidate) => ({
    division: candidate,
    standings: leagueStandings(candidate.league),
    info: leagueInfo(candidate.league),
  }));
  const filteredRows = normalizedSearch
    ? leagueStandings(division.league).filter((row) =>
        row.teamName.toLowerCase().includes(normalizedSearch),
      )
    : [];

  const run = (action: () => DivisionalLeagueTournament): void => {
    try {
      setError(null);
      const next = action();
      validateDivisionalLeague(next);
      setTournament(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  const resetTournament = (seed = seedInput): void => {
    setError(null);
    setTournament(createDivisionalLeague(ASSOCIATIONS, seed));
    setDivisionId(1);
    setRoundOverride(null);
    setSelectedTeamId(undefined);
  };

  const simulateMatch = (targetDivisionId: number, matchId: string): void =>
    run(() =>
      simulateDivisionalMatch(
        tournament,
        targetDivisionId,
        matchId,
        constants.defaultVariance,
      ),
    );

  const simulateNextDivisionRound = (targetDivisionId: number): void => {
    const target = tournament.divisions.find(
      (candidate) => candidate.id === targetDivisionId,
    );
    if (!target) return;
    const round = nextOpenRound(target);
    if (leagueInfo(target.league).complete) return;
    run(() =>
      simulateDivisionalRound(
        tournament,
        targetDivisionId,
        round,
        constants.defaultVariance,
      ),
    );
  };

  const simulateNextRoundEverywhere = (): void => {
    try {
      setError(null);
      let next = tournament;
      for (const candidate of tournament.divisions) {
        if (leagueInfo(candidate.league).complete) continue;
        next = simulateDivisionalRound(
          next,
          candidate.id,
          nextOpenRound(candidate),
          constants.defaultVariance,
        );
      }
      validateDivisionalLeague(next);
      setTournament(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  const simulateSeason = (): void =>
    run(() =>
      simulateWholeDivisionalLeague(tournament, constants.defaultVariance),
    );

  const selectedMovement = movement.find(
    (candidate) => candidate.divisionId === division.id,
  );

  return (
    <main className="bg-base-200/45 min-h-screen">
      <section className="border-base-300 bg-base-100 border-b">
        <div className="mx-auto w-full max-w-7xl px-5 py-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
                Federation league simulation
              </p>
              <h1 className="m-0 mt-2 max-w-3xl text-4xl font-bold tracking-tight text-balance">
                211 federations. 11 divisions. One pyramid.
              </h1>
              <p className="text-base-content/60 mt-3 mb-0 max-w-3xl text-sm leading-6">
                Season one is seeded strictly by FIFA ranking: divisions 1–10
                contain twenty teams each and division 11 contains eleven.
                Positions 1–3 move up where possible; the bottom three move down
                where possible. Every division plays a double round-robin of
                neutral, draw-capable matches that remain deterministic for the
                selected seed.
              </p>
            </div>
            <div className="border-base-300 bg-base-200/60 rounded-xl border p-4 text-sm">
              <p className="m-0 font-bold">Movement rule</p>
              <p className="text-base-content/60 mt-1 mb-0 max-w-xs leading-6">
                Balanced 3-up/3-down movement exchanges the same number of teams
                at every boundary, so the 20×10 + 11 division sizes stay stable.
                All 211 teams remain in exactly one division.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl space-y-6 px-5 py-6">
        {error ? (
          <div className="alert alert-error rounded-xl text-sm">
            <span>{error}</span>
          </div>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            label="Season"
            value={info.season}
            detail={tournament.name}
          />
          <StatCard
            label="Divisions"
            value={info.divisionCount}
            detail={tournament.divisions
              .map((candidate) => candidate.league.teams.length)
              .join(" / ")}
          />
          <StatCard
            label="Matches"
            value={`${info.playedCount}/${info.matchCount}`}
            detail={`${pct(info.playedCount, info.matchCount)} complete`}
          />
          <StatCard
            label="Complete divisions"
            value={`${info.completedDivisions}/${info.divisionCount}`}
            detail={info.complete ? "Season complete" : "Season in progress"}
          />
          <StatCard
            label="World champion"
            value={
              info.championTeamId
                ? movementName(info.championTeamId, teams)
                : "Undecided"
            }
            detail={valid ? "Validated pyramid" : "Validation failed"}
          />
        </section>

        <section className="border-base-300 bg-base-100 rounded-xl border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="input input-bordered input-sm flex w-72 items-center gap-2">
              <span className="text-base-content/45 text-xs font-semibold uppercase">
                Seed
              </span>
              <input
                value={seedInput}
                onChange={(event) => setSeedInput(event.target.value)}
                className="grow"
                aria-label="Tournament random seed"
              />
            </label>
            <button
              type="button"
              className="btn btn-sm btn-outline rounded-full"
              onClick={() => resetTournament()}
            >
              Apply seed & reset
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline rounded-full"
              onClick={() => {
                const seed = randomSeedString();
                setSeedInput(seed);
                resetTournament(seed);
              }}
            >
              Randomise
            </button>
            <span className="border-base-300 mx-1 hidden h-6 border-l md:block" />
            <button
              type="button"
              className="btn btn-sm btn-neutral rounded-full"
              disabled={info.complete}
              onClick={simulateNextRoundEverywhere}
            >
              Simulate next round in every division
            </button>
            <button
              type="button"
              className="btn btn-sm btn-neutral rounded-full"
              disabled={info.complete}
              onClick={simulateSeason}
            >
              Simulate whole season
            </button>
            <button
              type="button"
              className="btn btn-sm btn-neutral rounded-full"
              disabled={!info.complete}
              onClick={() => run(() => advanceDivisionalSeason(tournament))}
            >
              Start season {tournament.season + 1}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline ml-auto rounded-full"
              onClick={() =>
                downloadText(
                  `fifa-divisions-season-${tournament.season}.json`,
                  exportDivisionalLeagueJson(tournament),
                  "application/json",
                )
              }
            >
              Export JSON
            </button>
          </div>
          <progress
            className="progress progress-neutral mt-4 h-2 w-full"
            value={info.playedCount}
            max={info.matchCount}
          />
        </section>

        <section className="border-base-300 bg-base-100 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="m-0 text-xl font-bold">League pyramid</h2>
              <p className="text-base-content/55 mt-1 mb-0 text-sm">
                Select a division to inspect its table, fixtures, movement
                places, and team record.
              </p>
            </div>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find association in selected division"
              className="input input-bordered input-sm w-72"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-1">
            {tournament.divisions.map((candidate) => {
              const candidateInfo = leagueInfo(candidate.league);
              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => {
                    setDivisionId(candidate.id);
                    setRoundOverride(null);
                    setSelectedTeamId(undefined);
                  }}
                  className={cx(
                    "btn btn-sm rounded-full",
                    candidate.id === division.id
                      ? "btn-neutral"
                      : "btn-outline",
                  )}
                >
                  D{candidate.id}
                  <span className="text-[10px] opacity-70">
                    {candidateInfo.playedCount}/{candidateInfo.matchCount}
                  </span>
                </button>
              );
            })}
          </div>
          {normalizedSearch ? (
            <div className="border-base-300 bg-base-200/50 mt-4 rounded-xl border p-3">
              <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
                Search results in division {division.id}
              </p>
              {filteredRows.length === 0 ? (
                <p className="text-base-content/60 mt-2 mb-0 text-sm">
                  No matching association plays in this division.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {filteredRows.map((row) => (
                    <button
                      key={row.teamId}
                      type="button"
                      className="btn btn-xs btn-outline rounded-full"
                      onClick={() => setSelectedTeamId(row.teamId)}
                    >
                      #{row.rank} {row.teamName}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </section>

        <section className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.8fr)]">
          <div className="space-y-5">
            <div className="border-base-300 bg-base-100 rounded-xl border">
              <div className="border-base-300 flex flex-wrap items-center justify-between gap-3 border-b p-4">
                <div>
                  <h2 className="m-0 text-xl font-bold">{division.label}</h2>
                  <p className="text-base-content/55 mt-1 mb-0 text-sm">
                    {divisionInfo.teamCount} teams · {divisionInfo.roundCount}{" "}
                    rounds · {divisionInfo.playedCount}/
                    {divisionInfo.matchCount} matches
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline rounded-full"
                    disabled={divisionInfo.complete}
                    onClick={() => simulateNextDivisionRound(division.id)}
                  >
                    Simulate next round
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-neutral rounded-full"
                    disabled={divisionInfo.complete}
                    onClick={() =>
                      run(() =>
                        simulateWholeDivision(
                          tournament,
                          division.id,
                          constants.defaultVariance,
                        ),
                      )
                    }
                  >
                    Simulate division
                  </button>
                </div>
              </div>
              <DivisionTable
                division={division}
                constants={constants}
                teams={teams}
                selectedTeamId={selectedTeamId}
                onSelectTeam={setSelectedTeamId}
              />
              <p className="border-base-300 text-base-content/50 m-0 border-t px-4 py-2 text-xs">
                Tie-breakers: points, goal difference, goals for, wins, then
                frozen FIFA rank.
              </p>
            </div>

            <div className="border-base-300 bg-base-100 rounded-xl border p-4">
              <h3 className="m-0 text-lg font-bold">Movement projection</h3>
              {selectedMovement ? (
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <MovementList
                    title="Promoted"
                    teamIds={selectedMovement.promotedTeamIds}
                    teams={teams}
                    empty={
                      division.id === 1
                        ? "Division 1 has no higher division."
                        : "Complete the division to determine promotion."
                    }
                  />
                  <MovementList
                    title="Relegated"
                    teamIds={selectedMovement.relegatedTeamIds}
                    teams={teams}
                    empty={
                      division.id === constants.divisionCount
                        ? "The bottom division cannot relegate downward."
                        : "Complete the division to determine relegation."
                    }
                  />
                  <MovementList
                    title="Champion"
                    teamIds={
                      selectedMovement.championTeamId
                        ? [selectedMovement.championTeamId]
                        : []
                    }
                    teams={teams}
                    empty="Complete the division to crown a champion."
                  />
                </div>
              ) : null}
            </div>
          </div>

          <aside className="space-y-5">
            <div className="border-base-300 bg-base-100 rounded-xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="m-0 text-lg font-bold">Fixtures</h3>
                  <p className="text-base-content/55 mt-1 mb-0 text-sm">
                    Round {selectedRound.number} of {divisionInfo.roundCount}
                  </p>
                </div>
                <select
                  value={selectedRound.number}
                  onChange={(event) =>
                    setRoundOverride(Number(event.target.value))
                  }
                  className="select select-bordered select-sm"
                  aria-label="Select round"
                >
                  {division.league.rounds.map((round) => (
                    <option key={round.number} value={round.number}>
                      Round {round.number}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-4">
                <FixtureList
                  division={division}
                  round={selectedRound}
                  teams={teams}
                  onSimulateMatch={simulateMatch}
                />
              </div>
            </div>

            <div className="border-base-300 bg-base-100 rounded-xl border p-4">
              <h3 className="m-0 text-lg font-bold">Team detail</h3>
              {selectedTeam && selectedRow ? (
                <div className="mt-4">
                  <div className="flex items-center gap-3">
                    <Flag association={selectedTeam} size="md" />
                    <div className="min-w-0">
                      <p className="m-0 truncate text-lg font-bold">
                        {selectedTeam.name}
                      </p>
                      <p className="text-base-content/55 m-0 text-xs">
                        FIFA rank {Math.round(selectedTeam.fifaRank)} ·{" "}
                        {selectedTeam.confederation}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                    {(
                      [
                        ["Rank", selectedRow.rank],
                        ["Points", selectedRow.points],
                        ["GD", selectedRow.goalDifference],
                        ["Played", selectedRow.played],
                      ] as const
                    ).map(([label, value]) => (
                      <div key={label} className="bg-base-200 rounded-lg p-2">
                        <p className="text-base-content/50 m-0 text-[10px] uppercase">
                          {label}
                        </p>
                        <p className="m-0 font-bold tabular-nums">{value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 max-h-72 overflow-y-auto">
                    <table className="table-xs table">
                      <thead>
                        <tr>
                          <th>R</th>
                          <th>Opponent</th>
                          <th>Score</th>
                          <th>Res</th>
                        </tr>
                      </thead>
                      <tbody>
                        {division.league.rounds.flatMap((round) =>
                          round.matches
                            .filter(
                              (match) =>
                                match.firstTeamId === selectedTeam.id ||
                                match.secondTeamId === selectedTeam.id,
                            )
                            .map((match) => {
                              const opponentId =
                                match.firstTeamId === selectedTeam.id
                                  ? match.secondTeamId
                                  : match.firstTeamId;
                              const opponent = teams.get(opponentId);
                              return (
                                <tr key={match.id}>
                                  <td className="tabular-nums">
                                    {round.number}
                                  </td>
                                  <td>
                                    <span className="flex items-center gap-2">
                                      <Flag association={opponent} />
                                      <span className="truncate">
                                        {opponent?.name ?? opponentId}
                                      </span>
                                    </span>
                                  </td>
                                  <td className="tabular-nums">
                                    {scoreLabel(match)}
                                  </td>
                                  <td className="font-bold">
                                    {resultFor(match, selectedTeam.id)}
                                  </td>
                                </tr>
                              );
                            }),
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-base-content/55 mt-3 mb-0 text-sm">
                  Select an association in the table to inspect its fixtures,
                  results, rank, points, and goal difference.
                </p>
              )}
            </div>
          </aside>
        </section>

        <section className="border-base-300 bg-base-100 rounded-xl border p-4">
          <h2 className="m-0 text-xl font-bold">Pyramid overview</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {pyramidDivisions.map(
              ({ division: candidate, standings, info: candidateInfo }) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => {
                    setDivisionId(candidate.id);
                    setRoundOverride(null);
                  }}
                  className={cx(
                    "border-base-300 bg-base-100 hover:border-neutral rounded-xl border p-4 text-left transition-colors",
                    candidate.id === division.id && "border-neutral shadow-sm",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="m-0 text-sm font-bold">{candidate.label}</h3>
                    <span className="text-base-content/50 text-xs tabular-nums">
                      {candidate.league.teams.length} teams
                    </span>
                  </div>
                  <progress
                    className="progress progress-neutral mt-3 h-1.5 w-full"
                    value={candidateInfo.playedCount}
                    max={candidateInfo.matchCount}
                  />
                  <div className="mt-3 space-y-1 text-xs">
                    {standings.slice(0, 3).map((row) => (
                      <div
                        key={row.teamId}
                        className="flex justify-between gap-2"
                      >
                        <span className="truncate">
                          {row.rank}. {row.teamName}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {row.points}
                        </span>
                      </div>
                    ))}
                  </div>
                </button>
              ),
            )}
          </div>
        </section>
      </div>
    </main>
  );
};

export default DivisionsView;
