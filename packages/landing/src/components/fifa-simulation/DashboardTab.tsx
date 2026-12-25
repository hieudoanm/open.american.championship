import type { FC } from "react";
import { PiArrowRight, PiTrophy } from "react-icons/pi";
import MatchCard from "./MatchCard";
import { Flag } from "./shared";
import { ROUND_LABELS, ROUND_SEQUENCE } from "@/lib/fifa-simulation";
import type {
  Association,
  Tournament,
  TournamentStatistics,
} from "@/lib/fifa-simulation";

interface DashboardTabProps {
  tournament: Tournament;
  associations: Map<string, Association>;
  statistics: TournamentStatistics;
  onSimulateRound: () => void;
  onSelectMatch: (matchId: string) => void;
  onSelectTeam: (associationId: string) => void;
}

const Metric: FC<{
  label: string;
  value: string | number;
  detail?: string;
}> = ({ label, value, detail }) => (
  <div className="border-base-300 bg-base-100 rounded-xl border p-4">
    <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
      {label}
    </p>
    <p className="m-0 mt-2 text-3xl font-bold tabular-nums">{value}</p>
    {detail ? (
      <p className="text-base-content/50 m-0 mt-1 text-xs">{detail}</p>
    ) : null}
  </div>
);

const DashboardTab: FC<DashboardTabProps> = ({
  tournament,
  associations,
  statistics,
  onSimulateRound,
  onSelectMatch,
  onSelectTeam,
}) => {
  const completed = Object.values(tournament.matches).filter(
    (match) => match.status === "COMPLETED",
  );
  const remaining = 210 - completed.length;
  const eliminated = Object.values(tournament.entries).filter(
    (entry) => entry.status === "ELIMINATED",
  ).length;
  const championEntry = tournament.championEntryId
    ? tournament.entries[tournament.championEntryId]
    : undefined;
  const champion = championEntry
    ? associations.get(championEntry.associationId)
    : undefined;
  const upcoming = tournament.rounds[tournament.currentRound]
    .map((id) => tournament.matches[id])
    .filter(
      (match) =>
        match.status !== "COMPLETED" && match.homeEntryId && match.awayEntryId,
    )
    .slice(0, 4);
  const recent = completed.slice(-4).reverse();
  const biggestUpset = statistics.upsets[0];
  const upsetWinner = biggestUpset
    ? associations.get(
        tournament.entries[biggestUpset.winnerEntryId].associationId,
      )
    : undefined;
  const upsetLoser = biggestUpset
    ? associations.get(
        tournament.entries[biggestUpset.loserEntryId].associationId,
      )
    : undefined;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-8">
        <Metric
          label="Associations"
          value={211}
          detail="Every FIFA member enters"
        />
        <Metric
          label="Completed"
          value={`${completed.length}/210`}
          detail={`${remaining} matches remaining`}
        />
        <Metric
          label="Eliminated"
          value={eliminated}
          detail="210 teams will be eliminated"
        />
        <Metric
          label="Current stage"
          value={
            tournament.status === "COMPLETED"
              ? "Final"
              : ROUND_LABELS[tournament.currentRound]
          }
          detail={`${tournament.edition} · seed ${tournament.randomSeed}`}
        />
        <Metric
          label="Total goals"
          value={statistics.totalGoals}
          detail={`${statistics.averageGoalsPerMatch.toFixed(2)} per match`}
        />
        <Metric
          label="Home wins"
          value={statistics.homeWins}
          detail={`${statistics.awayWins} away wins`}
        />
        <Metric
          label="Penalty shootouts"
          value={statistics.penaltyShootouts}
          detail="Decided on penalties"
        />
        <Metric
          label="Extra time"
          value={statistics.extraTimeMatches}
          detail="Went beyond 90 minutes"
        />
      </div>

      {champion ? (
        <section className="border-base-300 bg-neutral text-neutral-content rounded-2xl border p-6">
          <div className="flex flex-wrap items-center gap-4">
            <PiTrophy className="h-10 w-10" aria-hidden="true" />
            <Flag association={champion} size="md" />
            <div>
              <p className="m-0 text-xs font-semibold tracking-wide uppercase opacity-70">
                FIFA Open World Cup champion
              </p>
              <h2 className="m-0 text-3xl font-bold">{champion.name}</h2>
            </div>
          </div>
        </section>
      ) : (
        <section className="border-base-300 bg-base-100 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-6">
          <div>
            <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
              Next action
            </p>
            <h2 className="m-0 mt-1 text-2xl font-bold">
              Simulate {ROUND_LABELS[tournament.currentRound]}
            </h2>
            <p className="text-base-content/60 m-0 mt-2 max-w-2xl text-sm">
              Results are deterministic for this seed. Lower-ranked teams host
              except in the neutral-venue final.
            </p>
          </div>
          <button
            type="button"
            onClick={onSimulateRound}
            className="btn btn-neutral rounded-full"
          >
            Simulate now <PiArrowRight aria-hidden="true" />
          </button>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="m-0 text-xl font-bold">Upcoming fixtures</h2>
            <span className="text-base-content/50 text-xs">
              {ROUND_LABELS[tournament.currentRound]}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {upcoming.length ? (
              upcoming.map((match) => (
                <MatchCard
                  key={match.id}
                  compact
                  match={match}
                  tournament={tournament}
                  associations={associations}
                  onSelectMatch={onSelectMatch}
                  onSelectTeam={onSelectTeam}
                />
              ))
            ) : (
              <p className="border-base-300 text-base-content/50 rounded-xl border p-5 text-sm">
                No unplayed fixtures are currently populated.
              </p>
            )}
          </div>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="m-0 text-xl font-bold">Recent results</h2>
            <span className="text-base-content/50 text-xs">
              {statistics.totalGoals} total goals
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {recent.length ? (
              recent.map((match) => (
                <MatchCard
                  key={match.id}
                  compact
                  match={match}
                  tournament={tournament}
                  associations={associations}
                  onSelectMatch={onSelectMatch}
                  onSelectTeam={onSelectTeam}
                />
              ))
            ) : (
              <p className="border-base-300 text-base-content/50 rounded-xl border p-5 text-sm">
                No matches have been simulated yet.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="border-base-300 bg-base-100 rounded-xl border p-5 lg:col-span-2">
          <h2 className="m-0 text-xl font-bold">Biggest upset</h2>
          {biggestUpset && upsetWinner && upsetLoser ? (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Flag association={upsetWinner} size="md" />
                <div>
                  <p className="m-0 font-bold">{upsetWinner.name}</p>
                  <p className="text-base-content/50 m-0 text-xs">
                    rank {biggestUpset.winnerRank}
                  </p>
                </div>
              </div>
              <span className="text-base-content/40 text-sm">defeated</span>
              <div className="flex items-center gap-2">
                <Flag association={upsetLoser} size="md" />
                <div>
                  <p className="m-0 font-bold">{upsetLoser.name}</p>
                  <p className="text-base-content/50 m-0 text-xs">
                    rank {biggestUpset.loserRank}
                  </p>
                </div>
              </div>
              <span className="badge badge-neutral badge-lg ml-auto">
                +{biggestUpset.rankingGap} ranking places
              </span>
            </div>
          ) : (
            <p className="text-base-content/50 mt-4 mb-0 text-sm">
              Upsets appear here once a lower-ranked team wins.
            </p>
          )}
        </div>
        <div className="border-base-300 bg-base-100 rounded-xl border p-5">
          <h2 className="m-0 text-xl font-bold">Competition path</h2>
          <ol className="m-0 mt-4 list-none space-y-2 p-0">
            {ROUND_SEQUENCE.map((round) => (
              <li key={round} className="flex items-center gap-2 text-sm">
                <span
                  className={`h-2 w-2 rounded-full ${
                    round === tournament.currentRound
                      ? "bg-neutral"
                      : "bg-base-300"
                  }`}
                />
                <span
                  className={
                    round === tournament.currentRound
                      ? "font-bold"
                      : "text-base-content/60"
                  }
                >
                  {ROUND_LABELS[round]}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
};

export default DashboardTab;
