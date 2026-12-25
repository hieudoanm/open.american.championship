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

// Exercise the CAF championship APIs from the same unified module.
assert.equal(wasm.getAfricanTeamCount(), 54);
assert.equal(wasm.getAfricanTeams().length, 54);
assert.equal(wasm.getAfricanCupConstants().teamCount, 54);
assert.equal(wasm.getAfricanCupConstants().qualifyingMatches, 22);
assert.equal(wasm.getAfricanCupConstants().totalMatches, 53);
assert.equal(wasm.getAfricanDivisionConstants().divisionSize, 18);
assert.equal(wasm.getAfricanDivisionConstants().totalMatchCount, 918);

const africanCup = wasm.simulateWholeAfricanCupFromSeed();
assert.equal(africanCup.status, 'COMPLETED');
assert.equal(africanCup.championTeamId, 'fifa-43854');
assert.equal(africanCup.teams.length, 54);
assert.equal(africanCup.matches.length, 53);
assert.equal(africanCup.rounds.QUALIFYING.length, 22);
assert.equal(africanCup.rounds.ROUND_OF_32.length, 16);
assert.equal(wasm.africanCupInfo(africanCup).matchesPlayed, 53);

const initialAfricanCup = wasm.createAfricanCup();
const africanCupAfterQualifying = wasm.simulateAfricanCupRound(
  initialAfricanCup,
  'QUALIFYING'
);
assert.equal(
  africanCupAfterQualifying.matches.filter(
    (match) => match.round === 'QUALIFYING' && match.status === 'COMPLETED'
  ).length,
  22
);
const africanCupAfterWhole = wasm.simulateWholeAfricanCup(
  africanCupAfterQualifying
);
assert.deepEqual(africanCupAfterWhole, africanCup);

const africanLeague = wasm.simulateWholeAfricanDivisionalLeagueFromSeed();
assert.equal(africanLeague.status, 'COMPLETED');
assert.equal(africanLeague.championTeamId, 'fifa-43855');
assert.equal(africanLeague.divisions.length, 3);
assert.equal(
  africanLeague.divisions.flatMap((division) =>
    division.league.rounds.flatMap((round) => round.matches)
  ).length,
  918
);
assert.deepEqual(
  africanLeague.divisions.map((division) => division.league.rounds.length),
  [34, 34, 34]
);
assert.equal(wasm.africanDivisionalLeagueInfo(africanLeague).playedCount, 918);

const initialAfricanLeague = wasm.createAfricanDivisionalLeague();
const firstAfricanMatch =
  initialAfricanLeague.divisions[0].league.rounds[0].matches[0];
const africanAfterMatch = wasm.simulateAfricanDivisionalMatch(
  initialAfricanLeague,
  'A',
  firstAfricanMatch.id
);
assert.equal(
  africanAfterMatch.divisions[0].league.rounds[0].matches[0].firstGoals !==
    null,
  true
);
const africanAfterRound = wasm.simulateAfricanDivisionalRound(
  africanAfterMatch,
  'A',
  1
);
assert.equal(
  africanAfterRound.divisions[0].league.rounds[0].matches.every(
    (match) => match.firstGoals !== null
  ),
  true
);
const africanAfterDivision = wasm.simulateWholeAfricanDivision(
  africanAfterRound,
  'A'
);
assert.equal(
  wasm.africanDivisionalLeagueInfo(africanAfterDivision).completedDivisions,
  1
);
assert.deepEqual(
  wasm.simulateWholeAfricanDivisionalLeague(africanAfterDivision),
  africanLeague
);

const africanMovement = wasm.africanDivisionalMovement(africanLeague);
assert.deepEqual(
  africanMovement.map((entry) => [
    entry.promotedTeamIds.length,
    entry.relegatedTeamIds.length
  ]),
  [
    [0, 3],
    [3, 3],
    [3, 0]
  ]
);
const africanSeasonTwo = wasm.advanceAfricanDivisionalSeason(africanLeague);
assert.equal(africanSeasonTwo.season, 2);
assert.equal(africanSeasonTwo.status, 'SCHEDULED');
assert.equal(wasm.africanDivisionalLeagueInfo(africanSeasonTwo).playedCount, 0);
const seasonTwoMemberships = africanSeasonTwo.divisions.map(
  (division) => new Set(division.league.teams.map((team) => team.id))
);
assert.ok(
  africanMovement[1].promotedTeamIds.every((id) =>
    seasonTwoMemberships[0].has(id)
  )
);
assert.ok(
  africanMovement[0].relegatedTeamIds.every((id) =>
    seasonTwoMemberships[1].has(id)
  )
);
assert.ok(
  africanMovement[2].promotedTeamIds.every((id) =>
    seasonTwoMemberships[1].has(id)
  )
);
assert.ok(
  africanMovement[1].relegatedTeamIds.every((id) =>
    seasonTwoMemberships[2].has(id)
  )
);

