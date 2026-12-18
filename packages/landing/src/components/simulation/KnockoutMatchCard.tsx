"use client";

import type { AmericanTeam } from "@open.american.championship/simulation";
import { PiPlay } from "react-icons/pi";
import { TeamLabel } from "./TeamLabel";

/** Structural subset shared by every knockout match type (cup, East Asia
 * cup, conference and divisional conference matches). */
export interface KnockoutMatchLike {
  id: string;
  label: string;
  status: string;
  firstTeamId?: string;
  secondTeamId?: string;
  firstSource?: string;
  secondSource?: string;
  firstScore?: number;
  secondScore?: number;
  extraTimeFirstScore?: number;
  extraTimeSecondScore?: number;
  penaltyFirstScore?: number;
  penaltySecondScore?: number;
  expectedGoalsFirst?: number;
  expectedGoalsSecond?: number;
  winnerTeamId?: string;
  decidedBy?: string;
}

const decisionBadge = (match: KnockoutMatchLike): string => {
  if (match.decidedBy === "PENALTIES") return "Pens";
  if (match.decidedBy === "EXTRA_TIME") return "Extra time";
  return "Regulation";
};

const ScoreBlock = ({ match }: { match: KnockoutMatchLike }) => {
  const completed = match.status === "COMPLETED";
  const hasExtraTime =
    match.extraTimeFirstScore !== undefined &&
    match.extraTimeSecondScore !== undefined;
  const hasPens =
    match.penaltyFirstScore !== undefined &&
    match.penaltySecondScore !== undefined;
  return (
    <span className="flex min-w-16 flex-col items-center gap-1">
      <span className="bg-primary text-primary-content rounded-lg px-2 py-0.5 font-mono text-sm font-bold">
        {completed ? `${match.firstScore}–${match.secondScore}` : "vs"}
      </span>
      {hasExtraTime && (
        <span className="font-mono text-[11px] font-semibold">
          ET {match.extraTimeFirstScore}–{match.extraTimeSecondScore}
        </span>
      )}
      {hasPens && (
        <span className="font-mono text-[11px] font-semibold">
          Pens {match.penaltyFirstScore}–{match.penaltySecondScore}
        </span>
      )}
    </span>
  );
};

export function KnockoutMatchCard({
  match,
  teamsById,
  canSimulate = false,
  onSimulate,
  nameOverrides,
  className = "",
}: {
  match: KnockoutMatchLike;
  teamsById: Map<string, AmericanTeam>;
  canSimulate?: boolean;
  onSimulate?: () => void;
  nameOverrides?: Record<string, string>;
  className?: string;
}) {
  const completed = match.status === "COMPLETED";
  const sideLabel = (teamId?: string, source?: string) => (
    <TeamLabel
      teamId={teamId}
      source={source}
      teamsById={teamsById}
      name={teamId ? nameOverrides?.[teamId] : undefined}
    />
  );

  return (
    <article
      className={`border-base-300 bg-base-100 rounded-2xl border p-3 shadow-sm ${
        match.status === "NOT_REQUIRED" ? "opacity-55" : ""
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span>{match.label}</span>
        {canSimulate ? (
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={onSimulate}
          >
            <PiPlay aria-hidden="true" /> Simulate
          </button>
        ) : completed ? (
          <span className="badge badge-primary badge-sm">
            {decisionBadge(match)}
          </span>
        ) : match.status === "NOT_REQUIRED" ? (
          <span className="badge badge-ghost badge-sm">If needed</span>
        ) : (
          <span className="badge badge-ghost badge-sm">Waiting</span>
        )}
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
        <span
          className={`truncate ${
            completed && match.winnerTeamId === match.firstTeamId
              ? "font-black"
              : ""
          }`}
        >
          {sideLabel(match.firstTeamId, match.firstSource)}
        </span>
        <ScoreBlock match={match} />
        <span
          className={`truncate text-right ${
            completed && match.winnerTeamId === match.secondTeamId
              ? "font-black"
              : ""
          }`}
        >
          {sideLabel(match.secondTeamId, match.secondSource)}
        </span>
      </div>
      {completed && (
        <p className="mt-2 text-xs">
          xG {match.expectedGoalsFirst?.toFixed(2)}–
          {match.expectedGoalsSecond?.toFixed(2)}
        </p>
      )}
    </article>
  );
}
