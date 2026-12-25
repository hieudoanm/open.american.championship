// Thin typed adapter over the unified football-championship WASM exports.
// Competition logic lives in football-championship-core; this file only
// serializes/deserializes JSON state for already-gated client components.

import { initSimulationWasm, simulationWasm } from "@/lib/simulation/wasm";
import type {
  Club,
  Cup,
  CupInfo,
  Round,
  Standing,
  Tournament,
  TournamentInfo,
  TournamentStats,
} from "./types";

export { initSimulationWasm as initEuropeSimulationWasm };

function parse<T>(json: string): T {
  return JSON.parse(json) as T;
}

function serialize(value: unknown): string {
  return JSON.stringify(value);
}

function wasmModule() {
  return simulationWasm();
}

// ---- Swiss tournament ---------------------------------------------------------

export const wasm = {
  defaultClubs: (): Club[] => parse(wasmModule().europeDefaultClubsJson()),
  parseClubsCsv: (csv: string): Club[] =>
    parse(wasmModule().europeParseClubsCsvJson(csv)),
  newDefaultTournament: (seed: number, random: boolean): Tournament =>
    parse(wasmModule().europeNewDefaultTournament(BigInt(seed), random)),
  newTournament: (
    clubsJson: string,
    seed: number,
    random: boolean,
    rounds = 15,
  ): Tournament =>
    parse(
      wasmModule().europeNewTournament(clubsJson, BigInt(seed), random, rounds),
    ),
  generateRound: (state: string): Tournament =>
    parse(wasmModule().europeGenerateRound(state)),
  simulateRound: (state: string): Tournament =>
    parse(wasmModule().europeSimulateRound(state)),
  simulateMatch: (state: string, round: number, m: number): Tournament =>
    parse(wasmModule().europeSimulateMatch(state, round, m)),
  recordResult: (
    state: string,
    round: number,
    m: number,
    h: number,
    a: number,
  ): Tournament =>
    parse(wasmModule().europeRecordResult(state, round, m, h, a)),
  standings: (state: string): Standing[] =>
    parse(wasmModule().europeStandings(state)),
  stats: (state: string): TournamentStats =>
    parse(wasmModule().europeStats(state)),
  info: (state: string): TournamentInfo =>
    parse(wasmModule().europeInfo(state)),
  exportState: (state: string): string => wasmModule().europeExportState(state),
};

// ---- Cup (128-club single elimination) ----------------------------------------

export const cupWasm = {
  newCup: (clubsJson: string, seed: number): Cup =>
    parse(wasmModule().europeNewCup(clubsJson, BigInt(seed))),
  simulateMatch: (state: string, round: number, m: number): Cup =>
    parse(wasmModule().europeCupSimulateMatch(state, round, m)),
  simulateRound: (state: string, round: number): Cup =>
    parse(wasmModule().europeCupSimulateRound(state, round)),
  recordResult: (
    state: string,
    round: number,
    m: number,
    h: number,
    a: number,
  ): Cup => parse(wasmModule().europeCupRecordResult(state, round, m, h, a)),
  info: (state: string): CupInfo => parse(wasmModule().europeCupInfo(state)),
};

// ---- Generic helpers used by other format adapters -----------------------------

export function europeCall<T>(fn: (json: string) => string, state: unknown): T {
  return parse<T>(fn(serialize(state)));
}

export function europeCallWithSeed<T>(
  fn: (seed: bigint, json: string) => string,
  seed: number,
  value: unknown,
): T {
  return parse<T>(fn(BigInt(seed), serialize(value)));
}

// ---- Derived display helpers ---------------------------------------------------

export function currentRound(t: Tournament): Round | null {
  return t.rounds[t.rounds.length - 1] ?? null;
}

export function currentRoundIndex(t: Tournament): number {
  return t.rounds.length;
}

export function playedCount(round: Round): number {
  return round.matches.filter((m) => m.home_goals !== null).length;
}

export function roundComplete(round: Round): boolean {
  return playedCount(round) === round.matches.length;
}

export function ptsLabel(p: number): string {
  return p.toFixed(1);
}
