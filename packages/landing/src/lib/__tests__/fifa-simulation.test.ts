import { describe, expect, it } from "vitest";
import {
  allocatePreliminary,
  ASSOCIATIONS,
  createTournament,
  DEFAULT_SETTINGS,
  defaultConfiguration,
  hashString,
  leafRangeFor,
  matchId,
  matchesInWindow,
  postponeMatch,
  positionedMatches,
  quarterRange,
  ratingsFor,
  resetRound,
  resetTournament,
  resumePostponedMatch,
  seedToLeafIndex,
  seededPositions,
  simulateFootballMatch,
  simulateRound,
} from "@/lib/fifa-simulation";

describe("simulation adapter", () => {
  it("exposes deterministic primitives", () => {
    expect(hashString("seed-a")).toBe(hashString("seed-a"));
    expect(hashString("seed-a")).not.toBe(hashString("seed-b"));
    expect(matchId("t1", "ROUND_64", 3)).toBe("t1-ROUND_64-003");
    expect(seededPositions(4)).toEqual([1, 4, 2, 3]);
    expect(seedToLeafIndex().get(1)).toBe(0);
  });

  it("computes ratings and preliminary allocation", () => {
    const ratings = ratingsFor(ASSOCIATIONS[0]);
    expect(ratings.overall).toBeGreaterThan(0);
    const allocation = allocatePreliminary(ASSOCIATIONS, "alloc-test", 2026);
    expect(allocation.matches.length).toBe(83);
  });

  it("simulates a football match deterministically", () => {
    const [home, away] = ASSOCIATIONS;
    const a = simulateFootballMatch(
      home,
      away,
      DEFAULT_SETTINGS,
      "football-seed",
    );
    const b = simulateFootballMatch(
      home,
      away,
      DEFAULT_SETTINGS,
      "football-seed",
    );
    expect(a).toEqual(b);
    expect(a.homeScore + a.awayScore).toBeGreaterThanOrEqual(0);
  });

  it("exposes bracket geometry helpers", () => {
    expect(leafRangeFor("ROUND_128", 1)).toEqual(leafRangeFor("ROUND_128", 1));
    expect(leafRangeFor("ROUND_128", 1).start).toBeLessThanOrEqual(
      leafRangeFor("ROUND_128", 1).end,
    );
    expect(quarterRange(1)).toEqual(quarterRange(1));
    expect(quarterRange(1).start).toBeLessThanOrEqual(quarterRange(1).end);
  });

  it("positions matches and windows", () => {
    const tournament = createTournament(
      ASSOCIATIONS,
      defaultConfiguration(2026, "geometry-test"),
    );
    const positioned = positionedMatches(tournament, "PRELIMINARY");
    expect(positioned.length).toBe(83);
    const window = quarterRange(1);
    expect(
      matchesInWindow(tournament, "PRELIMINARY", window).length,
    ).toBeLessThanOrEqual(positioned.length);
  });

  it("resets rounds and tournaments", () => {
    const tournament = createTournament(
      ASSOCIATIONS,
      defaultConfiguration(2026, "reset-test"),
    );
    const simulated = simulateRound(tournament, ASSOCIATIONS, "PRELIMINARY");
    const reset = resetRound(simulated, "PRELIMINARY");
    expect(reset.rounds.PRELIMINARY.length).toBe(83);
    const fresh = resetTournament(reset, ASSOCIATIONS, "reset-test");
    expect(fresh.randomSeed).toBe("reset-test");
  });

  it("postpones and resumes a match", () => {
    const tournament = createTournament(
      ASSOCIATIONS,
      defaultConfiguration(2026, "postpone-test"),
    );
    const match = Object.values(tournament.matches)[0];
    const postponed = postponeMatch(tournament, match.id);
    expect(postponed.matches[match.id].status).toBe("POSTPONED");
    const resumed = resumePostponedMatch(postponed, match.id);
    expect(resumed.matches[match.id].status).not.toBe("POSTPONED");
  });
});
