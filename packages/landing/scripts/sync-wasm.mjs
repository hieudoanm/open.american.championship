#!/usr/bin/env node
// Ensure crates/american-champion-wasm/pkg exists (building it if missing),
// then verify the workspace package resolves. The landing imports
// `@open.american.championship/simulation-wasm`; Turbopack bundles the glue +
// wasm asset.

import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkgDir = join(here, "../../../crates/american-champion-wasm/pkg");
const wasm = join(pkgDir, "american_champion_wasm_bg.wasm");
const glue = join(pkgDir, "american_champion_wasm.js");

if (!existsSync(wasm) || !existsSync(glue)) {
  console.log(
    "american-champion-wasm pkg missing — building (cargo + wasm-bindgen)…",
  );
  execSync("./crates/american-champion-wasm/scripts/build-wasm.sh", {
    stdio: "inherit",
    cwd: join(here, "../../.."),
  });
}
if (!existsSync(wasm) || !existsSync(glue)) {
  console.error("failed to produce crates/american-champion-wasm/pkg");
  process.exit(1);
}
console.log("wasm pkg ready:", pkgDir);
