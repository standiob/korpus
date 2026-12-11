import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { getEventSlugs, getPagePaths, getPostUrls } from "@/lib/strapi";
import { postPath } from "@/lib/paths";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [events, pages, posts] = await Promise.all([getEventSlugs(), getPagePaths(), getPostUrls()]);
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/zapisy`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...events.map((e) => ({
      url: `${SITE_URL}/zapisy/${e.slug}`,
      lastModified: e.updatedAt ? new Date(e.updatedAt) : now,
      priority: 0.8,
    })),
    ...pages.map((p) => ({ url: `${SITE_URL}/${p}`, lastModified: now, priority: 0.5 })),
    ...posts.map((p) => ({
      url: `${SITE_URL}${postPath(p)}`,
      lastModified: new Date(p.date),
      priority: 0.6,
    })),
  ];
}
