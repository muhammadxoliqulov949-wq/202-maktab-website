import type { Metadata } from "next";

/**
 * Per-page SEO: Next only merges `openGraph` shallowly from the root layout, so
 * without this every page would share the HOMEPAGE's og:title/description when
 * shared in Telegram/Instagram. Adds a canonical URL and matching OG/Twitter
 * text for the page. Image/siteName/locale still come from the root layout.
 */
export function withSeo(path: string, meta: { title: string; description: string }): Metadata {
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "uz_UZ",
      siteName: "202-maktab",
      url: path,
      title: `${meta.title} | 202-maktab`,
      description: meta.description,
      images: [{ url: "/images/hero.jpg", width: 1792, height: 1008, alt: "202-maktab binosi" }],
    },
    twitter: { card: "summary_large_image", title: `${meta.title} | 202-maktab`, description: meta.description },
  };
}
