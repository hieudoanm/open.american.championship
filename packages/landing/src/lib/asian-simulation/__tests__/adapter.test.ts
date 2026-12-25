import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import {
  ASEAN_LEAGUE_MATCHES,
  ASEAN_LEAGUE_ROUNDS,
  ASEAN_LEAGUE_TEAMS,
  ASEAN_TEAMS,
  CONFERENCE_CUP_AUTO_SEEDS,
  CONFERENCE_CUP_QUALIFYING_TEAMS,
  CONFERENCE_CUP_ROUND_LABELS,
  CONFERENCE_CUP_ROUND_SEQUENCE,
  CONFERENCE_CUP_TEAM_COUNT,
  CONFERENCE_STAGE_LABELS,
  CONFERENCE_STAGE_SEQUENCE,
  CONFERENCE_TEAMS,
  CUP_ROUND_LABELS,
  CUP_ROUND_SEQUENCE,
  DEFAULT_MATCH_VARIANCE,
  DIVISIONAL_STAGE_LABELS,
  DOUBLE_CUP_ROUND_SEQUENCE,
  EAST_ASIA_CUP_ROUND_LABELS,
  EAST_ASIA_CUP_ROUND_SEQUENCE,
  EAST_ASIA_TEAMS,
  LEAGUE_PHASE_AUTO_ADVANCE,
  LEAGUE_PHASE_GROUP_SIZE,
  LEAGUE_PHASE_TEAMS,
  RANKING_SNAPSHOT_DATE,
  RANKING_SOURCE,
  SINGLE_CUP_ROUND_SEQUENCE,
  TOP_EIGHT_AUTO,
  TOP_EIGHT_TOTAL,
  conferenceChampionshipInfo,
  conferenceCupInfo,
  createCup,
  createDoubleEliminationCup,
  createEastAsiaCup,
  createEastAsiaLeague,
  createEastAsiaTieredLeague,
  createEastWestConferenceChampionship,
  createEastWestDivisionChampionship,
  createEastWestFourDivisionChampionship,
  createEastWestTwoDivisionChampionship,
  createFourConferenceChampionship,
  createFourConferenceCup,
  createLeague,
  createLeaguePhaseCup,
  createSingleEliminationCup,
  createSouthCentralTwoDivisionChampionship,
  createTieredLeague,
  createTopEight,
  cupInfo,
  cupMatchReady,
  cupRoundSequence,
  divisionalChampionshipInfo,
  divisionalStageSequence,
  eastAsiaCupInfo,
  expectedGoals,
  leagueInfo,
  leaguePhaseCupInfo,
  leaguePhaseGroups,
  leagueStandings,
  ratingsFor,
  simulateConferenceCupMatch,
  simulateConferenceCupRound,
  simulateConferenceLeagueMatch,
  simulateConferenceLeagueRound,
  simulateConferenceMatch,
  simulateConferenceStage,
  simulateCupMatch,
  simulateCupRound,
  simulateDivisionalLeagueMatch,
  simulateDivisionalLeagueRound,
  simulateDivisionalMatch,
  simulateDivisionalStage,
  simulateEastAsiaCupMatch,
  simulateEastAsiaCupRound,
  simulateEntireConferenceKnockout,
  simulateEntireDivisionalKnockout,
  simulateEntireLeaguePhaseKnockout,
  simulateEntireTopEight,
  simulateLeagueMatch,
  simulateLeaguePhaseLeg,
  simulateLeaguePhaseMatch,
  simulateLeaguePhaseRound,
  simulateLeaguePhaseTie,
  simulateLeagueRound,
  simulateTieredLeagueRound,
  simulateTopEightFinalMatch,
  simulateTopEightFinalRound,
  simulateTopEightMatch,
  simulateTopEightRound,
  simulateWholeConferenceChampionship,
  simulateWholeConferenceCup,
  simulateWholeConferenceLeague,
  simulateWholeCup,
  simulateWholeDivisionalChampionship,
  simulateWholeDivisionalLeague,
  simulateWholeEastAsiaCup,
  simulateWholeLeague,
  simulateWholeLeaguePhase,
  simulateWholeTieredLeague,
  simulateWholeTopEight,
  simulateWholeTopEightFinal,
  tieredLeagueInfo,
  topEightInfo,
} from "../index";

beforeAll(async () => {
  await initializeTestWasm();
});

