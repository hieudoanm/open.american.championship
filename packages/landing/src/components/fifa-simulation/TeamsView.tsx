import { useMemo, useState } from "react";
import type { FC } from "react";
import { Flag, finishGroup, finishLabel } from "./shared";
import type { Association, Tournament } from "@/lib/fifa-simulation";

interface TeamsViewProps {
  tournament: Tournament;
  associations: readonly Association[];
  onSelectTeam: (associationId: string) => void;
}

const PAGE_SIZE = 15;

type SortBy = "points" | "results";

const TeamsView: FC<TeamsViewProps> = ({
  tournament,
  associations,
  onSelectTeam,
}) => {
  const [search, setSearch] = useState("");
  const [confederation, setConfederation] = useState("ALL");
  const [entryType, setEntryType] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortBy>("points");
  const [page, setPage] = useState(1);
  const confederations = useMemo(
    () => [
      "ALL",
      ...new Set(associations.map((association) => association.confederation)),
    ],
    [associations],
  );
  const normalized = search.trim().toLowerCase();
  const filtered = associations.filter((association) => {
    const entry = tournament.entries[association.id];
    return (
      (!normalized || association.name.toLowerCase().includes(normalized)) &&
      (confederation === "ALL" ||
        association.confederation === confederation) &&
      (entryType === "ALL" || entry.entryType === entryType)
    );
  });
  const rows = [...filtered].sort((a, b) => {
    if (sortBy === "points") {
      return b.totalPoints - a.totalPoints || a.fifaRank - b.fifaRank;
    }
    const entryA = tournament.entries[a.id];
    const entryB = tournament.entries[b.id];
    const groupA = finishGroup(entryA, tournament.currentRound);
    const groupB = finishGroup(entryB, tournament.currentRound);
    if (groupA !== groupB) return groupA - groupB;
    const aliveA = entryA.status === "ACTIVE" ? 0 : 1;
    const aliveB = entryB.status === "ACTIVE" ? 0 : 1;
    if (aliveA !== aliveB) return aliveA - aliveB;
    return a.fifaRank - b.fifaRank || a.name.localeCompare(b.name);
  });
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const pageNumbers = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (value) =>
      value === 1 || value === pageCount || Math.abs(value - currentPage) <= 2,
  );

  return (
    <section className="space-y-4">
      <div className="border-base-300 bg-base-100 flex flex-wrap items-center gap-2 rounded-xl border p-3">
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search association"
          className="input input-bordered input-sm bg-base-100 w-56"
        />
        <select
          value={confederation}
          onChange={(event) => {
            setConfederation(event.target.value);
            setPage(1);
          }}
          className="select select-bordered select-sm bg-base-100"
        >
          {confederations.map((value) => (
            <option key={value} value={value}>
              {value === "ALL" ? "All confederations" : value}
            </option>
          ))}
        </select>
        <select
          value={entryType}
          onChange={(event) => {
            setEntryType(event.target.value);
            setPage(1);
          }}
          className="select select-bordered select-sm bg-base-100"
        >
          <option value="ALL">All entry routes</option>
          <option value="DIRECT">Direct</option>
          <option value="PRELIMINARY">Preliminary</option>
        </select>
        <span className="text-base-content/50 ml-auto text-xs tabular-nums">
          {rows.length} associations
        </span>
      </div>
      <div className="border-base-300 bg-base-100 flex flex-wrap items-center gap-2 rounded-xl border p-3">
        <span className="text-base-content/50 text-xs font-semibold tracking-wide uppercase">
          Sort by
        </span>
        <div className="join gap-1">
          {(
            [
              ["points", "Points"],
              ["results", "Results"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setSortBy(value);
                setPage(1);
              }}
              className={`btn btn-sm ${sortBy === value ? "btn-neutral" : "btn-outline"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-base-content/50 ml-auto text-xs">
          {sortBy === "points"
            ? "FIFA ranking points, highest first"
            : "Tournament finish: champion, runner-up, then by round reached"}
        </span>
      </div>
      <div className="border-base-300 bg-base-100 overflow-x-auto rounded-xl border">
        <table className="table-sm table">
          <thead>
            <tr>
              <th>Flag</th>
              <th>Association</th>
              <th>FIFA ranking</th>
              <th>Main seed</th>
              <th>Confederation</th>
              <th>Entry</th>
              <th>Finish</th>
              <th>Points</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((association) => {
              const entry = tournament.entries[association.id];
              return (
                <tr key={association.id} className="hover">
                  <td>
                    <Flag association={association} />
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => onSelectTeam(association.id)}
                      className="font-semibold hover:underline"
                    >
                      {association.name}
                    </button>
                    <span className="text-base-content/45 ml-2 text-xs">
                      {association.countryCode}
                    </span>
                  </td>
                  <td className="tabular-nums">{association.fifaRank}</td>
                  <td className="tabular-nums">
                    {entry.mainBracketSeed ?? "—"}
                  </td>
                  <td>{association.confederation}</td>
                  <td>
                    {entry.entryType === "DIRECT" ? "Direct" : "Preliminary"}
                  </td>
                  <td>
                    <span className="text-sm">
                      {finishLabel(entry, tournament.currentRound)}
                    </span>
                  </td>
                  <td className="tabular-nums">
                    {association.totalPoints.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-2">
          <div className="join gap-1">
            <button
              type="button"
              className="btn btn-outline btn-sm join-item"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              Prev
            </button>
            {pageNumbers.map((value, index) => (
              <span key={value} className="contents">
                {index > 0 && pageNumbers[index - 1] !== value - 1 && (
                  <span className="btn btn-outline btn-sm join-item pointer-events-none">
                    …
                  </span>
                )}
                <button
                  type="button"
                  className={`btn btn-sm join-item ${value === currentPage ? "btn-neutral" : "btn-outline"}`}
                  onClick={() => setPage(value)}
                >
                  {value}
                </button>
              </span>
            ))}
            <button
              type="button"
              className="btn btn-outline btn-sm join-item"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </button>
          </div>
          <span className="text-base-content/50 text-xs tabular-nums">
            {rows.length} associations
          </span>
        </div>
      )}
    </section>
  );
};

export default TeamsView;
