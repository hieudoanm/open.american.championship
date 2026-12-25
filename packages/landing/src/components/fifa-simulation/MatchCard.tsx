"use client";

import type { FC, MouseEvent } from "react";
import { ROUND_LABELS } from "@/lib/fifa-simulation";
import type { Association, Match, Tournament } from "@/lib/fifa-simulation";
import { cx, matchScore, shortDate, TeamName } from "./shared";

interface MatchCardProps {
  match: Match;
  compact?: boolean;
  tournament: Tournament;
  associations: Map<string, Association>;
  selected?: boolean;
  dimmed?: boolean;
  highlightWinner?: boolean;
  onSelectMatch?: (matchId: string) => void;
  onSelectTeam?: (associationId: string) => void;
  onSimulate?: (matchId: string) => void;
  onPostpone?: (matchId: string) => void;
  onResume?: (matchId: string) => void;
}

const stop = (event: MouseEvent) => event.stopPropagation();

const MatchCard: FC<MatchCardProps> = ({
  match,
  compact = false,
  tournament,
  associations,
  selected = false,
  dimmed = false,
  highlightWinner = true,
  onSelectMatch,
  onSelectTeam,
  onSimulate,
  onPostpone,
  onResume,
}) => {
  const completed = match.status === "COMPLETED";
  const homeEntry = match.homeEntryId
    ? tournament.entries[match.homeEntryId]
    : undefined;
  const awayEntry = match.awayEntryId
    ? tournament.entries[match.awayEntryId]
    : undefined;
  const homeAssociation = homeEntry
    ? associations.get(homeEntry.associationId)
    : undefined;
  const awayAssociation = awayEntry
    ? associations.get(awayEntry.associationId)
    : undefined;
  const homeWinner = completed && match.winnerEntryId === match.homeEntryId;
  const awayWinner = completed && match.winnerEntryId === match.awayEntryId;
  const canSimulate =
    match.status !== "COMPLETED" &&
    Boolean(match.homeEntryId && match.awayEntryId);

  const teamRow = (
    entry: typeof homeEntry,
    association: Association | undefined,
    score: number | undefined,
    winner: boolean,
  ) => (
    <div
      className={cx(
        "flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs",
        highlightWinner && completed && winner && "bg-success/10 font-bold",
        highlightWinner && completed && !winner && "text-base-content/50",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center" onClick={stop}>
        <TeamName
          association={association}
          entry={entry}
          emphasize={winner}
          onClick={
            association && onSelectTeam
              ? () => onSelectTeam(association.id)
              : undefined
          }
        />
      </span>
      <span className="shrink-0 font-bold tabular-nums">
        {completed ? (score ?? "—") : ""}
      </span>
    </div>
  );

  return (
    <article
      role={onSelectMatch ? "button" : undefined}
      tabIndex={onSelectMatch ? 0 : undefined}
      onClick={onSelectMatch ? () => onSelectMatch(match.id) : undefined}
      onKeyDown={
        onSelectMatch
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelectMatch(match.id);
              }
            }
          : undefined
      }
      className={cx(
        "border-base-300 bg-base-100 overflow-hidden rounded-lg border shadow-sm transition",
        onSelectMatch && "hover:border-primary/60 cursor-pointer",
        compact ? "w-full min-w-0" : "w-full",
        selected && "border-primary ring-primary/30 ring-2",
        dimmed && "opacity-30",
        match.status === "POSTPONED" && "opacity-65",
      )}
    >
      <div className="border-base-300 bg-base-200/50 flex items-center justify-between gap-2 border-b px-2.5 py-1.5">
        <span className="text-base-content/55 truncate text-[10px] font-semibold tracking-wide uppercase">
          {ROUND_LABELS[match.round]}
          {match.region ? ` · ${match.region}` : ""}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {match.status === "POSTPONED" && (
            <span className="badge badge-warning badge-xs">Postponed</span>
          )}
          {match.neutralVenue && match.round === "FINAL" && (
            <span className="badge badge-neutral badge-xs">Neutral</span>
          )}
          {match.decidedBy === "PENALTIES" && (
            <span className="badge badge-info badge-xs">Pens</span>
          )}
        </span>
      </div>
      <div className="divide-base-300 divide-y">
        {teamRow(homeEntry, homeAssociation, match.homeScore, homeWinner)}
        {teamRow(awayEntry, awayAssociation, match.awayScore, awayWinner)}
      </div>
      <div className="border-base-300 flex items-center justify-between gap-2 border-t px-2.5 py-1.5">
        <span className="text-base-content/45 text-[10px] tabular-nums">
          {shortDate(match.scheduledDate)}
        </span>
        <span className="text-base-content/60 text-[10px] font-semibold tabular-nums">
          {completed
            ? matchScore(match)
            : match.status === "POSTPONED"
              ? "PP"
              : "vs"}
        </span>
      </div>
      {onSimulate || onPostpone || onResume ? (
        <div
          className="border-base-300 flex gap-1 border-t p-1.5"
          onClick={stop}
        >
          {canSimulate && onSimulate && (
            <button
              type="button"
              className="btn btn-neutral btn-xs flex-1"
              onClick={() => onSimulate(match.id)}
            >
              Simulate
            </button>
          )}
          {match.status !== "COMPLETED" &&
            match.status !== "POSTPONED" &&
            onPostpone && (
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => onPostpone(match.id)}
              >
                Postpone
              </button>
            )}
          {match.status === "POSTPONED" && onResume && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => onResume(match.id)}
            >
              Resume
            </button>
          )}
        </div>
      ) : null}
    </article>
  );
};

export default MatchCard;
