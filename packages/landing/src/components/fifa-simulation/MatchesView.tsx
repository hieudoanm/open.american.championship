import { useMemo, useState } from "react";
import type { FC } from "react";
import MatchCard from "./MatchCard";
import { matchScore, shortDate } from "./shared";
import { ROUND_LABELS, ROUND_SEQUENCE } from "@/lib/fifa-simulation";
import type { Association, Match, Tournament } from "@/lib/fifa-simulation";

interface MatchesViewProps {
  tournament: Tournament;
  associations: Map<string, Association>;
  selectedMatchId?: string;
  onSelectMatch: (matchId: string) => void;
  onSelectTeam: (associationId: string) => void;
  onSimulateMatch: (matchId: string) => void;
}

const DetailRow: FC<{ label: string; value: string | number | undefined }> = ({
  label,
  value,
}) => (
  <div className="border-base-300 flex justify-between gap-4 border-b py-2 text-sm last:border-0">
    <span className="text-base-content/55">{label}</span>
    <span className="text-right font-semibold tabular-nums">
      {value ?? "—"}
    </span>
  </div>
);

const MatchDetail: FC<{
  match?: Match;
  tournament: Tournament;
  associations: Map<string, Association>;
  onSimulateMatch: (matchId: string) => void;
}> = ({ match, tournament, associations, onSimulateMatch }) => {
  if (!match) {
    return (
      <aside className="border-base-300 bg-base-100 rounded-xl border p-5">
        <h2 className="m-0 text-xl font-bold">Match centre</h2>
        <p className="text-base-content/55 mt-3 mb-0 text-sm">
          Select a fixture to inspect its score, statistics, venue, simulation
          seed, and tie-break details.
        </p>
      </aside>
    );
  }
  const home = match.homeEntryId
    ? associations.get(tournament.entries[match.homeEntryId].associationId)
    : undefined;
  const away = match.awayEntryId
    ? associations.get(tournament.entries[match.awayEntryId].associationId)
    : undefined;
  const canSimulate =
    match.status !== "COMPLETED" && match.homeEntryId && match.awayEntryId;
  return (
    <aside className="border-base-300 bg-base-100 rounded-xl border p-5">
      <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
        {ROUND_LABELS[match.round]}
      </p>
      <h2 className="m-0 mt-1 text-xl font-bold">
        {home?.name ?? "TBD"} vs {away?.name ?? "TBD"}
      </h2>
      <p className="text-base-content/55 mt-1 text-sm">
        {match.stadium} · {shortDate(match.scheduledDate)}
      </p>
      <div className="bg-neutral text-neutral-content mt-4 rounded-xl p-5 text-center">
        <p className="m-0 text-4xl font-bold tabular-nums">
          {matchScore(match)}
        </p>
        <p className="m-0 mt-1 text-xs uppercase opacity-70">
          {match.status.toLowerCase()}
          {match.decidedBy
            ? ` · ${match.decidedBy.toLowerCase().replace("_", " ")}`
            : ""}
        </p>
      </div>
      {canSimulate ? (
        <button
          type="button"
          onClick={() => onSimulateMatch(match.id)}
          className="btn btn-neutral mt-4 w-full rounded-full"
        >
          Simulate this match
        </button>
      ) : null}
      <div className="mt-5">
        <h3 className="m-0 text-sm font-bold">Match statistics</h3>
        <DetailRow
          label="Possession"
          value={
            match.statistics
              ? `${match.statistics.possessionHome}% – ${match.statistics.possessionAway}%`
              : undefined
          }
        />
        <DetailRow
          label="Shots"
          value={
            match.statistics
              ? `${match.statistics.shotsHome} – ${match.statistics.shotsAway}`
              : undefined
          }
        />
        <DetailRow
          label="Shots on target"
          value={
            match.statistics
              ? `${match.statistics.shotsOnTargetHome} – ${match.statistics.shotsOnTargetAway}`
              : undefined
          }
        />
        <DetailRow
          label="Expected goals"
          value={
            match.statistics
              ? `${match.statistics.expectedGoalsHome} – ${match.statistics.expectedGoalsAway}`
              : undefined
          }
        />
        <DetailRow
          label="Extra time"
          value={
            match.extraTimeHomeScore !== undefined
              ? `${match.extraTimeHomeScore} – ${match.extraTimeAwayScore}`
              : undefined
          }
        />
        <DetailRow
          label="Penalties"
          value={
            match.penaltyHomeScore !== undefined
              ? `${match.penaltyHomeScore} – ${match.penaltyAwayScore}`
              : undefined
          }
        />
        <DetailRow label="Ranking gap" value={match.simulation?.rankingGap} />
        <DetailRow
          label="Simulation seed"
          value={match.simulation?.seed.split(":").at(-1)}
        />
      </div>
    </aside>
  );
};

