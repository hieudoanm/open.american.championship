#!/usr/bin/env bash
set -euo pipefail

CRATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORKSPACE_DIR="$(cd "${CRATE_DIR}/../.." && pwd)"
WASM_FILE="${WORKSPACE_DIR}/target/wasm32-unknown-unknown/release/football_championship_wasm.wasm"

cd "${WORKSPACE_DIR}"
cargo build --release -p football-championship-wasm --target wasm32-unknown-unknown

mkdir -p "${CRATE_DIR}/pkg" "${CRATE_DIR}/pkg-node"
wasm-bindgen "${WASM_FILE}" \
  --out-dir "${CRATE_DIR}/pkg" \
  --target web \
  --typescript
wasm-bindgen "${WASM_FILE}" \
  --out-dir "${CRATE_DIR}/pkg-node" \
  --target nodejs \
  --typescript
printf '{ "type": "commonjs" }\n' > "${CRATE_DIR}/pkg-node/package.json"
