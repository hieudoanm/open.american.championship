#!/usr/bin/env node
// Ensure crates/football-championship-wasm/pkg exists (building it if missing),
// then verify the workspace package resolves. The landing imports
// `@open.football.championship/simulation-wasm`; Turbopack bundles the glue +
// wasm asset.

import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkgDir = join(here, "../../../crates/football-championship-wasm/pkg");
const wasm = join(pkgDir, "football_championship_wasm_bg.wasm");
const glue = join(pkgDir, "football_championship_wasm.js");

if (!existsSync(wasm) || !existsSync(glue)) {
  console.log(
    "football-championship-wasm pkg missing — building (cargo + wasm-bindgen)…",
  );
  execSync("./crates/football-championship-wasm/scripts/build-wasm.sh", {
    stdio: "inherit",
    cwd: join(here, "../../.."),
  });
}
if (!existsSync(wasm) || !existsSync(glue)) {
  console.error("failed to produce crates/football-championship-wasm/pkg");
  process.exit(1);
}
console.log("wasm pkg ready:", pkgDir);
