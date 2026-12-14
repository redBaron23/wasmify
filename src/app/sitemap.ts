import type { MetadataRoute } from "next";
import { LOCALES, DEFAULT_LOCALE } from "@/i18n/config";
import { allRoutes } from "@/lib/seo/routes";
import { absoluteUrl } from "@/lib/seo/site";

/** Every page in every locale, with hreflang alternates. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const priority = { home: 1, static: 0.7, pair: 0.8 } as const;
  return allRoutes().flatMap(({ kind, pathFor }) => {
    const languages: Record<string, string> = Object.fromEntries(
      LOCALES.map((l) => [l, absoluteUrl(pathFor(l))])
    );
    languages["x-default"] = absoluteUrl(pathFor(DEFAULT_LOCALE));
    return LOCALES.map((locale) => ({
      url: absoluteUrl(pathFor(locale)),
      lastModified,
      changeFrequency: kind === "home" ? ("weekly" as const) : ("monthly" as const),
      priority: priority[kind],
      alternates: { languages },
    }));
  });
}
