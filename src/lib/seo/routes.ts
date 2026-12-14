/**
 * Every localized URL of the site. Used by generateStaticParams, the
 * sitemap and llms.txt, so a page that exists is always listed.
 */
import {
  LOCALES,
  STATIC_PAGES,
  homePath,
  pairPath,
  pairSlug,
  staticPagePath,
  type Locale,
  type StaticPageId,
} from "@/i18n/config";
import { findPairBySlug, getConversionPairs, type ConversionPair } from "./pairs";

export type ResolvedSlug =
  | { type: "static"; page: StaticPageId }
  | { type: "pair"; pair: ConversionPair };

export function resolveSlug(locale: Locale, slug: string): ResolvedSlug | null {
  for (const page of Object.keys(STATIC_PAGES) as StaticPageId[]) {
    if (STATIC_PAGES[page][locale] === slug) return { type: "static", page };
  }
  const pair = findPairBySlug(locale, slug);
  return pair ? { type: "pair", pair } : null;
}

/** Path of the same page in another locale. */
export function pathForResolved(resolved: ResolvedSlug, locale: Locale): string {
  return resolved.type === "static"
    ? staticPagePath(locale, resolved.page)
    : pairPath(locale, resolved.pair.from.id, resolved.pair.to.id);
}

export function slugParams(): { lang: Locale; slug: string }[] {
  const params: { lang: Locale; slug: string }[] = [];
  for (const lang of LOCALES) {
    for (const page of Object.keys(STATIC_PAGES) as StaticPageId[])
      params.push({ lang, slug: STATIC_PAGES[page][lang] });
    for (const pair of getConversionPairs())
      params.push({ lang, slug: pairSlug(lang, pair.from.id, pair.to.id) });
  }
  return params;
}

/** Every route as locale → path, for the sitemap. */
export function allRoutes(): { kind: "home" | "static" | "pair"; pathFor: (l: Locale) => string }[] {
  return [
    { kind: "home" as const, pathFor: homePath },
    ...(Object.keys(STATIC_PAGES) as StaticPageId[]).map((page) => ({
      kind: "static" as const,
      pathFor: (l: Locale) => staticPagePath(l, page),
    })),
    ...getConversionPairs().map((pair) => ({
      kind: "pair" as const,
      pathFor: (l: Locale) => pairPath(l, pair.from.id, pair.to.id),
    })),
  ];
}
