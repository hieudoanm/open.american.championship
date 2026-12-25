// Double-elimination cup adapter. Bracket creation, dependency resolution,
// round simulation, champion computation, and team status come from Rust/WASM.

import cupParticipants from "@/data/europe_participants128.json";
import { simulationWasm } from "@/lib/simulation/wasm";
import type { Participant } from "../participants";
import type { RatedClub } from "./league";

export const DE_CLUBS = 128;
const W_ROUNDS = 7;
const L_ROUNDS = 12;

export interface DeClub extends RatedClub {
  seed: number;
}

export type SlotRef =
  | { kind: "seed"; seed: number }
  | {
      kind: "winner" | "loser";
      bracket: "W" | "L";
      round: number;
      match: number;
    };

export interface DeMatch {
  home: number | null;
  away: number | null;
  homeSource: SlotRef;
  awaySource: SlotRef;
  homeGoals: number | null;
  awayGoals: number | null;
  penHome: number | null;
  penAway: number | null;
  decidedBy: "REGULATION" | "EXTRA_TIME" | "PENALTIES" | null;
}

export interface DeRound {
  name: string;
  matches: DeMatch[];
}

export interface DoubleElim {
  seed: number;
  clubs: DeClub[];
  winners: DeRound[];
  losers: DeRound[];
  /** Grand final: index 0 always exists; index 1 is the bracket-reset game. */
  final: DeMatch[];
}

export interface DeTeamStatus {
  club: number;
  losses: number;
  eliminated: boolean;
  champion: boolean;
  matchesPlayed: number;
}

export interface DoubleElimInfo {
  seed: number;
  matchesPlayed: number;
  matchesTotal: number;
  complete: boolean;
  championClub: number | null;
  champion: string | null;
}

function parse<T>(json: string): T {
  return JSON.parse(json) as T;
}

function state(de: DoubleElim): string {
  return JSON.stringify(de);
}

export function doubleElimClubs(): DeClub[] {
  return (cupParticipants as Participant[])
    .slice(0, DE_CLUBS)
    .map((participant, index) => ({
      id: participant.id,
      name: participant.name,
      country: participant.association,
      rating: participant.rating,
      seed: index + 1,
    }));
}

export function createDoubleElim(
  seed: number,
  clubs = doubleElimClubs(),
): DoubleElim {
  return parse(
    simulationWasm().europeCreateDoubleElim(
      BigInt(seed),
      JSON.stringify(clubs),
    ),
  );
}

export function simulateNextRound(de: DoubleElim): DoubleElim {
  return parse(simulationWasm().europeSimulateDoubleElimNextRound(state(de)));
}

export function simulateAll(de: DoubleElim): DoubleElim {
  return parse(simulationWasm().europeSimulateDoubleElimAll(state(de)));
}

export function doubleElimInfo(de: DoubleElim): DoubleElimInfo {
  return parse(simulationWasm().europeDoubleElimInfo(state(de)));
}

export function teamStatus(de: DoubleElim): DeTeamStatus[] {
  return parse(simulationWasm().europeDoubleElimTeamStatus(state(de)));
}

/** Chronological round order across both brackets (display/next-round label). */
export function roundOrder(
  de: DoubleElim,
): { bracket: "W" | "L" | "F"; round: number; label: string }[] {
  const order: { bracket: "W" | "L" | "F"; round: number; label: string }[] =
    [];
  for (let w = 0; w < W_ROUNDS; w += 1) {
    order.push({ bracket: "W", round: w, label: de.winners[w].name });
    if (w === 0) {
      order.push({ bracket: "L", round: 0, label: de.losers[0].name });
    } else {
      order.push({
        bracket: "L",
        round: 2 * w - 1,
        label: de.losers[2 * w - 1].name,
      });
      if (2 * w < L_ROUNDS) {
        order.push({
          bracket: "L",
          round: 2 * w,
          label: de.losers[2 * w].name,
        });
      }
    }
  }
  order.push({ bracket: "F", round: 0, label: "Grand final" });
  return order;
}

/** Winner label helper for display. */
export function matchWinner(m: DeMatch): number | null {
  if (m.homeGoals === null || m.home === null || m.away === null) return null;
  const homeWon =
    m.penHome !== null && m.penAway !== null
      ? m.penHome > m.penAway
      : m.homeGoals > (m.awayGoals as number);
  return homeWon ? m.home : m.away;
}
