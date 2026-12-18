import type { AmericanTeam } from "@open.american.championship/simulation";
import { flagEmoji } from "@/lib/flags";

interface TeamLabelProps {
  team?: Pick<AmericanTeam, "countryCode" | "name">;
  teamId?: string;
  source?: string;
  teamsById?: Map<string, AmericanTeam>;
  name?: string;
  fallback?: string;
  className?: string;
}

export function TeamLabel({
  team,
  teamId,
  source,
  teamsById,
  name,
  fallback,
  className = "",
}: TeamLabelProps) {
  const resolved =
    team ?? (teamId && teamsById ? teamsById.get(teamId) : undefined);
  if (!resolved) {
    return (
      <span className={className}>
        {fallback ?? (teamId ? "Unknown" : (source ?? "TBD"))}
      </span>
    );
  }
  return (
    <span className={`flex min-w-0 flex-col ${className}`}>
      <span className="truncate">
        {flagEmoji(resolved.countryCode)} {resolved.countryCode}
      </span>
      <span className="text-base-content/60 truncate text-xs">
        {name ?? resolved.name}
      </span>
    </span>
  );
}
