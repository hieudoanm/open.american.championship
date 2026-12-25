import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getPosts } from "@/lib/blog";
import BlogPage, { metadata as blogMetadata } from "../blog/page";
import PostPage, {
  generateMetadata,
  generateStaticParams,
} from "../blog/[slug]/page";
import FifaHub, { metadata as fifaHubMetadata } from "../simulation/fifa/page";
import FifaSeedPage, {
  metadata as fifaSeedMetadata,
} from "../simulation/fifa/seed/page";
import FifaMonteCarloPage, {
  metadata as fifaMonteCarloMetadata,
} from "../simulation/fifa/monte-carlo/page";
import FifaDivisionsPage, {
  metadata as fifaDivisionsMetadata,
} from "../simulation/fifa/divisions/page";

describe("blog pages", () => {
  it("renders the index with posts and metadata", () => {
    render(<BlogPage />);
    expect(screen.getByRole("heading", { name: "Blog" })).toBeInTheDocument();
    expect(screen.getAllByRole("link").length).toBeGreaterThan(1);
    expect(blogMetadata.title).toBe("Blog");
    expect(String(blogMetadata.description)).toContain("Football Championship");
  });

  it("generates params and metadata for every post", async () => {
    const posts = getPosts();
    expect(posts.length).toBeGreaterThan(0);
    expect(generateStaticParams()).toEqual(
      posts.map((post) => ({ slug: post.slug })),
    );
    const first = posts[0];
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: first.slug }),
    });
    expect(metadata.title).toBe(first.title);
    expect(metadata.alternates?.canonical).toBe(`/blog/${first.slug}/`);
  });

  it("returns empty metadata for an unknown slug", async () => {
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: "missing-post" }) }),
    ).resolves.toEqual({});
  });

  it("renders a generated post article", async () => {
    const post = getPosts()[0];
    const element = await PostPage({
      params: Promise.resolve({ slug: post.slug }),
    });
    render(element);
    expect(
      screen.getAllByRole("heading", { name: post.title }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("← All posts")).toBeInTheDocument();
  });
});

describe("FIFA static pages", () => {
  it("renders the FIFA hub and mode links", () => {
    render(<FifaHub />);
    expect(
      screen.getByRole("heading", {
        name: "Choose how to simulate the World Cup",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Seeded simulation/i }),
    ).toHaveAttribute("href", "/simulation/fifa/seed");
    expect(screen.getByRole("link", { name: /Monte Carlo/i })).toHaveAttribute(
      "href",
      "/simulation/fifa/monte-carlo",
    );
    expect(
      screen.getByRole("link", { name: /Federation divisions/i }),
    ).toHaveAttribute("href", "/simulation/fifa/divisions");
    expect(fifaHubMetadata.title).toBe("FIFA Open World Cup");
  });

  it.each([
    [
      "seed",
      <FifaSeedPage key="seed" />,
      fifaSeedMetadata.title,
      "Seeded Simulation",
    ],
    [
      "monte carlo",
      <FifaMonteCarloPage key="monte-carlo" />,
      fifaMonteCarloMetadata.title,
      "Monte Carlo",
    ],
    [
      "divisions",
      <FifaDivisionsPage key="divisions" />,
      fifaDivisionsMetadata.title,
      "Federation Divisions",
    ],
  ])("renders the %s route shell", (_label, element, actual, expected) => {
    const { container } = render(element);
    expect(container.firstChild).not.toBeNull();
    expect(actual).toBe(expected);
  });
});
