import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { allSeries } from "@/content/series";
import { courses } from "@/content/courses";
import { workshops } from "@/content/workshops";
import { blogPosts } from "@/content/misc";
import { tools } from "@/content/tools";

/** Static export has no server, so this is generated once at build time. */
export const dynamic = "force-static";

/**
 * Generated from the content layer, so a new course or series appears in the
 * sitemap automatically rather than having to be remembered by hand.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes = [
    "",
    "/courses",
    "/workshops",
    "/workshops/interest",
    "/book",
    "/book/power-electronics",
    "/series",
    "/study-material",
    "/resources",
    "/tools",
    "/services",
    "/mentorship",
    "/projects",
    "/jobs",
    "/rf-career-connect",
    "/rf-career-connect/register",
    "/rf-career-connect/privacy",
    "/blog",
    "/about",
    "/contact",
    "/feedback",
    "/links",
    "/legal/terms",
    "/legal/privacy",
    "/legal/refunds",
  ].map((path) => ({
    // trailingSlash: true serves every page at `/path/`; a slash-less URL is a 301.
    url: `${site.url}${path}/`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const dynamic = [
    ...allSeries.map((s) => `/series/${s.slug}`),
    ...courses.map((c) => `/courses/${c.slug}`),
    ...workshops.map((w) => `/workshops/${w.slug}`),
    ...blogPosts.map((p) => `/blog/${p.slug}`),
    ...tools.map((t) => `/tools/${t.slug}`),
  ].map((path) => ({
    url: `${site.url}${path}/`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...dynamic];
}
