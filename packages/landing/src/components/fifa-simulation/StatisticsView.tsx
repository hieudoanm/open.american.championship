import type { FC } from "react";
import { Flag } from "./shared";
import { ROUND_LABELS } from "@/lib/fifa-simulation";
import type {
  Association,
  Tournament,
  TournamentStatistics,
} from "@/lib/fifa-simulation";

interface StatisticsViewProps {
  tournament: Tournament;
  associations: Map<string, Association>;
  statistics: TournamentStatistics;
}

const Stat: FC<{ label: string; value: string | number }> = ({
  label,
  value,
}) => (
  <div className="border-base-300 bg-base-100 rounded-xl border p-4">
    <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
      {label}
    </p>
    <p className="m-0 mt-2 text-2xl font-bold tabular-nums">{value}</p>
  </div>
);

const StatisticsView: FC<StatisticsViewProps> = ({
  tournament,
  associations,
  statistics,
}) => {
  const teamName = (entryId: string) => {
    const entry = tournament.entries[entryId];
    return entry
      ? (associations.get(entry.associationId)?.name ?? entryId)
      : entryId;
  };
  const teamAssociation = (entryId: string) => {
    const entry = tournament.entries[entryId];
    return entry ? associations.get(entry.associationId) : undefined;
  };
  const topScorers = statistics.goalsByEntry.slice(0, 8);
  const successfulConfederation = Object.entries(
    statistics.confederationWins,
  ).sort((a, b) => b[1] - a[1])[0];

  return (
    <section className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Average goals"
          value={statistics.averageGoalsPerMatch.toFixed(2)}
        />
        <Stat
          label="Home wins"
          value={`${statistics.homeWins} vs ${statistics.awayWins}`}
        />
        <Stat label="Penalty shootouts" value={statistics.penaltyShootouts} />
        <Stat label="Extra-time matches" value={statistics.extraTimeMatches} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="border-base-300 bg-base-100 rounded-xl border p-5">
          <h2 className="m-0 text-xl font-bold">Biggest upsets</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="table-sm table">
              <thead>
                <tr>
                  <th>Winner</th>
                  <th>Beaten</th>
                  <th>Round</th>
                  <th>Gap</th>
                </tr>
              </thead>
              <tbody>
                {statistics.upsets.slice(0, 10).map((upset) => {
                  const winner = teamAssociation(upset.winnerEntryId);
                  const loser = teamAssociation(upset.loserEntryId);
                  return (
                    <tr key={upset.matchId}>
                      <td>
                        <span className="inline-flex items-center gap-2">
                          <Flag association={winner} />
                          {teamName(upset.winnerEntryId)}
                        </span>
                      </td>
                      <td>
                        <span className="inline-flex items-center gap-2">
                          <Flag association={loser} />
                          {teamName(upset.loserEntryId)}
                        </span>
                      </td>
                      <td>{ROUND_LABELS[upset.round]}</td>
                      <td className="font-bold tabular-nums">
                        +{upset.rankingGap}
                      </td>
                    </tr>
                  );
                })}
                {!statistics.upsets.length ? (
                  <tr>
                    <td colSpan={4} className="text-base-content/50">
                      No upsets yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
        <section className="border-base-300 bg-base-100 rounded-xl border p-5">
          <h2 className="m-0 text-xl font-bold">Most goals scored</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="table-sm table">
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Scored</th>
                  <th>Conceded</th>
                  <th>W–L</th>
                </tr>
              </thead>
              <tbody>
                {topScorers.map((row) => {
                  const association = teamAssociation(row.entryId);
                  return (
                    <tr key={row.entryId}>
                      <td>
                        <span className="inline-flex items-center gap-2">
                          <Flag association={association} />
                          {teamName(row.entryId)}
                        </span>
                      </td>
                      <td className="font-bold tabular-nums">{row.scored}</td>
                      <td className="tabular-nums">{row.conceded}</td>
                      <td className="tabular-nums">
                        {row.wins}–{row.losses}
                      </td>
                    </tr>
                  );
                })}
                {!topScorers.length ? (
                  <tr>
                    <td colSpan={4} className="text-base-content/50">
                      No goals yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="border-base-300 bg-base-100 rounded-xl border p-5">
          <h2 className="m-0 text-xl font-bold">Seed survival</h2>
          <dl className="m-0 mt-4 space-y-3">
            {[
              ["Top 10 seeds", statistics.seedSurvival.top10, 10],
              ["Top 20 seeds", statistics.seedSurvival.top20, 20],
              ["Top 50 seeds", statistics.seedSurvival.top50, 50],
            ].map(([label, value, total]) => (
              <div
                key={label}
                className="flex items-center justify-between text-sm"
              >
                <dt className="text-base-content/60">{label}</dt>
                <dd className="m-0 font-bold tabular-nums">
                  {value}/{total}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="border-base-300 bg-base-100 rounded-xl border p-5">
          <h2 className="m-0 text-xl font-bold">Confederations</h2>
          <p className="text-base-content/55 mt-3 text-sm">Most match wins</p>
          <p className="m-0 mt-1 text-3xl font-bold">
            {successfulConfederation?.[0] ?? "—"}
          </p>
          <div className="mt-4 space-y-2">
            {Object.entries(statistics.confederationWins)
              .sort((a, b) => b[1] - a[1])
              .map(([name, wins]) => (
                <div key={name} className="flex justify-between text-sm">
                  <span>{name}</span>
                  <span className="font-bold tabular-nums">{wins}</span>
                </div>
              ))}
          </div>
        </section>
        <section className="border-base-300 bg-base-100 rounded-xl border p-5">
          <h2 className="m-0 text-xl font-bold">Biggest wins</h2>
          <div className="mt-4 space-y-2">
            {statistics.biggestWins.slice(0, 5).map((win) => (
              <div
                key={win.matchId}
                className="flex justify-between gap-3 text-sm"
              >
                <span className="min-w-0 truncate">
                  {teamName(win.winnerEntryId)}
                </span>
                <span className="shrink-0 font-bold tabular-nums">
                  {win.score}
                </span>
              </div>
            ))}
            {!statistics.biggestWins.length ? (
              <p className="text-base-content/50 m-0 text-sm">
                No completed matches yet.
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </section>
  );
};

export default StatisticsView;
