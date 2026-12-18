import type { MetadataRoute } from "next";
import { BASE_PATH, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_TITLE,
    short_name: "American Sim",
    description: SITE_DESCRIPTION,
    start_url: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#111111",
    icons: [
      { src: `${BASE_PATH}/favicon.svg`, sizes: "any", type: "image/svg+xml" },
    ],
  };
}
