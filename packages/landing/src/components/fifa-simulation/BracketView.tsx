"use client";

import { useMemo, useRef, useState } from "react";
import type { FC } from "react";
import { toPng } from "html-to-image";
import { PiDownloadSimple } from "react-icons/pi";
import MatchCard from "./MatchCard";
import { associationMap } from "./shared";
import { ROUND_LABELS } from "@/lib/fifa-simulation";
import { ASSOCIATIONS } from "@/lib/fifa-simulation";
import type { Association, Round, Tournament } from "@/lib/fifa-simulation";

const KNOCKOUT_ROUNDS: readonly Round[] = [
  "ROUND_128",
  "ROUND_64",
  "ROUND_32",
  "ROUND_16",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;

const ROW_HEIGHT = 150;
const COLUMN_PITCH = 315;
const CARD_WIDTH = 250;
const CARD_HEIGHT = 112;
const HEADER_SPACE = 40;
const BOTTOM_SPACE = 40;

interface BracketViewProps {
  tournament: Tournament;
  associations: Map<string, Association>;
  highlightedMatchId?: string;
  onSelectMatch?: (matchId: string) => void;
  onSelectTeam?: (associationId: string) => void;
}

const roundIndex = (round: Round): number => KNOCKOUT_ROUNDS.indexOf(round);

const BracketView: FC<BracketViewProps> = ({
  tournament,
  associations,
  highlightedMatchId,
  onSelectMatch,
  onSelectTeam,
}) => {
  const [roundFilter, setRoundFilter] = useState<Round>("ROUND_128");
  const [search, setSearch] = useState("");
  const [confederation, setConfederation] = useState("ALL");
  const [exporting, setExporting] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const downloadPng = async () => {
    const node = canvasRef.current;
    if (!node) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
      const link = document.createElement("a");
      link.download = `fifa-open-world-cup-bracket-${tournament.randomSeed}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setExporting(false);
    }
  };

  const startIndex = roundIndex(roundFilter);
  const visibleRounds = KNOCKOUT_ROUNDS.slice(startIndex);

  const positions = useMemo(() => {
    const values = new Map<string, number>();
    const baseRound = visibleRounds[0];
    for (const round of visibleRounds) {
      for (const id of tournament.rounds[round]) {
        const match = tournament.matches[id];
        if (round === baseRound) {
          values.set(
            id,
            (match.matchNumber - 1) * ROW_HEIGHT + ROW_HEIGHT / 2 + 48,
          );
        } else {
          const previous = KNOCKOUT_ROUNDS[roundIndex(round) - 1];
          const firstId = `${tournament.id}-${previous}-${String(
            match.matchNumber * 2 - 1,
          ).padStart(3, "0")}`;
          const secondId = `${tournament.id}-${previous}-${String(
            match.matchNumber * 2,
          ).padStart(3, "0")}`;
          const firstY = positionsValue(values, firstId);
          const secondY = positionsValue(values, secondId);
          if (firstY !== undefined && secondY !== undefined) {
            values.set(id, (firstY + secondY) / 2);
          }
        }
      }
    }
    return values;
  }, [tournament, visibleRounds]);

  const confederations = useMemo(
    () => [
      "ALL",
      ...new Set(
        [...associationMap(ASSOCIATIONS).values()].map(
          (association) => association.confederation,
        ),
      ),
    ],
    [],
  );
  const normalizedSearch = search.trim().toLowerCase();
  const filtersActive = normalizedSearch.length > 0 || confederation !== "ALL";
  const viewWidth = visibleRounds.length * COLUMN_PITCH;
  const visibleCenters = visibleRounds.flatMap((round) =>
    tournament.rounds[round]
      .map((id) => positions.get(id))
      .filter((y): y is number => y !== undefined),
  );
  const minCenter = Math.min(...visibleCenters);
  const maxCenter = Math.max(...visibleCenters);
  const yShift = HEADER_SPACE + CARD_HEIGHT / 2 - minCenter;
  const viewHeight =
    maxCenter - minCenter + CARD_HEIGHT + HEADER_SPACE + BOTTOM_SPACE;

  const matchPassesFilters = (matchId: string): boolean => {
    if (!filtersActive) return true;
    const match = tournament.matches[matchId];
    const teams = [match.homeEntryId, match.awayEntryId]
      .map((entryId) => (entryId ? tournament.entries[entryId] : undefined))
      .map((entry) =>
        entry ? associations.get(entry.associationId) : undefined,
      )
      .filter((association) => Boolean(association));
    if (!teams.length) return false;
    const searchPasses =
      !normalizedSearch ||
      teams.some((association) =>
        association?.name.toLowerCase().includes(normalizedSearch),
      );
    const confederationPasses =
      confederation === "ALL" ||
      teams.some((association) => association?.confederation === confederation);
    return searchPasses && confederationPasses;
  };

  const connectors: string[] = [];
  for (const round of KNOCKOUT_ROUNDS.slice(0, -1)) {
    const column = visibleRounds.indexOf(round);
    if (column === -1) continue;
    const next = KNOCKOUT_ROUNDS[roundIndex(round) + 1];
    for (const id of tournament.rounds[round]) {
      const match = tournament.matches[id];
      const targetNumber = Math.ceil(match.matchNumber / 2);
      const targetId = `${tournament.id}-${next}-${String(targetNumber).padStart(3, "0")}`;
      const y1 = positions.get(id);
      const y2 = positions.get(targetId);
      if (y1 === undefined || y2 === undefined) continue;
      const x1 = column * COLUMN_PITCH + CARD_WIDTH;
      const x2 = (column + 1) * COLUMN_PITCH;
      const middle = x1 + (COLUMN_PITCH - CARD_WIDTH) / 2;
      connectors.push(
        `M ${x1} ${y1 + yShift} H ${middle} V ${y2 + yShift} H ${x2}`,
      );
    }
  }

  return (
    <section className="space-y-4">
      <div className="border-base-300 bg-base-100 rounded-xl border p-3">
        <div className="flex flex-wrap gap-1">
          {KNOCKOUT_ROUNDS.map((round) => (
            <button
              key={round}
              type="button"
              onClick={() => setRoundFilter(round)}
              className={`btn btn-sm ${
                roundFilter === round ? "btn-neutral" : "btn-outline"
              }`}
            >
              {ROUND_LABELS[round]}
            </button>
          ))}
        </div>
      </div>

      <div className="border-base-300 bg-base-100 flex flex-wrap items-center gap-2 rounded-xl border p-3">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search team"
          className="input input-bordered input-sm bg-base-100 w-48"
        />
        <select
          value={confederation}
          onChange={(event) => setConfederation(event.target.value)}
          className="select select-bordered select-sm bg-base-100"
        >
          {confederations.map((value) => (
            <option key={value} value={value}>
              {value === "ALL" ? "All confederations" : value}
            </option>
          ))}
        </select>
        <p className="text-base-content/50 m-0 ml-auto text-xs">
          Fixed recursive seeded placement · no redraws or reseeding
        </p>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={downloadPng}
          disabled={exporting}
          className="btn btn-neutral btn-sm absolute top-3 right-3 z-10"
        >
          <PiDownloadSimple className="h-4 w-4" aria-hidden="true" />
          {exporting ? "Exporting…" : "PNG"}
        </button>
        <div className="border-base-300 bg-base-200/50 overflow-auto rounded-2xl border p-4">
          <div
            ref={canvasRef}
            className="relative"
            style={{ width: viewWidth, height: viewHeight }}
          >
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              width={viewWidth}
              height={viewHeight}
            >
              {connectors.map((path) => (
                <path
                  key={path}
                  d={path}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                />
              ))}
            </svg>
            {visibleRounds.map((round, column) => (
              <div key={round}>
                <h2
                  className="text-base-content/60 absolute text-xs font-bold tracking-wide uppercase"
                  style={{
                    left: column * COLUMN_PITCH,
                    top: 4,
                    width: CARD_WIDTH,
                  }}
                >
                  {ROUND_LABELS[round]}
                </h2>
                {tournament.rounds[round].map((id) => {
                  const match = tournament.matches[id];
                  const y = positions.get(id);
                  if (y === undefined) return null;
                  const dimmed = !matchPassesFilters(id);
                  return (
                    <div
                      key={id}
                      className="absolute"
                      style={{
                        left: column * COLUMN_PITCH,
                        top: y - CARD_HEIGHT / 2 + yShift,
                        width: CARD_WIDTH,
                      }}
                    >
                      <MatchCard
                        compact
                        match={match}
                        tournament={tournament}
                        associations={associations}
                        selected={highlightedMatchId === id}
                        dimmed={dimmed}
                        onSelectMatch={onSelectMatch}
                        onSelectTeam={onSelectTeam}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const positionsValue = (
  positions: Map<string, number>,
  id: string,
): number | undefined => positions.get(id);

export default BracketView;
