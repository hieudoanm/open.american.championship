"use client";

import {
  OCEANIA_CUP_AUTO_SEEDS,
  OCEANIA_CUP_ROUND_LABELS,
  OCEANIA_CUP_ROUND_SEQUENCE,
  createOceaniaCup,
  oceaniaCupInfo,
  simulateOceaniaCupMatch,
  simulateOceaniaCupRound,
  simulateWholeOceaniaCup,
} from "@/lib/simulation";
import FootballCupApp, { type FootballCupConfig } from "./FootballCupApp";

const OCEANIA_CUP_CONFIG: FootballCupConfig = {
  storageKey: "ofc-championship-cup-v1",
  defaultSeed: "ofc-championship-cup-2026",
  filePrefix: "ofc-championship-cup",
  seedPrefix: "ofc-championship-cup",
  autoSeeds: OCEANIA_CUP_AUTO_SEEDS,
  directEntryLabel: "Quarter-finals",
  description:
    "The field covers all 13 OFC member associations, including Tuvalu and Kiribati as explicitly estimated non-FIFA-ranked entries. Seeds 1–3 advance directly to the quarter-finals; seeds 4–13 contest five qualifying ties (highest vs lowest) whose winners complete the eight-team quarter-final bracket.",
  roundSequence: OCEANIA_CUP_ROUND_SEQUENCE,
  roundLabels: OCEANIA_CUP_ROUND_LABELS,
  createCup: createOceaniaCup,
  cupInfo: oceaniaCupInfo,
  simulateMatch: simulateOceaniaCupMatch,
  simulateRound: simulateOceaniaCupRound,
  simulateWhole: simulateWholeOceaniaCup,
};

export default function OceaniaCupApp() {
  return <FootballCupApp config={OCEANIA_CUP_CONFIG} />;
}