// Exercise the UEFA championship APIs from the same unified module.
assert.equal(wasm.getUefaTeamCount(), 55);
assert.equal(wasm.getUefaTeams().length, 55);
assert.equal(wasm.getUefaTeams()[0].name, 'Spain');
assert.equal(wasm.getUefaCupConstants().teamCount, 55);
assert.equal(wasm.getUefaCupConstants().autoSeeds, 9);
assert.equal(wasm.getUefaCupConstants().qualifyingMatches, 23);
assert.equal(wasm.getUefaCupConstants().totalMatches, 54);
assert.deepEqual(wasm.getUefaDivisionConstants().divisionSizes, [20, 20, 15]);
assert.deepEqual(wasm.getUefaDivisionConstants().divisionRounds, [38, 38, 30]);
assert.deepEqual(wasm.getUefaDivisionConstants().divisionMatchCounts, [
  380, 380, 210
]);
assert.equal(wasm.getUefaDivisionConstants().totalMatchCount, 970);

const uefaCup = wasm.simulateWholeUefaCupFromSeed();
assert.equal(uefaCup.status, 'COMPLETED');
assert.equal(uefaCup.championTeamId, 'fifa-43967');
assert.equal(uefaCup.teams.length, 55);
assert.equal(uefaCup.matches.length, 54);
assert.equal(uefaCup.rounds.QUALIFYING.length, 23);
assert.equal(wasm.uefaCupInfo(uefaCup).matchesPlayed, 54);

const initialUefaCup = wasm.createUefaCup();
const uefaCupAfterQualifying = wasm.simulateUefaCupRound(
  initialUefaCup,
  'QUALIFYING'
);
assert.equal(
  uefaCupAfterQualifying.matches.filter(
    (match) => match.round === 'QUALIFYING' && match.status === 'COMPLETED'
  ).length,
  23
);
const uefaCupAfterWhole = wasm.simulateWholeUefaCup(
  uefaCupAfterQualifying
);
assert.deepEqual(uefaCupAfterWhole, uefaCup);
const firstUefaCupMatch = initialUefaCup.matches.find(
  (match) => match.round === 'QUALIFYING'
);
const uefaCupAfterMatch = wasm.simulateUefaCupMatch(
  initialUefaCup,
  firstUefaCupMatch.id
);
assert.equal(
  uefaCupAfterMatch.matches.find((match) => match.id === firstUefaCupMatch.id)
    .status,
  'COMPLETED'
);

const uefaLeague = wasm.simulateWholeUefaDivisionalLeagueFromSeed();
assert.equal(uefaLeague.status, 'COMPLETED');
assert.equal(uefaLeague.championTeamId, 'fifa-43963');
assert.equal(uefaLeague.divisions.length, 3);
assert.deepEqual(
  uefaLeague.divisions.map((division) => division.league.teams.length),
  [20, 20, 15]
);
assert.deepEqual(
  uefaLeague.divisions.map((division) => division.league.rounds.length),
  [38, 38, 30]
);
assert.equal(
  uefaLeague.divisions.flatMap((division) =>
    division.league.rounds.flatMap((round) => round.matches)
  ).length,
  970
);
assert.equal(wasm.uefaDivisionalLeagueInfo(uefaLeague).playedCount, 970);

const initialUefaLeague = wasm.createUefaDivisionalLeague();
const firstUefaLeagueMatch =
  initialUefaLeague.divisions[0].league.rounds[0].matches[0];
