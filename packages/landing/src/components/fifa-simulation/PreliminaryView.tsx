import type { FC } from "react";
import MatchCard from "./MatchCard";
import type { Association, Tournament } from "@/lib/fifa-simulation";

interface PreliminaryViewProps {
  tournament: Tournament;
  associations: Map<string, Association>;
  onSelectMatch: (matchId: string) => void;
  onSelectTeam: (associationId: string) => void;
}

const PreliminaryView: FC<PreliminaryViewProps> = ({
  tournament,
  associations,
  onSelectMatch,
  onSelectTeam,
}) => (
  <section className="space-y-4">
    <div className="border-base-300 bg-base-100 rounded-xl border p-5">
      <h2 className="m-0 text-2xl font-bold">Regional preliminary round</h2>
      <p className="text-base-content/60 m-0 mt-2 max-w-3xl text-sm">
        Seeds 46–211 are allocated geographically. Within each confederation the
        highest-ranked available team meets the lowest-ranked available team;
        unpaired middle teams form deterministic cross-confederation fixtures.
        The worse original FIFA ranking hosts.
      </p>
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      {[...tournament.preliminaryGroups]
        .sort((a, b) => b.matchIds.length - a.matchIds.length)
        .map((group) => {
          const complete = group.matchIds.filter(
            (id) => tournament.matches[id]?.status === "COMPLETED",
          ).length;
          return (
            <section
              key={group.confederation}
              className="border-base-300 bg-base-100 overflow-hidden rounded-xl border"
            >
              <header className="flex items-center justify-between px-5 py-4">
                <h3 className="m-0 font-bold">
                  {group.confederation === "CROSS_CONFEDERATION"
                    ? "Cross-confederation allocation"
                    : group.confederation}
                </h3>
                <span className="text-base-content/50 text-xs tabular-nums">
                  {group.entrantIds.length} entrants · {complete}/
                  {group.matchIds.length} complete
                </span>
              </header>
              <div className="border-base-300 grid gap-3 border-t p-4 md:grid-cols-2">
                {group.matchIds.map((id) => (
                  <MatchCard
                    key={id}
                    compact
                    match={tournament.matches[id]}
                    tournament={tournament}
                    associations={associations}
                    onSelectMatch={onSelectMatch}
                    onSelectTeam={onSelectTeam}
                  />
                ))}
              </div>
            </section>
          );
        })}
    </div>
  </section>
);

export default PreliminaryView;
