import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import RootLayout, { metadata as rootMetadata } from "../layout";
import HomePage from "../page";
import manifest from "../manifest";
import robots from "../robots";
import sitemap from "../sitemap";
import SimulationHub from "../simulation/page";
import AmericanHub from "../simulation/american/page";
import AfricanHub from "../simulation/african/page";
import OceaniaHub from "../simulation/oceania/page";
import AmericanLeagueHub from "../simulation/american/league/page";
import AsianHub from "../simulation/asian/page";
import AsianLeagueHub from "../simulation/asian/league/page";
import AsianCupHub from "../simulation/asian/cup/page";
import EuropeHub from "../simulation/europe/page";
import EuropeClubsHub from "../simulation/europe/clubs/page";
import EuropeInternationalHub from "../simulation/europe/international/page";
import EuropeSwissHub from "../simulation/europe/clubs/swiss/page";
import EuropeLeagueHub from "../simulation/europe/clubs/league/page";
import EuropeCupHub from "../simulation/europe/clubs/cup/page";
import EastAsiaHub from "../simulation/asian/east-asia/page";
import ConferencesHub from "../simulation/asian/conferences/page";
import { flagEmoji } from "@/lib/flags";
import { BASE_PATH, GITHUB_URL, SITE_NAME, SITE_URL } from "@/lib/seo";

describe("static metadata and utilities", () => {
  it("builds manifest, robots, sitemap, SEO constants, and flag emoji", () => {
    expect(rootMetadata.title).toEqual({
      default: "Football Championship Simulator",
      template: "%s — Football Championship",
    });
    expect(manifest().name).toBe("Football Championship Simulator");
    expect(manifest().icons?.[0]?.src).toContain("favicon.svg");
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    const urls = sitemap().map((entry) => entry.url);
    expect(urls.length).toBeGreaterThanOrEqual(30);
    expect(urls[0]).toBe(SITE_URL);
    expect(urls).toContain(`${SITE_URL}/simulation/american/cup`);
    expect(urls).toContain(`${SITE_URL}/simulation/african/cup`);
    expect(urls).toContain(`${SITE_URL}/simulation/african/league`);
    expect(urls).toContain(`${SITE_URL}/simulation/oceania/cup`);
    expect(urls).toContain(`${SITE_URL}/simulation/oceania/league`);
    expect(urls).toContain(
      `${SITE_URL}/simulation/asian/conferences/east-west-south-central/cup`,
    );
    expect(urls).toContain(`${SITE_URL}/simulation/fifa/seed`);
    expect(urls).toContain(
      `${SITE_URL}/simulation/europe/clubs/swiss/knockout`,
    );
    expect(urls).toContain(`${SITE_URL}/simulation/europe/clubs/cup/double`);
    expect(urls).toContain(`${SITE_URL}/simulation/europe/international/cup`);
    expect(urls).toContain(
      `${SITE_URL}/simulation/europe/international/league`,
    );
    expect(urls).toContain(`${SITE_URL}/blog/how-the-simulation-works`);
    expect(SITE_NAME).toBe("Football Championship");
    expect(GITHUB_URL).toContain(
      "github.com/hieudoanm/open.football.championship",
    );
    expect(BASE_PATH).toBeTypeOf("string");
    expect(flagEmoji("ARG")).toBe("🇦🇷");
    expect(flagEmoji("THA")).toBe("🇹🇭");
    expect(flagEmoji("XXX")).toBe("");
    expect(flagEmoji(undefined)).toBe("");
  });
});

describe("static pages", () => {
  it("renders the root layout shell", () => {
    const markup = renderToString(
      <RootLayout>
        <div>shell child</div>
      </RootLayout>,
    );
    expect(markup).toContain("shell child");
    expect(markup).toContain("Football Championship");
    expect(markup).toContain("Simulator");
  });

  it.each([
    ["home", <HomePage key="home" />, "Champions League universes"],
    [
      "simulation hub",
      <SimulationHub key="sim" />,
      "Choose a football championship",
    ],
    ["american hub", <AmericanHub key="american" />, "Three-Division League"],
    ["african hub", <AfricanHub key="african" />, "CAF Three-Division League"],
    ["oceania hub", <OceaniaHub key="oceania" />, "OFC Single-Division League"],
    [
      "american league hub",
      <AmericanLeagueHub key="am-league" />,
      "4 Divisions",
    ],
    ["europe hub", <EuropeHub key="europe" />, "International"],
    [
      "europe clubs hub",
      <EuropeClubsHub key="eu-clubs" />,
      "Champions League simulations",
    ],
    [
      "europe international hub",
      <EuropeInternationalHub key="eu-international" />,
      "UEFA Three-Division League",
    ],
    ["europe swiss hub", <EuropeSwissHub key="eu-swiss" />, "Full Swiss"],
    [
      "europe league hub",
      <EuropeLeagueHub key="eu-league" />,
      "Double round robin",
    ],
    ["europe cup hub", <EuropeCupHub key="eu-cup" />, "Double elimination"],
    ["asian hub", <AsianHub key="asian" />, "ASEAN Championship"],
    ["asian league hub", <AsianLeagueHub key="as-league" />, "Top 8"],
    ["asian cup hub", <AsianCupHub key="as-cup" />, "Single elimination"],
    ["east asia hub", <EastAsiaHub key="ea" />, "East Asia"],
    ["conferences hub", <ConferencesHub key="conf" />, "East–West"],
  ])("renders %s", (_label, element, expected) => {
    const { unmount } = render(element);
    expect(
      screen.getAllByText(new RegExp(expected, "i")).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole("link").length).toBeGreaterThan(0);
    unmount();
  });
});
