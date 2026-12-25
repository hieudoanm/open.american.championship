#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v cargo-llvm-cov >/dev/null 2>&1; then
  echo "cargo-llvm-cov is required: cargo install cargo-llvm-cov --locked" >&2
  exit 1
fi

cargo llvm-cov test \
  -p football-championship-core \
  --all-targets \
  --summary-only \
  --fail-under-lines 80

cargo llvm-cov test \
  -p football-championship-cli \
  --all-targets \
  --summary-only \
  --fail-under-lines 80

WASM_TOOLCHAIN="nightly-2025-06-01"
if ! rustup toolchain list | grep -q "^${WASM_TOOLCHAIN}"; then
  cat >&2 <<EOF2
${WASM_TOOLCHAIN} is required for wasm-bindgen coverage:
rustup toolchain install ${WASM_TOOLCHAIN} --profile minimal --component llvm-tools --target wasm32-unknown-unknown
EOF2
  exit 1
fi

RUSTUP_BIN="${CARGO_HOME:-$HOME/.cargo}/bin"
if [[ -x "${RUSTUP_BIN}/cargo" && -x "${RUSTUP_BIN}/rustc" ]]; then
  PATH="${RUSTUP_BIN}:$PATH"
fi

if ! command -v wasm-bindgen-test-runner >/dev/null 2>&1; then
  echo "wasm-bindgen-test-runner is required: cargo install wasm-bindgen-cli --version 0.2.131 --locked" >&2
  exit 1
fi

CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUNNER=wasm-bindgen-test-runner \
CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS='-Cinstrument-coverage -Zno-profiler-runtime -Clink-args=--no-gc-sections --cfg=wasm_bindgen_unstable_test_coverage' \
cargo +"${WASM_TOOLCHAIN}" llvm-cov test \
  -p football-championship-wasm \
  --target wasm32-unknown-unknown \
  --test wasm_api \
  --test fifa_wasm_api \
  --test europe_wasm_api \
  --summary-only \
  --fail-under-lines 80
