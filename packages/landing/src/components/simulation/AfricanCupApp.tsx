"use client";

import {
  AFRICAN_CUP_AUTO_SEEDS,
  AFRICAN_CUP_ROUND_LABELS,
  AFRICAN_CUP_ROUND_SEQUENCE,
  africanCupInfo,
  createAfricanCup,
  simulateAfricanCupMatch,
  simulateAfricanCupRound,
  simulateWholeAfricanCup,
} from "@/lib/simulation";
import FootballCupApp, { type FootballCupConfig } from "./FootballCupApp";

const AFRICAN_CUP_CONFIG: FootballCupConfig = {
  storageKey: "caf-championship-cup-v1",
  defaultSeed: "caf-championship-cup-2026",
  filePrefix: "caf-championship-cup",
  seedPrefix: "caf-championship-cup",
  autoSeeds: AFRICAN_CUP_AUTO_SEEDS,
  description:
    "The field covers all 54 CAF member associations. Seeds 1–10 advance directly to the round of 32; seeds 11–54 contest 22 qualifying ties (highest vs lowest) whose winners fill the remaining round-of-32 slots.",
  roundSequence: AFRICAN_CUP_ROUND_SEQUENCE,
  roundLabels: AFRICAN_CUP_ROUND_LABELS,
  createCup: createAfricanCup,
  cupInfo: africanCupInfo,
  simulateMatch: simulateAfricanCupMatch,
  simulateRound: simulateAfricanCupRound,
  simulateWhole: simulateWholeAfricanCup,
};

export default function AfricanCupApp() {
  return <FootballCupApp config={AFRICAN_CUP_CONFIG} />;
}
