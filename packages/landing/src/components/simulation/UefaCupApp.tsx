"use client";

import {
  UEFA_CUP_AUTO_SEEDS,
  UEFA_CUP_ROUND_LABELS,
  UEFA_CUP_ROUND_SEQUENCE,
  createUefaCup,
  simulateUefaCupMatch,
  simulateUefaCupRound,
  simulateWholeUefaCup,
  uefaCupInfo,
} from "@/lib/simulation";
import FootballCupApp, { type FootballCupConfig } from "./FootballCupApp";

const UEFA_CUP_CONFIG: FootballCupConfig = {
  storageKey: "uefa-championship-cup-v1",
  defaultSeed: "uefa-championship-cup-2026",
  filePrefix: "uefa-championship-cup",
  seedPrefix: "uefa-championship-cup",
  autoSeeds: UEFA_CUP_AUTO_SEEDS,
  description:
    "The field covers all 55 UEFA member associations. Seeds 1–9 advance directly to the round of 32; seeds 10–55 contest 23 qualifying ties (highest vs lowest) whose winners fill the remaining round-of-32 slots.",
  roundSequence: UEFA_CUP_ROUND_SEQUENCE,
  roundLabels: UEFA_CUP_ROUND_LABELS,
  createCup: createUefaCup,
  cupInfo: uefaCupInfo,
  simulateMatch: simulateUefaCupMatch,
  simulateRound: simulateUefaCupRound,
  simulateWhole: simulateWholeUefaCup,
};

export default function UefaCupApp() {
  return <FootballCupApp config={UEFA_CUP_CONFIG} />;
}
