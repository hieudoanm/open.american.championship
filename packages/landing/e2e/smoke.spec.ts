import { expect, test } from "@playwright/test";

test("landing page renders", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: /simulate an american championship/i,
    }),
  ).toBeVisible();
});

test("simulation hub links all formats", async ({ page }) => {
  await page.goto("/simulation");
  await expect(
    page.getByRole("link", { name: /three-division league/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /four-division league/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /championship cup/i }),
  ).toBeVisible();
});

test("league hub links both divisional formats", async ({ page }) => {
  await page.goto("/simulation/league");
  await expect(
    page.getByRole("heading", { name: "Choose a divisional league." }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /3 divisions/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /4 divisions/i })).toBeVisible();
});

test("three-division league simulator completes", async ({ page }) => {
  await page.goto("/simulation/league/division-3");
  await expect(
    page.getByRole("heading", {
      name: "American Championship League — 3 Divisions",
    }),
  ).toBeVisible();
  await expect(page.getByText("0/411")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Division C" }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate all" }).click();
  await expect(page.getByText("411/411")).toBeVisible();
  await expect(page.getByText("24/24")).toBeVisible();
});

test("four-division league simulator completes", async ({ page }) => {
  await page.goto("/simulation/league/division-4");
  await expect(
    page.getByRole("heading", {
      name: "American Championship League — 4 Divisions",
    }),
  ).toBeVisible();
  await expect(page.getByText("0/300")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Division D" }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate all" }).click();
  await expect(page.getByText("300/300")).toBeVisible();
  await expect(page.getByText("26/26")).toBeVisible();
});

test("cup simulator completes qualifying and bracket rounds", async ({
  page,
}) => {
  await page.goto("/simulation/cup");
  await expect(
    page.getByRole("heading", { name: "American Championship Cup" }),
  ).toBeVisible();
  await expect(page.getByText("0/50")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Qualifying round" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate cup" }).click();
  await expect(page.getByText("50/50")).toBeVisible();
});
