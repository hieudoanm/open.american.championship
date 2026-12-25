import assert from 'node:assert/strict';
import * as wasm from '../pkg-node/football_championship_wasm.js';

assert.equal(wasm.wasmVersion(), '0.0.1');
assert.equal(wasm.getAmericanTeamCount(), 51);
assert.equal(wasm.getRankingSnapshotDate(), '2026-11-18');
assert.equal(wasm.getAmericanTeams().length, 51);

const cup = wasm.simulateWholeAmericanCupFromSeed();
assert.equal(cup.status, 'COMPLETED');
assert.equal(cup.championTeamId, 'fifa-43927');
assert.equal(cup.matches.length, 50);
assert.deepEqual(Object.keys(cup.rounds), [
  'QUALIFYING',
  'ROUND_OF_32',
  'ROUND_OF_16',
  'QUARTER_FINALS',
  'SEMI_FINALS',
  'FINAL'
]);
assert.equal(cup.rounds.QUALIFYING.length, 19);
assert.equal(cup.rounds.FINAL.length, 1);

const four = wasm.simulateWholeAmericanDivisionalLeagueFromSeed();
assert.equal(four.status, 'COMPLETED');
assert.equal(four.championTeamId, 'fifa-43922');
assert.equal(four.matches.length, 26);
assert.equal(four.divisions.length, 4);
assert.equal(
  four.divisions.flatMap((division) =>
    division.league.rounds.flatMap((round) => round.matches)
  ).length,
  300
);
assert.equal(four.divisions[0].league.championTeamId, null);
assert.equal(four.divisions[3].league.rounds[0].byeTeamId, null);

const three = wasm.simulateWholeAmericanThreeDivisionLeagueFromSeed();
assert.equal(three.status, 'COMPLETED');
assert.equal(three.championTeamId, 'fifa-43922');
assert.equal(three.matches.length, 24);
assert.equal(three.divisions.length, 3);
assert.equal(
  three.divisions.flatMap((division) =>
    division.league.rounds.flatMap((round) => round.matches)
  ).length,
  411
);
assert.deepEqual(
  three.matches.slice(-3).map((match) => match.matchNumber),
  [22, 22, 22]
);

// Exercise JavaScript-object deserialization and stepwise state transitions, not
// just seed convenience constructors.
const initialCup = wasm.createAmericanCup();
const cupAfterQualifying = wasm.simulateAmericanCupRound(
  initialCup,
  'QUALIFYING'
);
assert.equal(
  cupAfterQualifying.matches.filter(
    (match) => match.round === 'QUALIFYING' && match.status === 'COMPLETED'
  ).length,
  19
);
const cupAfterWhole = wasm.simulateWholeAmericanCup(cupAfterQualifying);
assert.equal(cupAfterWhole.status, 'COMPLETED');
assert.equal(cupAfterWhole.championTeamId, cup.championTeamId);
assert.deepEqual(cupAfterWhole, cup);

const teams = wasm.getAmericanTeams();

assert.equal(wasm.hashString('american'), 3499186239);
const rng = wasm.createRng('football-championship-cup-2026:amcup-q-1');
assert.ok(Math.abs(rng.next() - 0.49691679771058261) < 1e-15);
assert.equal(wasm.pick(rng, ['a', 'b', 'c']), 'a');
assert.equal(
  wasm.getRankingSource(),
  'https://api.fifa.com/api/v3/fifarankings/rankings/rankingsbyschedule?rankingScheduleId=FRS_Male_Football_20261118&language=en'
);
assert.equal(wasm.getDefaultMatchVariance(), 0.35);
assert.equal(wasm.getAmericanCupConstants().totalMatches, 50);
assert.equal(wasm.getFourDivisionConstants().knockoutMatchCount, 26);
assert.equal(wasm.getThreeDivisionConstants().knockoutMatchCount, 24);

const firstCupTeam = teams.find((team) => team.id === 'fifa-43901');
const secondCupTeam = teams.find((team) => team.id === 'fifa-20002');
const directScore = wasm.simulateMatch(
  firstCupTeam,
  secondCupTeam,
  'amcup-q-1',
  'football-championship-cup-2026',
  0.35,
  true
);
assert.equal(directScore.firstGoals, 2);
assert.equal(directScore.secondGoals, 1);
assert.equal(directScore.expectedGoalsFirst, 3.14);
assert.equal(directScore.expectedGoalsSecond, 0.4);
assert.equal(directScore.winnerSide, 'FIRST');
assert.equal(directScore.decidedBy, 'REGULATION');
assert.deepEqual(wasm.ratingsFor(firstCupTeam), wasm.ratingsFor(firstCupTeam));

const schedule = wasm.roundRobinSchedule(
  teams.slice(0, 13).map((team) => team.id)
);
assert.equal(schedule.length, 13);
assert.equal(schedule[0].pairings.length, 6);
assert.equal(typeof schedule[0].byeTeamId, 'string');
const league = wasm.createLeague(
  teams.slice(0, 13),
  'wasm-smoke-league',
  'WASM Smoke League'
);
const completedLeague = wasm.simulateWholeLeague(league);
assert.equal(wasm.leagueInfo(completedLeague).complete, true);
assert.equal(wasm.leagueStandings(completedLeague).length, 13);
assert.equal(
  wasm.leagueChampion(completedLeague).id,
  wasm.leagueStandings(completedLeague)[0].teamId
);

