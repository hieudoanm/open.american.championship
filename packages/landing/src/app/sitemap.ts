import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    "/simulation",
    "/simulation/league",
    "/simulation/league/division-3",
    "/simulation/league/division-4",
    "/simulation/cup",
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: "2026-12-18",
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.8,
  }));
}
