import type { FC } from "react";
import { PiX } from "react-icons/pi";
import MatchCard from "./MatchCard";
import { Flag } from "./shared";
import { ROUND_LABELS } from "@/lib/fifa-simulation";
import type { Association, Tournament } from "@/lib/fifa-simulation";

interface TeamDetailPanelProps {
  association?: Association;
  tournament: Tournament;
  associations: Map<string, Association>;
  onClose: () => void;
  onSelectMatch: (matchId: string) => void;
}

const TeamDetailPanel: FC<TeamDetailPanelProps> = ({
  association,
  tournament,
  associations,
  onClose,
  onSelectMatch,
}) => {
  if (!association) return null;
  const entry = tournament.entries[association.id];
  const matches = Object.values(tournament.matches).filter(
    (match) =>
      match.homeEntryId === association.id ||
      match.awayEntryId === association.id,
  );
  const played = matches.filter((match) => match.status === "COMPLETED");
  const scored = played.reduce(
    (sum, match) =>
      sum +
      (match.homeEntryId === association.id
        ? (match.homeScore ?? 0)
        : (match.awayScore ?? 0)),
    0,
  );
  const conceded = played.reduce(
    (sum, match) =>
      sum +
      (match.homeEntryId === association.id
        ? (match.awayScore ?? 0)
        : (match.homeScore ?? 0)),
    0,
  );
  const upcoming = matches.find((match) => match.status !== "COMPLETED");

  return (
    <aside className="border-base-300 bg-base-100 fixed top-20 right-4 bottom-4 z-40 flex w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border shadow-2xl">
      <div className="border-base-300 flex items-start justify-between gap-3 border-b p-5">
        <div className="flex items-center gap-3">
          <Flag association={association} size="md" />
          <div>
            <h2 className="m-0 text-2xl font-bold">{association.name}</h2>
            <p className="text-base-content/55 m-0 text-sm">
              {association.confederation} · FIFA rank {association.fifaRank}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn btn-ghost btn-sm btn-square"
          aria-label="Close team detail"
        >
          <PiX aria-hidden="true" />
        </button>
      </div>
      <div className="border-base-300 grid grid-cols-2 gap-3 border-b p-4 text-sm">
        <div>
          <p className="text-base-content/50 m-0 text-xs">Main seed</p>
          <p className="m-0 font-bold tabular-nums">
            {entry.mainBracketSeed ?? "—"}
          </p>
        </div>
        <div>
          <p className="text-base-content/50 m-0 text-xs">Entry route</p>
          <p className="m-0 font-bold">{entry.entryType.toLowerCase()}</p>
        </div>
        <div>
          <p className="text-base-content/50 m-0 text-xs">Status</p>
          <p className="m-0 font-bold">{entry.status.toLowerCase()}</p>
        </div>
        <div>
          <p className="text-base-content/50 m-0 text-xs">Stage</p>
          <p className="m-0 font-bold">
            {entry.eliminatedInRound
              ? ROUND_LABELS[entry.eliminatedInRound]
              : entry.status === "CHAMPION"
                ? "Champion"
                : ROUND_LABELS[tournament.currentRound]}
          </p>
        </div>
        <div>
          <p className="text-base-content/50 m-0 text-xs">Goals</p>
          <p className="m-0 font-bold tabular-nums">
            {scored}–{conceded}
          </p>
        </div>
        <div>
          <p className="text-base-content/50 m-0 text-xs">Record</p>
          <p className="m-0 font-bold tabular-nums">
            {
              played.filter((match) => match.winnerEntryId === association.id)
                .length
            }
            W–
            {
              played.filter(
                (match) =>
                  match.winnerEntryId && match.winnerEntryId !== association.id,
              ).length
            }
            L
          </p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {upcoming ? (
          <>
            <h3 className="m-0 mb-2 text-sm font-bold">Upcoming</h3>
            <MatchCard
              compact
              match={upcoming}
              tournament={tournament}
              associations={associations}
              onSelectMatch={onSelectMatch}
            />
          </>
        ) : null}
        <h3 className="m-0 mt-4 mb-2 text-sm font-bold">Tournament history</h3>
        <div className="space-y-3">
          {played.length ? (
            played.map((match) => (
              <MatchCard
                key={match.id}
                compact
                match={match}
                tournament={tournament}
                associations={associations}
                onSelectMatch={onSelectMatch}
              />
            ))
          ) : (
            <p className="text-base-content/50 text-sm">
              No completed matches yet.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};

export default TeamDetailPanel;
