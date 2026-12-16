import type { MetadataRoute } from "next";
import { INDEXABLE_ROUTES } from "@/lib/routes";
import { absoluteUrl, HAS_CROWDFUNDING } from "@/lib/site";

// Static export: the sitemap is built once per deploy, which is the right
// cadence for a site whose pages ship with the code rather than from a CMS.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  // One timestamp for the whole build. Per-page `lastModified` would need real
  // per-page edit times; stamping "now" on every page individually would just
  // claim everything changed on every deploy, which crawlers learn to ignore.
  const lastModified = new Date();

  return INDEXABLE_ROUTES.filter(
    // Until the crowdfunding tab is switched on, its pages stay unlisted.
    ({ path }) => HAS_CROWDFUNDING || !path.startsWith("/crowdfunding"),
  ).map(({ path, priority, changeFrequency }) => ({
    // trailingSlash is on, so /teams/ is the page and /teams redirects to it.
    // List the URL the canonical tags use, not the redirect.
    url: absoluteUrl(path.endsWith("/") ? path : `${path}/`),
    lastModified,
    changeFrequency,
    priority,
  }));
}
