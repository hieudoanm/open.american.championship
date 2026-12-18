"use client";

import {
  leagueInfo,
  leagueStandings,
  type LeagueTournament,
} from "@open.american.championship/simulation";
import { useState } from "react";
import { flagEmoji } from "@/lib/flags";
import { rankingLabel } from "@/lib/rankings";
import { TeamLabel } from "./TeamLabel";

type LeaguePanelTab = "standings" | "fixtures" | "teams";

interface LeaguePanelProps {
  league: LeagueTournament;
  onSimulateMatch: (roundIndex: number, matchIndex: number) => void;
  showStats?: boolean;
  showTabs?: boolean;
  showRoundSelector?: boolean;
  teamBadges?: Record<string, string>;
  teamGroups?: { id: string; label: string; teamIds: string[] }[];
  standingsPreviewCount?: number;
  teamTints?: Partial<
    Record<string, "success" | "error" | "warning" | "purple">
  >;
  teamNameOverrides?: Record<string, string>;
  tab?: LeaguePanelTab;
  onTabChange?: (tab: LeaguePanelTab) => void;
  roundIndex?: number;
  onRoundIndexChange?: (roundIndex: number) => void;
}

export default function LeaguePanel({
  league,
  onSimulateMatch,
  showStats = true,
  showTabs = true,
  showRoundSelector = true,
  teamBadges,
  teamGroups,
  standingsPreviewCount,
  teamTints,
  teamNameOverrides,
  tab: controlledTab,
  onTabChange,
  roundIndex: controlledRoundIndex,
  onRoundIndexChange,
}: LeaguePanelProps) {
  const [internalRoundIndex, setInternalRoundIndex] = useState(0);
  const [internalTab, setInternalTab] = useState<LeaguePanelTab>("standings");
  const [showFullStandings, setShowFullStandings] = useState(false);
  const tab = controlledTab ?? internalTab;
  const roundIndex = controlledRoundIndex ?? internalRoundIndex;
  const selectTab = (nextTab: LeaguePanelTab): void => {
    if (onTabChange) onTabChange(nextTab);
    else setInternalTab(nextTab);
  };
  const selectRound = (nextRoundIndex: number): void => {
    if (onRoundIndexChange) onRoundIndexChange(nextRoundIndex);
    else setInternalRoundIndex(nextRoundIndex);
  };

  const info = leagueInfo(league);
  const standings = leagueStandings(league);
  const visibleStandings =
    standingsPreviewCount && !showFullStandings
      ? standings.slice(0, standingsPreviewCount)
      : standings;
  const teamsById = new Map(league.teams.map((team) => [team.id, team]));
  const displayName = (teamId: string | undefined, fallback?: string) =>
    (teamId && teamNameOverrides?.[teamId]) || fallback || "TBD";
  const selectedRound =
    league.rounds[Math.min(roundIndex, league.rounds.length - 1)];
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;

  const renderFixtureCard = (
    match: LeagueTournament["rounds"][number]["matches"][number],
    matchIndex: number,
  ) => {
    const first = teamsById.get(match.firstTeamId);
    const second = teamsById.get(match.secondTeamId);
    const played = match.firstGoals !== null;
    return (
      <article
        key={match.id}
        className="border-base-300 bg-base-100 rounded-2xl border p-4"
      >
        {teamBadges?.[match.firstTeamId] && !teamGroups && (
          <div className="mb-2 text-xs font-semibold">
            Group {teamBadges[match.firstTeamId]}
          </div>
        )}
        <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto]">
          <div className="truncate sm:text-right">
            <strong>
              <TeamLabel
                team={first}
                name={displayName(match.firstTeamId, first?.name)}
              />
            </strong>
          </div>
          <div className="bg-primary text-primary-content min-w-20 rounded-xl px-4 py-2 text-center text-xl font-black">
            {played ? `${match.firstGoals}–${match.secondGoals}` : "vs"}
          </div>
          <div className="truncate">
            <strong>
              <TeamLabel
                team={second}
                name={displayName(match.secondTeamId, second?.name)}
              />
            </strong>
          </div>
          {!played ? (
            <button
              type="button"
              className="btn btn-xs"
              onClick={() =>
                onSimulateMatch(selectedRound.number - 1, matchIndex)
              }
            >
              Simulate
            </button>
          ) : (
            <span className="text-xs">
              xG {match.expectedGoalsFirst?.toFixed(2)}–
              {match.expectedGoalsSecond?.toFixed(2)}
            </span>
          )}
        </div>
      </article>
    );
  };

  const renderTeamsTable = (
    entries: { team: (typeof league.teams)[number]; index: number }[],
  ) => (
    <section className="border-base-300 mt-3 overflow-x-auto rounded-2xl border">
      <table className="table-sm table">
        <thead>
          <tr>
            <th>#</th>
            <th>Team</th>
            <th>Code</th>
            <th>FIFA</th>
            <th>Pts</th>
            <th>Rated</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(({ team, index }) => (
            <tr key={team.id}>
              <td>{index + 1}</td>
              <td>
                <div className="flex items-center gap-2 font-semibold">
                  <span className="truncate">
                    {flagEmoji(team.countryCode)}{" "}
                    {displayName(team.id, team.name)}
                  </span>
                  {teamBadges?.[team.id] && (
                    <span className="badge badge-ghost badge-xs">
                      Group {teamBadges[team.id]}
                    </span>
                  )}
                </div>
              </td>
              <td>{team.countryCode}</td>
              <td>{rankingLabel(team.fifaRank, team.rankingType)}</td>
              <td>{team.totalPoints.toFixed(1)}</td>
              <td>{team.ratedMatches}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );

  const selectedFixtures = selectedRound.matches.map((match, matchIndex) => ({
    match,
    matchIndex,
  }));
  const groupedFixtures = teamGroups?.map((group) => ({
    ...group,
    fixtures: selectedFixtures.filter(({ match }) =>
      group.teamIds.includes(match.firstTeamId),
    ),
  }));

  return (
    <>
      {showStats && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Matches</span>
            <strong className="block text-2xl">
              {info.matchesPlayed}/{info.matchesTotal}
            </strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Rounds</span>
            <strong className="block text-2xl">{info.roundsTotal}</strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Format</span>
            <strong className="block text-2xl">Round robin</strong>
          </div>
          <div className="bg-primary text-primary-content rounded-2xl p-4">
            <span className="text-xs">Champion</span>
            <strong className="block truncate text-2xl">
              {champion ?? "Undecided"}
            </strong>
          </div>
        </div>
      )}

      {showTabs && (
        <div className="tabs tabs-boxed border-base-300 bg-base-100 mt-6 w-fit rounded-full border p-1">
          {(["standings", "fixtures", "teams"] as const).map((name) => (
            <button
              key={name}
              type="button"
              className={`tab rounded-full ${tab === name ? "tab-active" : ""}`}
              onClick={() => selectTab(name)}
            >
              {name[0].toUpperCase() + name.slice(1)}
            </button>
          ))}
        </div>
      )}

      {tab === "standings" && (
        <section className="border-base-300 mt-4 overflow-x-auto rounded-2xl border">
          <table className="table-sm table">
            <thead>
              <tr>
                <th>#</th>
                <th>Team</th>
                <th>P</th>
                <th>W/D/L</th>
                <th>GF</th>
                <th>GA</th>
                <th>GD</th>
                <th>Pts</th>
              </tr>
            </thead>
            <tbody>
              {visibleStandings.map((row) => {
                const championRow = row.rank === 1 && info.complete;
                const tint = championRow
                  ? "bg-green-100"
                  : teamTints?.[row.teamId] === "success"
                    ? "bg-green-100"
                    : teamTints?.[row.teamId] === "warning"
                      ? "bg-yellow-100"
                      : teamTints?.[row.teamId] === "error"
                        ? "bg-red-100"
                        : teamTints?.[row.teamId] === "purple"
                          ? "bg-purple-100"
                          : "";
                return (
                  <tr
                    key={row.teamId}
                    className={`${tint} ${championRow ? "font-bold" : ""}`}
                  >
                    <td>{row.rank}</td>
                    <td>
                      <div className="flex items-center gap-2 font-semibold">
                        <span className="truncate">
                          {flagEmoji(row.countryCode)}{" "}
                          {displayName(row.teamId, row.teamName)}
                        </span>
                        {teamBadges?.[row.teamId] && (
                          <span className="badge badge-ghost badge-xs">
                            Group {teamBadges[row.teamId]}
                          </span>
                        )}
                      </div>
                      <div className="text-xs">
                        {rankingLabel(row.fifaRank, row.rankingType)}
                      </div>
                    </td>
                    <td>{row.played}</td>
                    <td>
                      <span className="text-green-600">{row.won}</span>/
                      <span>{row.drawn}</span>/
                      <span className="text-red-600">{row.lost}</span>
                    </td>
                    <td>{row.goalsFor}</td>
                    <td>{row.goalsAgainst}</td>
                    <td>{row.goalDifference}</td>
                    <td className="font-black">{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {standingsPreviewCount &&
            standings.length > standingsPreviewCount && (
              <div className="border-base-300 flex justify-center border-t p-2">
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setShowFullStandings((current) => !current)}
                >
                  {showFullStandings
                    ? `Hide full table — top ${standingsPreviewCount} only`
                    : "Show full table"}
                </button>
              </div>
            )}
        </section>
      )}

      {tab === "fixtures" && (
        <section
          className={`mt-4 grid gap-4 ${showRoundSelector ? "lg:grid-cols-[220px_1fr]" : ""}`}
        >
          {showRoundSelector && (
            <aside className="border-base-300 h-fit rounded-2xl border p-3">
              <div className="grid grid-cols-1 gap-2">
                {league.rounds.map((round, index) => (
                  <button
                    key={round.number}
                    type="button"
                    className={`btn btn-sm ${index === roundIndex ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => selectRound(index)}
                  >
                    R{round.number}
                  </button>
                ))}
              </div>
            </aside>
          )}
          <div className="grid gap-3">
            <div className="border-base-300 bg-base-100 rounded-2xl border p-4 text-sm">
              Round {selectedRound.number} bye:{" "}
              <strong>
                {selectedRound.byeTeamId
                  ? teamsById.get(selectedRound.byeTeamId)?.name
                  : "None"}
              </strong>
            </div>
            {groupedFixtures?.length ? (
              <div className="grid items-start gap-4 xl:grid-cols-2">
                {groupedFixtures.map((group) => (
                  <section key={group.id}>
                    <h3 className="text-lg font-black">{group.label}</h3>
                    <div className="mt-3 grid gap-3">
                      {group.fixtures.map(({ match, matchIndex }) =>
                        renderFixtureCard(match, matchIndex),
                      )}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              selectedFixtures.map(({ match, matchIndex }) =>
                renderFixtureCard(match, matchIndex),
              )
            )}
          </div>
        </section>
      )}

      {tab === "teams" &&
        (teamGroups ? (
          <div className="mt-4 grid items-start gap-6 xl:grid-cols-2">
            {teamGroups.map((group) => {
              const entries = group.teamIds
                .map((teamId) => teamsById.get(teamId))
                .filter((team): team is NonNullable<typeof team> =>
                  Boolean(team),
                )
                .map((team) => ({
                  team,
                  index: league.teams.findIndex(
                    (entry) => entry.id === team.id,
                  ),
                }));
              return (
                <section key={group.id}>
                  <h3 className="text-xl font-black">{group.label}</h3>
                  <p className="mt-1 text-sm">{entries.length} teams</p>
                  {renderTeamsTable(entries)}
                </section>
              );
            })}
          </div>
        ) : (
          renderTeamsTable(league.teams.map((team, index) => ({ team, index })))
        ))}
    </>
  );
}
