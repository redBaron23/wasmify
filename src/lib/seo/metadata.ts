import type { Metadata } from "next";
import { LOCALES, LOCALE_META, type Locale } from "@/i18n/config";
import { SITE_NAME, alternatesFor } from "./site";

/** Full metadata for a localized page: canonical, hreflang, OG and Twitter. */
export function pageMetadata(opts: {
  locale: Locale;
  title: string;
  description: string;
  pathFor: (locale: Locale) => string;
  keywords?: string[];
}): Metadata {
  const alternates = alternatesFor(opts.locale, opts.pathFor);
  return {
    title: { absolute: opts.title },
    description: opts.description,
    keywords: opts.keywords,
    alternates,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: alternates.canonical,
      title: opts.title,
      description: opts.description,
      locale: LOCALE_META[opts.locale].ogLocale,
      alternateLocale: LOCALES.filter((l) => l !== opts.locale).map(
        (l) => LOCALE_META[l].ogLocale
      ),
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
    },
  };
}
