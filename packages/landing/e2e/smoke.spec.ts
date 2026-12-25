import { expect, test } from "@playwright/test";

test("landing page renders", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: /simulate football championships/i,
    }),
  ).toBeVisible();
});

test("simulation hub links all championship collections", async ({ page }) => {
  await page.goto("/simulation");
  await expect(
    page.getByRole("link", { name: /fifa open world cup/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /american championship/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /caf championship/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /ofc championship/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /asian championship/i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^europe/i })).toBeVisible();
});

test("American hub links all formats", async ({ page }) => {
  await page.goto("/simulation/american");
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

test("CAF hub links cup and divisional league formats", async ({ page }) => {
  await page.goto("/simulation/african");
  await expect(
    page.getByRole("heading", {
      name: "Choose an African championship format.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /caf championship cup/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /caf three-division league/i }),
  ).toBeVisible();
});

test("CAF cup simulator completes qualifying and bracket rounds", async ({
  page,
}) => {
  await page.goto("/simulation/african/cup");
  await expect(
    page.getByRole("heading", { name: "CAF Championship Cup" }),
  ).toBeVisible();
  await expect(page.getByText("0/53")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Qualifying round" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate cup" }).click();
  await expect(page.getByText("53/53")).toBeVisible();
});

test("CAF three-division league completes and advances season", async ({
  page,
}) => {
  await page.goto("/simulation/african/league");
  await expect(
    page.getByRole("heading", { name: "CAF Three-Division League" }),
  ).toBeVisible();
  await expect(page.getByText("0/918")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Division C" }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate season" }).click();
  await expect(page.getByText("918/918")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("3/3")).toBeVisible();
  await page.getByRole("button", { name: /Advance to season 2/ }).click();
  await expect(page.getByText("0/918")).toBeVisible();
});

test("OFC hub links cup and league formats", async ({ page }) => {
  await page.goto("/simulation/oceania");
  await expect(
    page.getByRole("heading", {
      name: "Choose an Oceania championship format.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /ofc championship cup/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /ofc single-division league/i }),
  ).toBeVisible();
});

test("OFC cup simulator completes qualifying and bracket rounds", async ({
  page,
}) => {
  await page.goto("/simulation/oceania/cup");
  await expect(
    page.getByRole("heading", { name: "OFC Championship Cup" }),
  ).toBeVisible();
  await expect(page.getByText("0/12")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Qualifying round" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate cup" }).click();
  await expect(page.getByText("12/12")).toBeVisible();
});

test("OFC single-division league completes", async ({ page }) => {
  await page.goto("/simulation/oceania/league");
  await expect(
    page.getByRole("heading", { name: "OFC Single-Division League" }),
  ).toBeVisible();
  await expect(page.getByText("0/78")).toBeVisible();
  await expect(page.getByText("Tuvalu").first()).toBeVisible();
  await expect(page.getByText("Kiribati").first()).toBeVisible();

  await page.getByRole("button", { name: "Simulate league" }).click();
  await expect(page.getByText("78/78")).toBeVisible({ timeout: 30_000 });
});

test("American league hub links both divisional formats", async ({ page }) => {
  await page.goto("/simulation/american/league");
  await expect(
    page.getByRole("heading", { name: "Choose a divisional league." }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /3 divisions/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /4 divisions/i })).toBeVisible();
});

test("American three-division league simulator completes", async ({ page }) => {
  await page.goto("/simulation/american/league/division-3");
  await expect(
    page.getByRole("heading", {
      name: "Football Championship League — 3 Divisions",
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

test("American four-division league simulator completes", async ({ page }) => {
  await page.goto("/simulation/american/league/division-4");
  await expect(
    page.getByRole("heading", {
      name: "Football Championship League — 4 Divisions",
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

test("American cup simulator completes qualifying and bracket rounds", async ({
  page,
}) => {
  await page.goto("/simulation/american/cup");
  await expect(
    page.getByRole("heading", { name: "Football Championship Cup" }),
  ).toBeVisible();
  await expect(page.getByText("0/50")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Qualifying round" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate cup" }).click();
  await expect(page.getByText("50/50")).toBeVisible();
});

test("Europe hubs link club and international formats", async ({ page }) => {
  await page.goto("/simulation/europe");
  await expect(
    page.getByRole("heading", { name: /europe simulations/i }).first(),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^Clubs/ })).toHaveAttribute(
    "href",
    "/simulation/europe/clubs/",
  );
  await expect(
    page.getByRole("link", { name: /^International/ }),
  ).toHaveAttribute("href", "/simulation/europe/international/");

  await page.goto("/simulation/europe/clubs");
  await expect(page.getByRole("link", { name: /swiss · full/i })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /swiss \+ knockout/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /single round robin/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /double elimination/i }),
  ).toBeVisible();

  await page.goto("/simulation/europe/international");
  await expect(
    page.getByRole("link", { name: /UEFA Championship Cup/ }),
  ).toHaveAttribute("href", "/simulation/europe/international/cup/");
  await expect(
    page.getByRole("link", { name: /UEFA Three-Division League/ }),
  ).toHaveAttribute("href", "/simulation/europe/international/league/");
});

test("UEFA cup simulator completes qualifying and bracket rounds", async ({
  page,
}) => {
  await page.goto("/simulation/europe/international/cup");
  await expect(
    page.getByRole("heading", { name: "UEFA Championship Cup" }),
  ).toBeVisible();
  await expect(page.getByText("0/54")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Qualifying round" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Simulate cup" }).click();
  await expect(page.getByText("54/54")).toBeVisible({ timeout: 30_000 });
});

test("UEFA three-division league completes and advances season", async ({
  page,
}) => {
  await page.goto("/simulation/europe/international/league");
  await expect(
    page.getByRole("heading", { name: "UEFA Three-Division League" }),
  ).toBeVisible();
  await expect(page.getByText("0/970")).toBeVisible();

  await page.getByRole("button", { name: "Simulate season" }).click();
  await expect(page.getByText("970/970")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("3/3")).toBeVisible();

  await page.getByRole("button", { name: /^Advance to season 2$/ }).click();
  await expect(page.getByText("0/970")).toBeVisible();
});

test("Europe single round-robin league completes", async ({ page }) => {
  await page.goto("/simulation/europe/clubs/league/single");
  await expect(
    page.getByRole("button", { name: "Simulate Round 1" }),
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/0\/120 matches/)).toBeVisible();

  await page.getByRole("button", { name: "Simulate league" }).click();
  await expect(page.getByText(/120\/120 matches/)).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/win the league/)).toBeVisible();
});

test("FIFA hub links all simulation modes", async ({ page }) => {
  await page.goto("/simulation/fifa");
  await expect(
    page.getByRole("heading", { name: "Choose how to simulate the World Cup" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /seeded simulation/i }),
  ).toHaveAttribute("href", "/simulation/fifa/seed/");
  await expect(
    page.getByRole("link", { name: /monte carlo/i }),
  ).toHaveAttribute("href", "/simulation/fifa/monte-carlo/");
  await expect(
    page.getByRole("link", { name: /federation divisions/i }),
  ).toHaveAttribute("href", "/simulation/fifa/divisions/");
});

test("FIFA seeded simulator completes the preliminary round", async ({
  page,
}) => {
  await page.goto("/simulation/fifa/seed/");
  const simulatePreliminary = page.getByRole("button", {
    name: "Simulate preliminary round",
  });
  await expect(simulatePreliminary).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/0\/210 matches/)).toBeVisible();

  await simulatePreliminary.click();
  await expect(page.getByText(/83\/210 matches/)).toBeVisible({
    timeout: 30_000,
  });
  await expect(
    page.getByRole("button", { name: "Simulate round of 128" }),
  ).toBeVisible();
});

test("FIFA Monte Carlo completes one tournament", async ({ page }) => {
  await page.goto("/simulation/fifa/monte-carlo/");
  await expect(
    page.getByRole("button", { name: "Run Monte Carlo" }),
  ).toBeVisible({ timeout: 30_000 });

  await page.locator('input[type="number"]').fill("1");
  await page.getByRole("button", { name: "Run Monte Carlo" }).click();
  await expect(page.getByText("Tournaments played")).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText("Championship odds")).toBeVisible();
});

