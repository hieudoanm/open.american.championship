import assert from 'node:assert/strict';
import * as wasm from '../pkg-node/american_champion_wasm.js';

assert.equal(wasm.wasmVersion(), '0.1.0');
assert.equal(wasm.getAmericanTeamCount(), 51);
assert.equal(wasm.getRankingSnapshotDate(), '2026-11-18');
assert.equal(wasm.getAmericanTeams().length, 51);

const cup = wasm.simulateWholeAmericanCupFromSeed();
assert.equal(cup.status, 'COMPLETED');
assert.equal(cup.championTeamId, 'fifa-43899');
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
assert.equal(four.championTeamId, 'fifa-43924');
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
assert.equal(three.championTeamId, 'fifa-43911');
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
const cupAfterQualifying = wasm.simulateAmericanCupRound(initialCup, 'QUALIFYING');
assert.equal(
  cupAfterQualifying.matches.filter((match) => match.round === 'QUALIFYING' && match.status === 'COMPLETED').length,
  19
);
const cupAfterWhole = wasm.simulateWholeAmericanCup(cupAfterQualifying);
assert.equal(cupAfterWhole.status, 'COMPLETED');
assert.equal(cupAfterWhole.championTeamId, cup.championTeamId);
assert.deepEqual(cupAfterWhole, cup);

const teams = wasm.getAmericanTeams();

assert.equal(wasm.hashString('american'), 3499186239);
const rng = wasm.createRng('american-championship-cup-2026:amcup-q-1');
assert.ok(Math.abs(rng.next() - 0.40781512460671365) < 1e-15);
assert.equal(wasm.pick(rng, ['a', 'b', 'c']), 'c');
assert.equal(wasm.getRankingSource(), 'https://api.fifa.com/api/v3/fifarankings/rankings/rankingsbyschedule?rankingScheduleId=FRS_Male_Football_20261118&language=en');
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
  'american-championship-cup-2026',
  0.35,
  true
);
assert.equal(directScore.firstGoals, 1);
assert.equal(directScore.secondGoals, 0);
assert.equal(directScore.expectedGoalsFirst, 2.96);
assert.equal(directScore.expectedGoalsSecond, 0.65);
assert.equal(directScore.winnerSide, 'FIRST');
assert.equal(directScore.decidedBy, 'REGULATION');
assert.deepEqual(wasm.ratingsFor(firstCupTeam), wasm.ratingsFor(firstCupTeam));

const schedule = wasm.roundRobinSchedule(teams.slice(0, 13).map((team) => team.id));
assert.equal(schedule.length, 13);
assert.equal(schedule[0].pairings.length, 6);
assert.equal(typeof schedule[0].byeTeamId, 'string');
const league = wasm.createLeague(teams.slice(0, 13), 'wasm-smoke-league', 'WASM Smoke League');
const completedLeague = wasm.simulateWholeLeague(league);
assert.equal(wasm.leagueInfo(completedLeague).complete, true);
assert.equal(wasm.leagueStandings(completedLeague).length, 13);
assert.equal(wasm.leagueChampion(completedLeague).id, wasm.leagueStandings(completedLeague)[0].teamId);

const initialFour = wasm.createAmericanDivisionalLeague();
const fourLeaguesComplete = wasm.simulateWholeDivisionalLeague(initialFour);
assert.equal(wasm.divisionalLeagueInfo(fourLeaguesComplete).leagueComplete, true);
const fourAfterWhole = wasm.simulateEntireDivisionalKnockout(fourLeaguesComplete);
assert.deepEqual(fourAfterWhole, four);

const initialThree = wasm.createAmericanThreeDivisionLeague();
const threeLeaguesComplete = wasm.simulateWholeThreeDivisionLeague(initialThree);
assert.equal(wasm.threeDivisionLeagueInfo(threeLeaguesComplete).leagueComplete, true);
const threeAfterWhole = wasm.simulateEntireThreeDivisionKnockout(threeLeaguesComplete);
assert.deepEqual(threeAfterWhole, three);

const movement = wasm.threeDivisionMovement(three, 'A');
assert.equal(movement.championshipTeamIds.length, 8);
assert.equal(movement.championshipPlayoffTeamIds.length, 4);
assert.equal(movement.relegatedTeamIds.length, 3);

console.log('american-champion-wasm smoke test passed');
