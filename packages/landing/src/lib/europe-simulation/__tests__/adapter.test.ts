import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import { cupParticipantsToClubs } from "../cup_participants";
import { participantsToClubs, OPTA_PARTICIPANTS } from "../participants";
import { cupWasm, wasm } from "../wasm";
import {
  createLeague,
  leagueInfo,
  leagueStandings,
  recordLeagueResult,
  simulateLeagueRound,
} from "../format/league";
import {
  buildKnockout,
  knockoutInfo,
  simulateKoRound,
  type QualifiedClub,
} from "../format/swissknockout";
import {
  createDoubleElim,
  doubleElimInfo,
  doubleElimClubs,
  simulateNextRound,
  teamStatus,
} from "../format/doubleElim";

beforeAll(async () => {
  await initializeTestWasm();
});

describe("Europe participant mapping", () => {
  it("maps Swiss and cup participants into engine clubs", () => {
    expect(OPTA_PARTICIPANTS).toHaveLength(32);
    const swiss = participantsToClubs();
    const cup = cupParticipantsToClubs();
    expect(swiss).toHaveLength(32);
    expect(cup).toHaveLength(128);
    expect(swiss[0]).toMatchObject({
      id: expect.any(String),
      coefficient: expect.any(Number),
    });
    expect(cup[0].coefficient).toBeGreaterThanOrEqual(cup[1].coefficient);
  });
});

describe("Europe Swiss WASM adapter", () => {
  it("creates, advances, and reports a deterministic Swiss tournament", () => {
    const created = wasm.newTournament(
      JSON.stringify(participantsToClubs()),
      42,
      false,
      15,
    );
    expect(created.clubs).toHaveLength(32);
    const generated = wasm.generateRound(JSON.stringify(created));
    expect(generated.rounds).toHaveLength(1);
    expect(generated.rounds[0].matches).toHaveLength(16);
    const simulated = wasm.simulateRound(JSON.stringify(generated));
    expect(
      simulated.rounds[0].matches.every((match) => match.home_goals !== null),
    ).toBe(true);
    expect(wasm.standings(JSON.stringify(simulated))).toHaveLength(32);
    expect(wasm.stats(JSON.stringify(simulated)).matches_played).toBe(16);
    expect(wasm.info(JSON.stringify(simulated)).rounds_played).toBe(1);
    expect(wasm.exportState(JSON.stringify(simulated))).toContain(
      '"rounds_total":15',
    );
  });

  it("creates and simulates the 128-club single-elimination cup", () => {
    const created = cupWasm.newCup(
      JSON.stringify(cupParticipantsToClubs()),
      42,
    );
    expect(created.rounds.map((round) => round.matches.length)).toEqual([
      128, 64, 32, 16, 8, 4, 1,
    ]);
    const simulated = cupWasm.simulateRound(JSON.stringify(created), 0);
    expect(cupWasm.info(JSON.stringify(simulated)).matches_played).toBe(128);
  });
});

describe("Europe league adapter", () => {
  it("creates and completes deterministic single and double round robins", () => {
    for (const double of [false, true]) {
      let league = createLeague(42, undefined, double);
      expect(league.rounds).toHaveLength(double ? 30 : 15);
      for (let round = 0; round < league.rounds.length; round += 1) {
        league = simulateLeagueRound(league, round);
      }
      const info = leagueInfo(league);
      expect(info.complete).toBe(true);
      expect(info.champion).toBeTruthy();
      expect(leagueStandings(league)[0].played).toBe(league.rounds.length);
    }
  });

  it("accepts manual results", () => {
    const league = recordLeagueResult(createLeague(7), 0, 0, 3, 1);
    expect(league.rounds[0].matches[0].homeGoals).toBe(3);
    expect(leagueStandings(league).some((row) => row.points === 3)).toBe(true);
  });
});

describe("Europe Swiss knockout adapter", () => {
  it("builds and completes the seeded top-eight bracket", () => {
    const qualifiers: QualifiedClub[] = participantsToClubs()
      .slice(0, 8)
      .map((club, index) => ({
        id: club.id,
        name: club.name,
        country: club.country,
        rating: club.coefficient,
        rank: index + 1,
      }));
    let knockout = buildKnockout(42, qualifiers);
    expect(knockout.ties).toHaveLength(7);
    for (const round of ["QF", "SF", "F"] as const) {
      knockout = simulateKoRound(knockout, round);
    }
    const info = knockoutInfo(knockout);
    expect(info.complete).toBe(true);
    expect(info.champion).toBeTruthy();
    expect(info.legsPlayed).toBe(14);
  });
});

describe("Europe double-elimination adapter", () => {
  it("builds and advances the 128-club double-elimination bracket", () => {
    const clubs = doubleElimClubs();
    expect(clubs).toHaveLength(128);
    const created = createDoubleElim(42, clubs);
    expect(created.winners).toHaveLength(7);
    expect(created.losers).toHaveLength(12);
    const advanced = simulateNextRound(created);
    expect(doubleElimInfo(advanced).matchesPlayed).toBe(64);
    expect(teamStatus(advanced).filter((row) => row.losses === 1)).toHaveLength(
      64,
    );
  });
});
