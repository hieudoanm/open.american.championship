import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { expect } from "vitest";

const normalizedText = (element: HTMLElement): string =>
  (element.textContent ?? "").replace(/\s+/g, " ").trim();

export const button = (name: string | RegExp): HTMLElement => {
  const found = screen.getAllByRole("button").find((element) => {
    const label = normalizedText(element);
    return typeof name === "string" ? label === name : name.test(label);
  });
  if (!found) {
    throw new Error(`Unable to find button ${String(name)}`);
  }
  return found;
};

export const buttonOrNull = (name: string | RegExp): HTMLElement | null => {
  try {
    return button(name);
  } catch {
    return null;
  }
};

export const exercisePersistenceControls = async (container: HTMLElement) => {
  const variance = container.querySelector("select");
  if (variance) fireEvent.change(variance, { target: { value: "0.15" } });
  const seed = container.querySelector('input:not([type="file"])');
  if (seed) fireEvent.change(seed, { target: { value: "coverage-seed" } });

  fireEvent.click(button("Import"));
  const fileInput = container.querySelector('input[type="file"]');
  if (fileInput) {
    fireEvent.change(fileInput, {
      target: {
        files: [
          new File(["not-json"], "invalid.json", { type: "application/json" }),
        ],
      },
    });
    await waitFor(() =>
      expect(screen.getByText(/Invalid .*save file\./)).toBeTruthy(),
    );
  }
};

export const renderSimulator = async (ui: ReactElement) => {
  const utils = render(ui);
  await waitFor(
    () => {
      expect(
        screen
          .getAllByRole("button")
          .some((element) => normalizedText(element) === "Random"),
      ).toBe(true);
    },
    { timeout: 10_000 },
  );
  await exercisePersistenceControls(utils.container);
  return utils;
};