const uefaAfterMatch = wasm.simulateUefaDivisionalMatch(
  initialUefaLeague,
  'A',
  firstUefaLeagueMatch.id
);
assert.equal(
  uefaAfterMatch.divisions[0].league.rounds[0].matches[0].firstGoals !== null,
  true
);
const uefaAfterRound = wasm.simulateUefaDivisionalRound(
  uefaAfterMatch,
  'A',
  1
);
assert.equal(
  uefaAfterRound.divisions[0].league.rounds[0].matches.every(
    (match) => match.firstGoals !== null
  ),
  true
);
const uefaAfterDivision = wasm.simulateWholeUefaDivision(
  uefaAfterRound,
  'A'
);
assert.equal(
  wasm.uefaDivisionalLeagueInfo(uefaAfterDivision).playedCount,
  380
);
const uefaAfterSeason = wasm.simulateWholeUefaDivisionalLeague(
  uefaAfterDivision
);
assert.deepEqual(uefaAfterSeason, uefaLeague);
const uefaMovement = wasm.uefaDivisionMovement(uefaLeague, 'B');
assert.equal(uefaMovement.promotedTeamIds.length, 3);
assert.equal(uefaMovement.relegatedTeamIds.length, 3);
assert.equal(wasm.uefaDivisionalMovement(uefaLeague).length, 3);
const uefaSeasonTwo = wasm.advanceUefaDivisionalSeason(uefaLeague);
assert.equal(uefaSeasonTwo.season, 2);
assert.equal(uefaSeasonTwo.status, 'SCHEDULED');
assert.deepEqual(
  uefaSeasonTwo.divisions.map((division) => division.league.teams.length),
  [20, 20, 15]
);

// Exercise the OFC championship APIs from the same unified module.
assert.equal(wasm.getOceaniaTeamCount(), 13);
assert.equal(wasm.getOceaniaTeams().length, 13);
assert.equal(wasm.getOceaniaTeams()[11].name, 'Tuvalu');
assert.equal(wasm.getOceaniaTeams()[11].rankingType, 'ESTIMATED');
assert.equal(wasm.getOceaniaTeams()[12].name, 'Kiribati');
assert.equal(wasm.getOceaniaTeams()[12].rankingType, 'ESTIMATED');
assert.equal(wasm.getOceaniaCupConstants().teamCount, 13);
assert.equal(wasm.getOceaniaCupConstants().autoSeeds, 3);
assert.equal(wasm.getOceaniaCupConstants().qualifyingMatches, 5);
assert.equal(wasm.getOceaniaCupConstants().totalMatches, 12);
assert.equal(wasm.getOceaniaLeagueConstants().roundCount, 13);
assert.equal(wasm.getOceaniaLeagueConstants().matchCount, 78);

const oceaniaCup = wasm.simulateWholeOceaniaCupFromSeed();
assert.equal(oceaniaCup.status, 'COMPLETED');
assert.equal(oceaniaCup.championTeamId, 'fifa-43978');
assert.equal(oceaniaCup.teams.length, 13);
assert.equal(oceaniaCup.matches.length, 12);
assert.deepEqual(Object.keys(oceaniaCup.rounds), [
  'QUALIFYING',
  'QUARTER_FINALS',
  'SEMI_FINALS',
  'FINAL'
]);
assert.equal(oceaniaCup.rounds.QUALIFYING.length, 5);
assert.equal(oceaniaCup.rounds.QUARTER_FINALS.length, 4);
assert.equal(wasm.oceaniaCupInfo(oceaniaCup).matchesPlayed, 12);

const initialOceaniaCup = wasm.createOceaniaCup();
const oceaniaCupAfterQualifying = wasm.simulateOceaniaCupRound(
  initialOceaniaCup,
  'QUALIFYING'
);
assert.equal(
  oceaniaCupAfterQualifying.matches.filter(
    (match) => match.round === 'QUALIFYING' && match.status === 'COMPLETED'
  ).length,
  5
);
const oceaniaCupAfterWhole = wasm.simulateWholeOceaniaCup(
  oceaniaCupAfterQualifying
);
assert.deepEqual(oceaniaCupAfterWhole, oceaniaCup);

const oceaniaLeague = wasm.simulateWholeOceaniaLeagueFromSeed();
assert.equal(oceaniaLeague.format, 'OCEANIA_LEAGUE');
assert.equal(oceaniaLeague.teams.length, 13);
assert.equal(oceaniaLeague.rounds.length, 13);
assert.equal(
  oceaniaLeague.rounds.flatMap((round) => round.matches).length,
  78
);
assert.equal(wasm.oceaniaLeagueInfo(oceaniaLeague).complete, true);
assert.equal(wasm.oceaniaLeagueInfo(oceaniaLeague).playedCount, 78);
assert.equal(wasm.oceaniaLeagueStandings(oceaniaLeague).length, 13);
assert.equal(
  wasm.oceaniaLeagueStandings(oceaniaLeague)[0].teamId,
  wasm.oceaniaLeagueInfo(oceaniaLeague).championTeamId
);

