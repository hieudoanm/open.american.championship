#!/usr/bin/env node
// Mirror canonical JSON snapshots from packages/data into the landing.
// Tolerant: skips snapshots that do not exist yet (pre-data scaffold).

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const landingRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(landingRoot, "../..");
const sourceDir = resolve(repoRoot, "packages/data/json");
const targetDir = resolve(landingRoot, "src/data");
mkdirSync(targetDir, { recursive: true });

for (const name of [
  "fifa_teams.json",
  "rankings.json",
  "american_teams.json",
  "asean_teams.json",
  "asian_teams.json",
  "east_asia_teams.json",
  "conference_teams.json",
  "ranking_metadata.json",
  "europe_participants.json",
  "europe_league_participants.json",
  "europe_participants128.json",
]) {
  const source = resolve(sourceDir, name);
  if (!existsSync(source)) {
    console.log(`skip ${name} (not generated yet)`);
    continue;
  }
  copyFileSync(source, resolve(targetDir, name));
  console.log(`wrote ${resolve(targetDir, name)}`);
}
