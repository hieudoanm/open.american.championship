import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

const paths = [
  "",
  "/simulation",
  "/simulation/fifa",
  "/simulation/fifa/seed",
  "/simulation/fifa/monte-carlo",
  "/simulation/fifa/divisions",
  "/blog",
  "/simulation/american",
  "/simulation/american/league",
  "/simulation/american/league/division-3",
  "/simulation/american/league/division-4",
  "/simulation/american/cup",
  "/simulation/african",
  "/simulation/african/cup",
  "/simulation/african/league",
  "/simulation/oceania",
  "/simulation/oceania/cup",
  "/simulation/oceania/league",
  "/simulation/europe",
  "/simulation/europe/swiss",
  "/simulation/europe/swiss/full",
  "/simulation/europe/swiss/knockout",
  "/simulation/europe/league",
  "/simulation/europe/league/single",
  "/simulation/europe/league/double",
  "/simulation/europe/cup",
  "/simulation/europe/cup/single",
  "/simulation/europe/cup/double",
  "/simulation/asian",
  "/simulation/asian/league",
  "/simulation/asian/league/all",
  "/simulation/asian/league/tier",
  "/simulation/asian/league/top8",
  "/simulation/asian/cup",
  "/simulation/asian/cup/single",
  "/simulation/asian/cup/double",
  "/simulation/asian/cup/league",
  "/simulation/asian/east-asia",
  "/simulation/asian/east-asia/league",
  "/simulation/asian/east-asia/tier",
  "/simulation/asian/east-asia/cup",
  "/simulation/asian/conferences",
  "/simulation/asian/conferences/east-west",
  "/simulation/asian/conferences/east-west/1-division",
  "/simulation/asian/conferences/east-west/2-division",
  "/simulation/asian/conferences/east-west/3-division",
  "/simulation/asian/conferences/east-west/4-division",
  "/simulation/asian/conferences/east-west-south-central",
  "/simulation/asian/conferences/east-west-south-central/1-division",
  "/simulation/asian/conferences/east-west-south-central/2-division",
  "/simulation/asian/conferences/east-west-south-central/cup",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const postPaths = getPosts().map((post) => `/blog/${post.slug}`);
  return [...paths, ...postPaths].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: "2026-12-18",
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.8,
  }));
}