test("blog index and article render", async ({ page }) => {
  await page.goto("/blog");
  await expect(page.getByRole("heading", { name: "Blog" })).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: /Hello: the FIFA Open World Cup Simulator is live/i,
    }),
  ).toBeVisible();

  await page.goto("/blog/how-the-simulation-works");
  await expect(
    page.getByRole("heading", { name: "How the simulation works" }).first(),
  ).toBeVisible();
  await expect(page.getByText("pure Rust engine")).toBeVisible();
});

test("Asian league simulator completes the 55-match round robin", async ({
  page,
}) => {
  await page.goto("/simulation/asian/league/all");
  await expect(
    page.getByRole("button", { name: "Simulate round 1" }),
  ).toBeVisible({ timeout: 30_000 });

  await page.getByRole("button", { name: "Simulate league" }).click();
  await expect(page.getByText("55/55")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Champion", { exact: true })).toBeVisible();
  await expect(page.getByText("Thailand").first()).toBeVisible();
});

test("Asian tiered league simulator completes both tiers", async ({ page }) => {
  await page.goto("/simulation/asian/league/tier");
  await expect(
    page.getByRole("button", { name: "Simulate round 1" }),
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Elite").first()).toBeVisible();
  await expect(page.getByText("Challenger").first()).toBeVisible();

  await page.getByRole("button", { name: "Simulate league" }).click();
  await expect(page.getByText("50/50")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Thailand").first()).toBeVisible();
  await expect(page.getByText("Myanmar").first()).toBeVisible();
});

test("Asian league format chooser links to all and tier types", async ({
  page,
}) => {
  await page.goto("/simulation/asian/league");
  await expect(
    page.getByRole("heading", { name: "Choose a league type" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /All/ })).toHaveAttribute(
    "href",
    "/simulation/asian/league/all/",
  );
  await expect(page.getByRole("link", { name: /Tier/ })).toHaveAttribute(
    "href",
    "/simulation/asian/league/tier/",
  );
});

test("Asian cup format chooser links to single and double elimination", async ({
  page,
}) => {
  await page.goto("/simulation/asian/cup");
  await expect(
    page.getByRole("heading", { name: "Choose a cup type" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Single elimination/ }),
  ).toHaveAttribute("href", "/simulation/asian/cup/single/");
  await expect(
    page.getByRole("link", { name: /Double elimination/ }),
  ).toHaveAttribute("href", "/simulation/asian/cup/double/");
});

test("Asian double-elimination cup completes winners and losers brackets", async ({
  page,
}) => {
  await page.goto("/simulation/asian/cup/double");
  await expect(
    page.getByRole("button", { name: "Simulate Preliminary round" }),
  ).toBeVisible({ timeout: 30_000 });
  await expect(
    page.getByRole("heading", { name: "Winners bracket" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Losers bracket" }),
  ).toBeVisible();
  await expect(page.getByText("Bracket reset").first()).toBeVisible();

  await page.getByRole("button", { name: "Simulate cup" }).click();
  await expect(page.getByText("17/17")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Complete")).toBeVisible();
  await expect(page.getByText("Thailand").first()).toBeVisible();
  await expect(page.getByText("If needed").first()).toBeVisible();
});

test("Asian cup simulator completes the preliminary-to-final bracket", async ({
  page,
}) => {
  await page.goto("/simulation/asian/cup/single");
  await expect(
    page.getByRole("button", { name: "Simulate Preliminary round" }),
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Winner preliminary 3").first()).toBeVisible();

  await page.getByRole("button", { name: "Simulate cup" }).click();
  await expect(page.getByText("10/10")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Complete")).toBeVisible();
  await expect(page.getByText("Singapore").first()).toBeVisible();
});

const initializationRoutes: { route: string; control: string }[] = [
  { route: "/simulation/african/cup", control: "Simulate Qualifying round" },
  { route: "/simulation/african/league", control: "Simulate round 1" },
  { route: "/simulation/oceania/cup", control: "Simulate Qualifying round" },
  { route: "/simulation/oceania/league", control: "Simulate round 1" },
  {
    route: "/simulation/europe/international/cup",
    control: "Simulate Qualifying round",
  },
  {
    route: "/simulation/europe/international/league",
    control: "Simulate round 1",
  },
  { route: "/simulation/europe/clubs/swiss/full", control: "Generate Round 1" },
  {
    route: "/simulation/europe/clubs/swiss/knockout",
    control: "Generate Round 1",
  },
  {
    route: "/simulation/europe/clubs/league/single",
    control: "Simulate Round 1",
  },
  {
    route: "/simulation/europe/clubs/league/double",
    control: "Simulate Round 1",
  },
  {
    route: "/simulation/europe/clubs/cup/single",
    control: "Simulate Round of 128",
  },
  {
    route: "/simulation/fifa/divisions",
    control: "Simulate next round in every division",
  },
  { route: "/simulation/asian/league/top8", control: "Simulate qualifying" },
  { route: "/simulation/asian/cup/league", control: "Simulate league phase" },
  { route: "/simulation/asian/east-asia/league", control: "Simulate round 1" },
  { route: "/simulation/asian/east-asia/tier", control: "Simulate round 1" },
  {
    route: "/simulation/asian/east-asia/cup",
    control: "Simulate Qualifying round",
  },
  {
    route: "/simulation/asian/conferences/east-west/1-division",
    control: "Simulate league phase",
  },
  {
    route: "/simulation/asian/conferences/east-west/2-division",
    control: "Simulate league phase",
  },
  {
    route: "/simulation/asian/conferences/east-west/3-division",
    control: "Simulate league phase",
  },
  {
    route: "/simulation/asian/conferences/east-west/4-division",
    control: "Simulate league phase",
  },
  {
    route: "/simulation/asian/conferences/east-west-south-central/1-division",
    control: "Simulate league phase",
  },
  {
    route: "/simulation/asian/conferences/east-west-south-central/2-division",
    control: "Simulate league phase",
  },
  {
    route: "/simulation/asian/conferences/east-west-south-central/cup",
    control: "Simulate Qualifying round",
  },
];

for (const { route, control } of initializationRoutes) {
  test(`${route} initializes the WASM simulator`, async ({ page }) => {
    await page.goto(route);
    await expect(
      page.getByRole("button", { name: control, exact: true }),
    ).toBeVisible({
      timeout: 30_000,
    });
  });
}

test("Europe double-elimination cup initializes the WASM simulator", async ({
  page,
}) => {
  await page.goto("/simulation/europe/clubs/cup/double");
  await expect(page.getByRole("button", { name: /^Simulate W1/ })).toBeVisible({
    timeout: 30_000,
  });
});
