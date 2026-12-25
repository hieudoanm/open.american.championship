import type * as FootballChampionshipWasm from "@open.football.championship/simulation-wasm";

type WasmModule = typeof FootballChampionshipWasm;

let wasmModule: WasmModule | null = null;
let wasmPromise: Promise<WasmModule> | null = null;

export const initSimulationWasm = (): Promise<WasmModule> => {
  if (wasmModule) return Promise.resolve(wasmModule);
  wasmPromise ??= import("@open.football.championship/simulation-wasm").then(
    async (mod) => {
      // The web build exposes wasm-bindgen's async init as `default`; the
      // Node build (used by vitest) auto-initializes on import and exposes
      // `default` as the CommonJS module object instead.
      const init = (mod as { default?: unknown }).default;
      if (typeof init === "function") await init();
      wasmModule = mod;
      return mod;
    },
  );
  return wasmPromise;
};

export const simulationWasm = (): WasmModule => {
  if (!wasmModule) {
    throw new Error(
      "FIFA World Cup engine WASM is not initialized yet. Wait for useSimulationWasmReady() before rendering the simulator.",
    );
  }
  return wasmModule;
};