const initialFour = wasm.createAmericanDivisionalLeague();
const fourLeaguesComplete = wasm.simulateWholeDivisionalLeague(initialFour);
assert.equal(
  wasm.divisionalLeagueInfo(fourLeaguesComplete).leagueComplete,
  true
);
const fourAfterWhole =
  wasm.simulateEntireDivisionalKnockout(fourLeaguesComplete);
assert.deepEqual(fourAfterWhole, four);

const initialThree = wasm.createAmericanThreeDivisionLeague();
const threeLeaguesComplete =
  wasm.simulateWholeThreeDivisionLeague(initialThree);
assert.equal(
  wasm.threeDivisionLeagueInfo(threeLeaguesComplete).leagueComplete,
  true
);
const threeAfterWhole =
  wasm.simulateEntireThreeDivisionKnockout(threeLeaguesComplete);
assert.deepEqual(threeAfterWhole, three);

const movement = wasm.threeDivisionMovement(three, 'A');
assert.equal(movement.championshipTeamIds.length, 8);
assert.equal(movement.championshipPlayoffTeamIds.length, 4);
assert.equal(movement.relegatedTeamIds.length, 3);

// The unified engine also exposes the Asian championship JSON API from the
// same WebAssembly module.
const asianMetadata = JSON.parse(wasm.ranking_metadata_json());
assert.equal(asianMetadata.aseanTeamCount, 11);
assert.equal(asianMetadata.asianTeamCount, 46);
assert.equal(asianMetadata.eastAsiaTeamCount, 20);
assert.equal(asianMetadata.conferenceTeamCount, 47);
assert.equal(JSON.parse(wasm.asean_teams_json()).length, 11);
assert.equal(JSON.parse(wasm.asian_teams_json()).length, 46);
assert.equal(JSON.parse(wasm.east_asia_teams_json()).length, 20);
assert.equal(JSON.parse(wasm.conference_teams_json()).length, 47);

const asianLeague = JSON.parse(wasm.new_league('wasm-smoke-asian-league', ''));
assert.equal(asianLeague.teams.length, 11);
assert.equal(asianLeague.rounds.length, 11);
const asianLeagueComplete = JSON.parse(
  wasm.simulate_whole_league_json(JSON.stringify(asianLeague), 0.35)
);
assert.equal(
  JSON.parse(wasm.league_info_json(JSON.stringify(asianLeagueComplete)))
    .complete,
  true
);
assert.equal(
  JSON.parse(wasm.league_standings_json(JSON.stringify(asianLeagueComplete)))
    .length,
  11
);

const asianCup = JSON.parse(wasm.new_cup('wasm-smoke-asian-cup', ''));
const asianCupComplete = JSON.parse(
  wasm.simulate_whole_cup_json(JSON.stringify(asianCup), 0.35)
);
assert.equal(
  JSON.parse(wasm.cup_info_json(JSON.stringify(asianCupComplete))).complete,
  true
);

// Exercise the FIFA Open World Cup API from the same unified module.
const fifaAssociations = wasm.fifaGetAssociations();
assert.equal(fifaAssociations.length, 211);
assert.equal(fifaAssociations[0].name, 'Spain');
assert.equal(wasm.fifaGetRankingSnapshotDate(), '2026-11-18');
const fifaConfig = wasm.fifaDefaultConfiguration(2026, 'wasm-smoke-fifa');
const fifaInitial = wasm.fifaCreateTournament(fifaAssociations, fifaConfig);
assert.equal(Object.keys(fifaInitial.matches).length, 210);
assert.equal(fifaInitial.currentRound, 'PRELIMINARY');
assert.equal(wasm.fifaValidateTournament(fifaInitial).valid, true);
const fifaAfterPreliminary = wasm.fifaSimulateRound(
  fifaInitial,
  fifaAssociations,
  'PRELIMINARY'
);
assert.equal(
  Object.values(fifaAfterPreliminary.matches).filter(
    (match) => match.status === 'COMPLETED'
  ).length,
  83
);
assert.equal(fifaAfterPreliminary.currentRound, 'ROUND_128');
assert.equal(
  wasm.fifaValidateTournament(fifaAfterPreliminary).counts.eliminated,
  83
);

const fifaDivisionConstants = wasm.fifaDivisionalLeagueConstants();
assert.equal(fifaDivisionConstants.divisionCount, 11);
assert.equal(fifaDivisionConstants.firstSeasonMatchCount, 3910);
const fifaDivisions = wasm.fifaCreateDivisionalLeague(
  fifaAssociations,
  'wasm-smoke-fifa-divisions'
);
assert.equal(wasm.fifaDivisionalLeagueInfo(fifaDivisions).matchCount, 3910);
const fifaDivisionAfterRound = wasm.fifaSimulateDivisionalRound(
  fifaDivisions,
  1,
  1,
  0.35
);
assert.equal(
  wasm.fifaDivisionalLeagueInfo(fifaDivisionAfterRound).playedCount,
  10
);
assert.equal(
  wasm.fifaLeagueStandings(fifaDivisionAfterRound.divisions[0].league).length,
  20
);

console.log('football-championship-wasm smoke test passed');