const MatchesView: FC<MatchesViewProps> = ({
  tournament,
  associations,
  selectedMatchId,
  onSelectMatch,
  onSelectTeam,
  onSimulateMatch,
}) => {
  const [round, setRound] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const normalized = search.trim().toLowerCase();
  const matches = useMemo(
    () =>
      Object.values(tournament.matches).filter((match) => {
        const teams = [match.homeEntryId, match.awayEntryId]
          .map((entryId) => (entryId ? tournament.entries[entryId] : undefined))
          .map((entry) =>
            entry
              ? associations.get(entry.associationId)?.name.toLowerCase()
              : undefined,
          );
        return (
          (round === "ALL" || match.round === round) &&
          (status === "ALL" || match.status === status) &&
          (!normalized || teams.some((name) => name?.includes(normalized)))
        );
      }),
    [tournament, associations, round, status, normalized],
  );
  const selected = selectedMatchId
    ? tournament.matches[selectedMatchId]
    : undefined;
  const defaultMatch = useMemo(
    () =>
      matches.reduce<Match | undefined>(
        (earliest, match) =>
          !earliest || match.scheduledDate < earliest.scheduledDate
            ? match
            : earliest,
        undefined,
      ),
    [matches],
  );
  const effectiveMatch =
    selected && matches.some((match) => match.id === selected.id)
      ? selected
      : defaultMatch;

  return (
    <section className="grid gap-5 xl:h-[640px] xl:grid-cols-[1fr_380px]">
      <div className="flex min-h-0 flex-col gap-4">
        <div className="border-base-300 bg-base-100 flex shrink-0 flex-wrap items-center gap-2 rounded-xl border p-3">
          <select
            value={round}
            onChange={(event) => setRound(event.target.value)}
            className="select select-bordered select-sm bg-base-100"
          >
            <option value="ALL">All rounds</option>
            {ROUND_SEQUENCE.map((value) => (
              <option key={value} value={value}>
                {ROUND_LABELS[value]}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="select select-bordered select-sm bg-base-100"
          >
            <option value="ALL">All statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="POSTPONED">Postponed</option>
          </select>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search teams"
            className="input input-bordered input-sm bg-base-100 w-52"
          />
          <span className="text-base-content/50 ml-auto text-xs tabular-nums">
            {matches.length} fixtures
          </span>
        </div>
        <div className="max-h-[70vh] min-h-0 flex-1 overflow-y-auto pr-1 xl:max-h-none">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {matches.map((match) => (
              <MatchCard
                key={match.id}
                compact
                match={match}
                tournament={tournament}
                associations={associations}
                selected={effectiveMatch?.id === match.id}
                onSelectMatch={onSelectMatch}
                onSelectTeam={onSelectTeam}
              />
            ))}
          </div>
        </div>
      </div>
      <MatchDetail
        match={effectiveMatch}
        tournament={tournament}
        associations={associations}
        onSimulateMatch={onSimulateMatch}
      />
    </section>
  );
};

export default MatchesView;
