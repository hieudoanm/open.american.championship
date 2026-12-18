export const rankingLabel = (
  fifaRank: number,
  rankingType?: "FIFA" | "ESTIMATED",
): string =>
  rankingType === "ESTIMATED"
    ? `Est. ~${Math.round(fifaRank)}`
    : `FIFA #${fifaRank}`;
