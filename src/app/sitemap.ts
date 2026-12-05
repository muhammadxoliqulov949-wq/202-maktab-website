import type { MetadataRoute } from "next";
import { NEWS } from "@/data/news";

/** Bump when static pages change; `new Date()` made every URL look freshly modified on each request. */
const LAST_STATIC_UPDATE = "2026-12-01";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://202-maktab.uz";
  const routes = ["", "/about", "/education", "/admission", "/team", "/news", "/gallery", "/contact"];
  return [
    ...routes.map((r) => ({
      url: `${base}${r}`,
      lastModified: new Date(LAST_STATIC_UPDATE),
      changeFrequency: "weekly" as const,
      priority: r === "" ? 1 : 0.7,
    })),
    ...NEWS.map((n) => ({
      url: `${base}/news/${n.slug}`,
      lastModified: new Date(n.date),
      priority: 0.5,
    })),
  ];
}
