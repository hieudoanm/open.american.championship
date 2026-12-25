// Swiss top-eight knockout adapter. Bracket mutation, match simulation, and
// winner propagation are Rust/WASM logic. Small read-only helpers remain here
// purely so the bracket can be rendered without duplicating state.

import { simulationWasm } from "@/lib/simulation/wasm";
import type { RatedClub } from "./league";

export const KO_ROUNDS = ["QF", "SF", "F"] as const;
export type KoRoundName = (typeof KO_ROUNDS)[number];

export interface QualifiedClub extends RatedClub {
  /** Swiss standing rank — 1 is the top seed. */
  rank: number;
}

export type DecidedBy = "REGULATION" | "EXTRA_TIME" | "PENALTIES";

export interface KoLeg {
  home: number | null;
  away: number | null;
  homeGoals: number | null;
  awayGoals: number | null;
  etHome: number | null;
  etAway: number | null;
  penHome: number | null;
  penAway: number | null;
  decidedBy: DecidedBy | null;
}

export interface KoTie {
  id: string;
  round: KoRoundName;
  legs: KoLeg[];
}

export interface Knockout {
  seed: number;
  clubs: QualifiedClub[];
  ties: KoTie[];
}

export interface KnockoutInfo {
  seed: number;
  tiesTotal: number;
  tiesDecided: number;
  legsPlayed: number;
  legsTotal: number;
  complete: boolean;
  champion: string | null;
}

function parse<T>(json: string): T {
  return JSON.parse(json) as T;
}

function state(ko: Knockout): string {
  return JSON.stringify(ko);
}

export function buildKnockout(
  seed: number,
  qualifiers: QualifiedClub[],
): Knockout {
  return parse(
    simulationWasm().europeBuildKnockout(
      BigInt(seed),
      JSON.stringify(qualifiers),
    ),
  );
}

export function simulateKoLeg(
  ko: Knockout,
  tieId: string,
  legIdx: number,
): Knockout {
  return parse(simulationWasm().europeSimulateKoLeg(state(ko), tieId, legIdx));
}

export function simulateKoRound(ko: Knockout, round: KoRoundName): Knockout {
  return parse(simulationWasm().europeSimulateKoRound(state(ko), round));
}

export function recordKoLeg(
  ko: Knockout,
  tieId: string,
  legIdx: number,
  homeGoals: number,
  awayGoals: number,
): Knockout {
  return parse(
    simulationWasm().europeRecordKoLeg(
      state(ko),
      tieId,
      legIdx,
      homeGoals,
      awayGoals,
    ),
  );
}

export function knockoutInfo(ko: Knockout): KnockoutInfo {
  return parse(simulationWasm().europeKnockoutInfo(state(ko)));
}

/** The two participant club indexes of a tie (unordered), if decided. */
export function tieClubs(ko: Knockout, tie: KoTie): [number, number] | null {
  const leg = tie.legs[0];
  if (leg.home === null || leg.away === null) return null;
  return [leg.home, leg.away];
}

/** Goals scored by each participant across both legs. */
export function tieGoals(
  ko: Knockout,
  tie: KoTie,
): { a: number; b: number; clubs: [number, number] } | null {
  const clubs = tieClubs(ko, tie);
  if (!clubs) return null;
  let ga = 0;
  let gb = 0;
  for (const leg of tie.legs) {
    if (leg.homeGoals === null || leg.awayGoals === null) return null;
    if (leg.home === clubs[0]) {
      ga += leg.homeGoals;
      gb += leg.awayGoals;
    } else {
      ga += leg.awayGoals;
      gb += leg.homeGoals;
    }
  }
  return { a: ga, b: gb, clubs };
}

/** Winner club index once the tie is decided, else null. */
export function tieWinner(ko: Knockout, tie: KoTie): number | null {
  const last = tie.legs[tie.legs.length - 1];
  if (last.homeGoals === null || last.awayGoals === null) return null;
  if (last.penHome !== null && last.penAway !== null) {
    return last.penHome > last.penAway
      ? (last.home as number)
      : (last.away as number);
  }
  const goals = tieGoals(ko, tie);
  if (!goals || goals.a === goals.b) return null;
  return goals.a > goals.b ? goals.clubs[0] : goals.clubs[1];
}