describe("simulation adapter constants and data", () => {
  it("exposes generated ranking data and shared constants", () => {
    expect(ASEAN_TEAMS).toHaveLength(11);
    expect(EAST_ASIA_TEAMS).toHaveLength(20);
    expect(CONFERENCE_TEAMS).toHaveLength(47);
    expect(RANKING_SNAPSHOT_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(RANKING_SOURCE).toContain("rankingScheduleId");
    expect(ASEAN_LEAGUE_TEAMS).toBe(11);
    expect(ASEAN_LEAGUE_ROUNDS).toBe(11);
    expect(ASEAN_LEAGUE_MATCHES).toBe(55);
    expect(LEAGUE_PHASE_TEAMS).toBe(12);
    expect(LEAGUE_PHASE_GROUP_SIZE).toBe(6);
    expect(LEAGUE_PHASE_AUTO_ADVANCE).toBe(2);
    expect(TOP_EIGHT_AUTO).toBe(7);
    expect(TOP_EIGHT_TOTAL).toBe(8);
    expect(CONFERENCE_CUP_TEAM_COUNT).toBe(47);
    expect(CONFERENCE_CUP_AUTO_SEEDS).toBe(17);
    expect(CONFERENCE_CUP_QUALIFYING_TEAMS).toBe(30);
    expect(DEFAULT_MATCH_VARIANCE).toBe(0.35);
    expect(SINGLE_CUP_ROUND_SEQUENCE).toEqual(CUP_ROUND_SEQUENCE);
    expect(DOUBLE_CUP_ROUND_SEQUENCE).toContain("BRACKET_RESET");
    expect(CUP_ROUND_LABELS.PRELIMINARY).toBe("Preliminary round");
    expect(EAST_ASIA_CUP_ROUND_SEQUENCE[0]).toBe("QUALIFYING");
    expect(EAST_ASIA_CUP_ROUND_LABELS.QUALIFYING).toBe("Qualifying round");
    expect(CONFERENCE_CUP_ROUND_SEQUENCE).toContain("ROUND_OF_32");
    expect(CONFERENCE_CUP_ROUND_LABELS.ROUND_OF_32).toBe("Round of 32");
    expect(CONFERENCE_STAGE_SEQUENCE.EAST_WEST).toContain("ROUND_OF_16");
    expect(CONFERENCE_STAGE_LABELS.PLAYOFF).toBe("Playoffs");
    expect(DIVISIONAL_STAGE_LABELS).toBe(CONFERENCE_STAGE_LABELS);
  });

  it("delegates ratings and expected-goals helpers", () => {
    const ratings = ratingsFor(ASEAN_TEAMS[0]);
    expect(ratings.overall).toBeGreaterThan(50);
    expect(expectedGoals(ASEAN_TEAMS[0], ASEAN_TEAMS[1])).toBeGreaterThan(0);
  });
});

describe("league adapter", () => {
  it("creates, mutates, and summarizes round-robin and tiered leagues", () => {
    const league = createLeague("adapter-league");
    expect(league.teams).toHaveLength(11);
    expect(leagueInfo(league).matchesTotal).toBe(55);
    expect(leagueStandings(league)).toHaveLength(11);

    const oneMatch = simulateLeagueMatch(league, 0, 0);
    expect(oneMatch.rounds[0].matches[0].firstGoals).toBeTypeOf("number");
    const oneRound = simulateLeagueRound(league, 0);
    expect(
      oneRound.rounds[0].matches.every(
        (match) => typeof match.firstGoals === "number",
      ),
    ).toBe(true);
    const complete = simulateWholeLeague(league);
    expect(leagueInfo(complete).complete).toBe(true);
    expect(leagueStandings(complete).every((row) => row.played === 10)).toBe(
      true,
    );

    const tiered = createTieredLeague("adapter-tiered");
    expect(tiered.tier1.teams).toHaveLength(6);
    const tierRound = simulateTieredLeagueRound(tiered, 0);
    expect(tierRound.tier1.rounds[0].matches[0].firstGoals).toBeTypeOf(
      "number",
    );
    const tierComplete = simulateWholeTieredLeague(tiered);
    const tierInfo = tieredLeagueInfo(tierComplete);
    expect(tierInfo.matchesPlayed).toBe(50);
    expect(tierInfo.complete).toBe(true);
  });
});

describe("ASEAN cup adapter", () => {
  it.each([
    ["single", () => createSingleEliminationCup("adapter-single")],
    ["double", () => createDoubleEliminationCup("adapter-double")],
  ] as const)("covers the %s elimination API", (_label, create) => {
    const cup = create();
    expect(createCup("adapter-default").format).toBe("CUP");
    expect(cupRoundSequence(cup).length).toBeGreaterThanOrEqual(4);
    const ready = Object.values(cup.matches).find(
      (match) => match.firstTeamId && match.secondTeamId,
    );
    expect(ready).toBeDefined();
    expect(cupMatchReady(ready!)).toBe(true);

    const oneMatch = simulateCupMatch(cup, ready!.id);
    expect(oneMatch.matches[ready!.id].firstScore).toBeTypeOf("number");
    const oneRound = simulateCupRound(cup, "PRELIMINARY");
    expect(oneRound).not.toEqual(cup);
    const complete = simulateWholeCup(cup);
    const info = cupInfo(complete);
    expect(info.complete).toBe(true);
    expect(info.championTeamId).toBeTruthy();
  });
});

describe("league-phase and top-eight adapter", () => {
  it("covers every league-phase mutator", () => {
    const cup = createLeaguePhaseCup("adapter-phase");
    const groups = leaguePhaseGroups(cup.teams);
    expect(groups).toHaveLength(2);
    expect(groups[0].teams).toHaveLength(6);

    const oneMatch = simulateLeaguePhaseMatch(cup, 0, 0);
    expect(oneMatch.league.rounds[0].matches[0].firstGoals).toBeTypeOf(
      "number",
    );
    const oneRound = simulateLeaguePhaseRound(cup, 0);
    expect(
      oneRound.league.rounds[0].matches.every(
        (match) => typeof match.firstGoals === "number",
      ),
    ).toBe(true);
    const leagueDone = simulateWholeLeaguePhase(cup);
    const tieIndex = leagueDone.ties.findIndex(
      (tie) => tie.legs[0].firstTeamId && tie.legs[0].secondTeamId,
    );
    const tie = leagueDone.ties[tieIndex];
    const oneLeg = simulateLeaguePhaseLeg(leagueDone, tie.id, 0);
    expect(oneLeg.ties[tieIndex].legs[0].firstGoals).toBeTypeOf("number");
    const oneTie = simulateLeaguePhaseTie(leagueDone, tie.id);
    expect(oneTie.ties[tieIndex].winnerTeamId).toBeTruthy();
    const complete = simulateEntireLeaguePhaseKnockout(leagueDone);
    expect(leaguePhaseCupInfo(complete).complete).toBe(true);
  });

  it("covers every top-eight mutator", () => {
    const top = createTopEight("adapter-top8");
    expect(topEightInfo(top).qualifiedCount).toBe(7);
    expect(
      simulateTopEightMatch(top, 0, 0).playoff.rounds[0].matches[0].firstGoals,
    ).toBeTypeOf("number");
    expect(
      simulateTopEightRound(top, 0).playoff.rounds[0].matches.every(
        (match) => typeof match.firstGoals === "number",
      ),
    ).toBe(true);

    const playoffDone = simulateWholeTopEight(top);
    expect(playoffDone.final).toBeDefined();
    const finalMatch = simulateTopEightFinalMatch(playoffDone, 0, 0);
    expect(finalMatch.final?.rounds[0].matches[0].firstGoals).toBeTypeOf(
      "number",
    );
    const finalRound = simulateTopEightFinalRound(playoffDone, 0);
    expect(
      finalRound.final?.rounds[0].matches.every(
        (match) => typeof match.firstGoals === "number",
      ),
    ).toBe(true);
    expect(simulateWholeTopEightFinal(playoffDone).championTeamId).toBeTruthy();
    const entire = simulateEntireTopEight(top);
    expect(topEightInfo(entire).complete).toBe(true);
  });
});

describe("East Asia and conference cup adapter", () => {
  it("covers East Asia constructors and cup mutators", () => {
    expect(createEastAsiaLeague("adapter-ea-league").teams).toHaveLength(20);
    expect(
      createEastAsiaTieredLeague("adapter-ea-tier").tier1.teams,
    ).toHaveLength(10);

    const cup = createEastAsiaCup("adapter-ea-cup");
    const ready = cup.matches.find(
      (match) => match.firstTeamId && match.secondTeamId,
    )!;
    const oneMatch = simulateEastAsiaCupMatch(cup, ready.id);
    expect(
      oneMatch.matches.find((match) => match.id === ready.id)?.firstScore,
    ).toBeTypeOf("number");
    expect(simulateEastAsiaCupRound(cup, "QUALIFYING")).not.toEqual(cup);
    const complete = simulateWholeEastAsiaCup(cup);
    expect(eastAsiaCupInfo(complete).complete).toBe(true);
  });

  it("covers four-conference cup mutators", () => {
    const cup = createFourConferenceCup("adapter-conf-cup");
    expect(cup.teams).toHaveLength(47);
    const ready = cup.matches.find(
      (match) => match.firstTeamId && match.secondTeamId,
    )!;
    const oneMatch = simulateConferenceCupMatch(cup, ready.id);
    expect(
      oneMatch.matches.find((match) => match.id === ready.id)?.firstScore,
    ).toBeTypeOf("number");
    expect(simulateConferenceCupRound(cup, "QUALIFYING")).not.toEqual(cup);
    const complete = simulateWholeConferenceCup(cup);
    expect(conferenceCupInfo(complete).complete).toBe(true);
  });
});

describe("conference championship adapter", () => {
  it.each([
    () => createEastWestConferenceChampionship("adapter-ew"),
    () => createFourConferenceChampionship("adapter-four"),
  ])("covers league and knockout mutators", (create) => {
    const tournament = create();
    const conferenceId = tournament.conferences[0].id;
    const oneMatch = simulateConferenceLeagueMatch(
      tournament,
      conferenceId,
      0,
      0,
    );
    expect(
      oneMatch.conferences[0].league.rounds[0].matches[0].firstGoals,
    ).toBeTypeOf("number");
    expect(simulateConferenceLeagueRound(tournament, 0)).not.toEqual(
      tournament,
    );

    const leagueDone = simulateWholeConferenceLeague(tournament);
    const ready = leagueDone.matches.find(
      (match) => match.firstTeamId && match.secondTeamId,
    )!;
    const oneKnockout = simulateConferenceMatch(leagueDone, ready.id);
    expect(
      oneKnockout.matches.find((match) => match.id === ready.id)?.firstScore,
    ).toBeTypeOf("number");
    expect(simulateConferenceStage(leagueDone, ready.stage)).not.toEqual(
      leagueDone,
    );
    expect(
      simulateEntireConferenceKnockout(leagueDone).championTeamId,
    ).toBeTruthy();
    const complete = simulateWholeConferenceChampionship(tournament);
    expect(conferenceChampionshipInfo(complete).complete).toBe(true);
  });
});

describe("divisional championship adapter", () => {
  it.each([
    () => createEastWestDivisionChampionship("adapter-ew3"),
    () => createEastWestFourDivisionChampionship("adapter-ew4"),
    () => createEastWestTwoDivisionChampionship("adapter-ew2"),
    () => createSouthCentralTwoDivisionChampionship("adapter-sc2"),
  ])("covers divisional league and knockout mutators", (create) => {
    const tournament = create();
    expect(divisionalStageSequence(tournament).length).toBeGreaterThan(1);
    const conference = tournament.conferences[0];
    const division = conference.divisions[0];
    const oneMatch = simulateDivisionalLeagueMatch(
      tournament,
      conference.id,
      division.id,
      0,
      0,
    );
    expect(
      oneMatch.conferences[0].divisions[0].league.rounds[0].matches[0]
        .firstGoals,
    ).toBeTypeOf("number");
    expect(simulateDivisionalLeagueRound(tournament, 0)).not.toEqual(
      tournament,
    );

    const leagueDone = simulateWholeDivisionalLeague(tournament);
    const ready = leagueDone.matches.find(
      (match) => match.firstTeamId && match.secondTeamId,
    )!;
    const oneKnockout = simulateDivisionalMatch(leagueDone, ready.id);
    expect(
      oneKnockout.matches.find((match) => match.id === ready.id)?.firstScore,
    ).toBeTypeOf("number");
    expect(simulateDivisionalStage(leagueDone, ready.stage)).not.toEqual(
      leagueDone,
    );
    expect(
      simulateEntireDivisionalKnockout(leagueDone).championTeamId,
    ).toBeTruthy();
    const complete = simulateWholeDivisionalChampionship(tournament);
    expect(divisionalChampionshipInfo(complete).complete).toBe(true);
  });
});
