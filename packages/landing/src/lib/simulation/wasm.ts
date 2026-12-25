import type * as FootballChampionshipWasm from "@open.football.championship/simulation-wasm";

type WasmModule = typeof FootballChampionshipWasm;

let wasmModule: WasmModule | null = null;
let wasmPromise: Promise<WasmModule> | null = null;

export const initSimulationWasm = (): Promise<WasmModule> => {
  if (wasmModule) return Promise.resolve(wasmModule);
  wasmPromise ??= import("@open.football.championship/simulation-wasm").then(
    async (mod) => {
      await mod.default();
      wasmModule = mod;
      return mod;
    },
  );
  return wasmPromise;
};

export const simulationWasm = (): WasmModule => {
  if (!wasmModule) {
    throw new Error(
      "football championship WASM is not initialized yet. Wait for useSimulationWasmReady() before rendering the simulator.",
    );
  }
  return wasmModule;
};
