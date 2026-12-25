"use client";

import type { Dispatch, FC, SetStateAction } from "react";
import {
  PiArrowCounterClockwise,
  PiDiceFive,
  PiDownloadSimple,
  PiFastForward,
  PiPause,
  PiPlay,
  PiTrophy,
} from "react-icons/pi";
import { ROUND_LABELS, validateTournament } from "@/lib/fifa-simulation";
import type { SimulationSettings, Tournament } from "@/lib/fifa-simulation";

interface ControlsProps {
  tournament: Tournament;
  animating: boolean;
  animationSpeed: number;
  animationsEnabled: boolean;
  seedDraft: string;
  error?: string;
  onSeedDraftChange: Dispatch<SetStateAction<string>>;
  onSpeedChange: (speed: number) => void;
  onAnimationsEnabledChange: (enabled: boolean) => void;
  onSettingsChange: (settings: SimulationSettings) => void;
  onSimulateRound: () => void;
  onPause: () => void;
  onSimulateTournament: () => void;
  onResetRound: () => void;
  onResetTournament: () => void;
  onRandomize: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
}

const SELECT = "select select-sm";

const Controls: FC<ControlsProps> = ({
  tournament,
  animating,
  animationSpeed,
  animationsEnabled,
  seedDraft,
  error,
  onSeedDraftChange,
  onSpeedChange,
  onAnimationsEnabledChange,
  onSettingsChange,
  onSimulateRound,
  onPause,
  onSimulateTournament,
  onResetRound,
  onResetTournament,
  onRandomize,
  onExportJson,
  onExportCsv,
}) => {
  const settings = tournament.configuration.settings;
  const validation = validateTournament(tournament);
  const currentIds = tournament.rounds[tournament.currentRound];
  const doneInRound = currentIds.filter(
    (id) => tournament.matches[id]?.status === "COMPLETED",
  ).length;
  const completedTotal = Object.values(tournament.matches).filter(
    (match) => match.status === "COMPLETED",
  ).length;
  const champion = tournament.championEntryId
    ? tournament.entries[tournament.championEntryId]
    : undefined;

  const patch = (partial: Partial<SimulationSettings>) =>
    onSettingsChange({ ...settings, ...partial });

  return (
    <div className="bg-base-100 px-4 py-6">
      <div className="border-base-300 bg-base-100 flex flex-col gap-4 rounded-xl border p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onRandomize}
          >
            <PiDiceFive className="h-4 w-4" aria-hidden="true" />
            Random seed
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onSimulateRound}
            disabled={animating || tournament.status === "COMPLETED"}
          >
            {animating ? (
              <>
                <PiPause className="h-4 w-4" aria-hidden="true" /> Pause
              </>
            ) : (
              <>
                <PiPlay className="h-4 w-4" aria-hidden="true" /> Simulate{" "}
                {ROUND_LABELS[tournament.currentRound].toLowerCase()}
              </>
            )}
          </button>
          {animating && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onPause}
            >
              Stop after this match
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={onSimulateTournament}
            disabled={animating || tournament.status === "COMPLETED"}
          >
            <PiFastForward className="h-4 w-4" aria-hidden="true" />
            Simulate tournament
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onResetRound}
            disabled={tournament.status === "SCHEDULED"}
          >
            <PiArrowCounterClockwise className="h-4 w-4" aria-hidden="true" />
            Undo round
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onResetTournament}
            disabled={tournament.status === "SCHEDULED"}
          >
            Reset
          </button>
          <span className="bg-base-300 mx-1 h-5 w-px" aria-hidden="true" />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onExportJson}
          >
            <PiDownloadSimple className="h-4 w-4" aria-hidden="true" /> JSON
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onExportCsv}
          >
            <PiDownloadSimple className="h-4 w-4" aria-hidden="true" /> CSV
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2 text-xs">
            <span className="text-base-content/50 font-semibold">Seed</span>
            <input
              type="text"
              value={seedDraft}
              onChange={(event) => onSeedDraftChange(event.target.value)}
              className="input input-xs w-44 font-mono"
              spellCheck={false}
            />
            <button
              type="button"
              className="btn btn-xs"
              onClick={onResetTournament}
              disabled={seedDraft === tournament.randomSeed}
            >
              Apply
            </button>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="text-base-content/50 font-semibold">Speed</span>
            <input
              type="range"
              min={0}
              max={1500}
              step={50}
              value={1500 - animationSpeed}
              onChange={(event) =>
                onSpeedChange(1500 - Number(event.target.value))
              }
              className="range range-xs w-28"
              aria-label="Animation speed"
            />
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              className="checkbox checkbox-xs"
              checked={animationsEnabled}
              onChange={(event) =>
                onAnimationsEnabledChange(event.target.checked)
              }
            />
            <span className="text-base-content/70">Animations</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2 text-xs">
            <span className="text-base-content/50 font-semibold">Realism</span>
            <select
              className={SELECT}
              value={settings.realism}
              onChange={(event) =>
                patch({
                  realism: event.target.value as SimulationSettings["realism"],
                })
              }
            >
              <option value="SIMPLE">Simple</option>
              <option value="BALANCED">Balanced</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="text-base-content/50 font-semibold">Upsets</span>
            <select
              className={SELECT}
              value={settings.upsetFrequency}
              onChange={(event) =>
                patch({
                  upsetFrequency: event.target
                    .value as SimulationSettings["upsetFrequency"],
                })
              }
            >
              <option value="LOW">Low</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="text-base-content/50 font-semibold">Home</span>
            <select
              className={SELECT}
              value={settings.homeAdvantage}
              onChange={(event) =>
                patch({
                  homeAdvantage: event.target
                    .value as SimulationSettings["homeAdvantage"],
                })
              }
            >
              <option value="OFF">Off</option>
              <option value="NORMAL">Normal</option>
              <option value="STRONG">Strong</option>
            </select>
          </label>
          {(
            [
              ["teamForm", "Form"],
              ["extraTime", "Extra time"],
              ["penalties", "Penalties"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                className="checkbox checkbox-xs"
                checked={settings[key]}
                onChange={(event) => patch({ [key]: event.target.checked })}
              />
              <span className="text-base-content/70">{label}</span>
            </label>
          ))}
        </div>

        <div className="text-base-content/55 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span>
            {completedTotal}/210 matches · {doneInRound}/{currentIds.length} in{" "}
            {ROUND_LABELS[tournament.currentRound]}
          </span>
          <span
            className={validation.valid ? "text-success" : "text-error"}
            title={validation.errors.join("\n")}
          >
            {validation.valid
              ? "Bracket valid"
              : `Invalid: ${validation.errors[0]}`}
          </span>
          {champion && (
            <span className="text-warning inline-flex items-center gap-1 font-semibold">
              <PiTrophy className="h-3.5 w-3.5" aria-hidden="true" />
              Champion: entry #{champion.originalFifaRank}
            </span>
          )}
          {error && <span className="text-error font-semibold">{error}</span>}
        </div>
      </div>
    </div>
  );
};

export default Controls;