const initialOceaniaLeague = wasm.createOceaniaLeague();
const firstOceaniaLeagueMatch = initialOceaniaLeague.rounds[0].matches[0];
const oceaniaLeagueAfterMatch = wasm.simulateOceaniaLeagueMatch(
  initialOceaniaLeague,
  firstOceaniaLeagueMatch.id
);
assert.equal(
  oceaniaLeagueAfterMatch.rounds[0].matches[0].firstGoals !== null,
  true
);
const oceaniaLeagueAfterRound = wasm.simulateOceaniaLeagueRound(
  oceaniaLeagueAfterMatch,
  1
);
assert.equal(
  oceaniaLeagueAfterRound.rounds[0].matches.every(
    (match) => match.firstGoals !== null
  ),
  true
);
assert.deepEqual(
  wasm.simulateWholeOceaniaLeague(oceaniaLeagueAfterRound),
  oceaniaLeague
);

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

// Exercise the Europe/Champions League API from the same unified module.
const europeClubs = JSON.parse(wasm.europeDefaultClubsJson());
assert.equal(europeClubs.length, 58);
const europeSwiss = JSON.parse(wasm.europeNewDefaultTournament(42n, false));
assert.equal(europeSwiss.clubs.length, 32);
const europeSwissRound = JSON.parse(
  wasm.europeSimulateRound(
    wasm.europeGenerateRound(JSON.stringify(europeSwiss))
  )
);
assert.equal(
  europeSwissRound.rounds[0].matches.every(
    (match) => match.home_goals !== null
  ),
  true
);
assert.equal(
  JSON.parse(wasm.europeInfo(JSON.stringify(europeSwissRound))).rounds_played,
  1
);

const europeRatedClubs = Array.from({ length: 16 }, (_, index) => ({
  id: `club-${index}`,
  name: `Club ${index}`,
  country: 'Testland',
  rating: 98 - index * 0.2
}));
let europeLeague = JSON.parse(
  wasm.europeNewLeague(JSON.stringify(europeRatedClubs), 42n, false)
);
assert.equal(europeLeague.rounds.length, 15);
for (let round = 0; round < europeLeague.rounds.length; round += 1) {
  europeLeague = JSON.parse(
    wasm.europeSimulateLeagueRound(JSON.stringify(europeLeague), round)
  );
}
assert.equal(
  JSON.parse(wasm.europeLeagueInfo(JSON.stringify(europeLeague))).complete,
  true
);

const europeQualifiers = europeRatedClubs.slice(0, 8).map((club, index) => ({
  ...club,
  rank: index + 1
}));
let europeKnockout = JSON.parse(
  wasm.europeBuildKnockout(42n, JSON.stringify(europeQualifiers))
);
for (const round of ['QF', 'SF', 'F']) {
  europeKnockout = JSON.parse(
    wasm.europeSimulateKoRound(JSON.stringify(europeKnockout), round)
  );
}
assert.equal(
  JSON.parse(wasm.europeKnockoutInfo(JSON.stringify(europeKnockout))).complete,
  true
);

const europeCupClubs = Array.from({ length: 128 }, (_, index) => ({
  id: `cup-club-${index}`,
  name: `Cup Club ${index}`,
  country: 'Testland',
  coefficient: 98 - index * 0.1,
  attack: 98 - index * 0.1,
  defence: 98 - index * 0.1
}));
const europeCup = JSON.parse(
  wasm.europeNewCup(JSON.stringify(europeCupClubs), 42n)
);
const europeCupRound = JSON.parse(
  wasm.europeCupSimulateRound(JSON.stringify(europeCup), 0)
);
assert.equal(
  JSON.parse(wasm.europeCupInfo(JSON.stringify(europeCupRound))).matches_played,
  128
);

const europeDoubleElimClubs = europeCupClubs.map((club, index) => ({
  id: club.id,
  name: club.name,
  country: club.country,
  rating: club.coefficient,
  seed: index + 1
}));
const europeDoubleElim = JSON.parse(
  wasm.europeCreateDoubleElim(42n, JSON.stringify(europeDoubleElimClubs))
);
const europeDoubleElimRound = JSON.parse(
  wasm.europeSimulateDoubleElimNextRound(JSON.stringify(europeDoubleElim))
);
assert.equal(
  JSON.parse(wasm.europeDoubleElimInfo(JSON.stringify(europeDoubleElimRound)))
    .matchesPlayed,
  64
);

console.log('football-championship-wasm smoke test passed');
