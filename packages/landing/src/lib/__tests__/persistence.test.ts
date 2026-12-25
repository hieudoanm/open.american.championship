import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ASSOCIATIONS,
  createTournament,
  defaultConfiguration,
} from "@/lib/fifa-simulation";
import {
  clearTournament,
  loadTournament,
  saveTournament,
} from "../persistence";

describe("persistence", () => {
  beforeEach(async () => {
    await clearTournament();
  });

  it("returns undefined when nothing is stored", async () => {
    await expect(loadTournament()).resolves.toBeUndefined();
  });

  it("saves and loads a tournament round-trip", async () => {
    const tournament = createTournament(
      ASSOCIATIONS,
      defaultConfiguration(2026, "persistence-test"),
    );
    await saveTournament(tournament);
    const loaded = await loadTournament();
    expect(loaded?.id).toBe(tournament.id);
    expect(loaded?.randomSeed).toBe("persistence-test");
    expect(Object.keys(loaded?.entries ?? {})).toHaveLength(211);
  });

  it("clears the stored tournament", async () => {
    const tournament = createTournament(
      ASSOCIATIONS,
      defaultConfiguration(2026, "persistence-test"),
    );
    await saveTournament(tournament);
    await clearTournament();
    await expect(loadTournament()).resolves.toBeUndefined();
  });

  describe("error paths", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    const stubFailingOpen = (withError: boolean) => {
      vi.stubGlobal("indexedDB", {
        open: () => {
          const request = {
            error: withError ? new Error("idb-open-failed") : null,
          };
          queueMicrotask(() => {
            (
              request as unknown as {
                onerror?: () => void;
              }
            ).onerror?.();
          });
          return request;
        },
      });
    };

    it("rejects when IndexedDB open fails with an error", async () => {
      stubFailingOpen(true);
      await expect(loadTournament()).rejects.toThrow("idb-open-failed");
    });

    it("rejects when IndexedDB open fails without an error", async () => {
      stubFailingOpen(false);
      await expect(loadTournament()).rejects.toThrow(
        "Unable to open IndexedDB",
      );
    });
  });
});
