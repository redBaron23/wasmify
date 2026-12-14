/**
 * Locale configuration and locale-aware paths.
 *
 * This module is imported by the proxy, by server components and by client
 * components (the language switcher), so it must stay dependency-free.
 */

export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
/** Cookie that remembers a language picked in the switcher. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const LOCALE_META: Record<
  Locale,
  { name: string; htmlLang: string; ogLocale: string }
> = {
  en: { name: "English", htmlLang: "en", ogLocale: "en_US" },
  es: { name: "Español", htmlLang: "es", ogLocale: "es_ES" },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/** Static (non-conversion) pages and their localized slugs. */
export const STATIC_PAGES = {
  howItWorks: { en: "how-it-works", es: "como-funciona" },
  formats: { en: "formats", es: "formatos" },
} as const satisfies Record<string, Record<Locale, string>>;
export type StaticPageId = keyof typeof STATIC_PAGES;

/** The word joining a conversion pair slug: png-to-jpg / png-a-jpg. */
export const PAIR_JOINER: Record<Locale, string> = { en: "to", es: "a" };

export function pairSlug(locale: Locale, from: string, to: string): string {
  return `${from}-${PAIR_JOINER[locale]}-${to}`;
}

/** Parses "png-to-jpg" into its ids. Does not check the pair is supported. */
export function parsePairSlug(
  locale: Locale,
  slug: string
): { from: string; to: string } | null {
  const match = slug.match(
    new RegExp(`^([a-z0-9]+)-${PAIR_JOINER[locale]}-([a-z0-9]+)$`)
  );
  return match ? { from: match[1], to: match[2] } : null;
}

export function homePath(locale: Locale) {
  return `/${locale}`;
}

export function staticPagePath(locale: Locale, page: StaticPageId) {
  return `/${locale}/${STATIC_PAGES[page][locale]}`;
}

export function pairPath(locale: Locale, from: string, to: string) {
  return `/${locale}/${pairSlug(locale, from, to)}`;
}

/**
 * Translates a localized pathname into another locale, e.g.
 * /en/png-to-jpg → /es/png-a-jpg, /es/formatos → /en/formats.
 */
export function translatePath(pathname: string, target: Locale): string {
  const [, maybeLocale, slug, ...rest] = pathname.split("/");
  if (!isLocale(maybeLocale)) return homePath(target);
  if (!slug) return homePath(target);

  for (const page of Object.keys(STATIC_PAGES) as StaticPageId[]) {
    if (STATIC_PAGES[page][maybeLocale] === slug)
      return staticPagePath(target, page);
  }
  const pair = parsePairSlug(maybeLocale, slug);
  if (pair) return pairPath(target, pair.from, pair.to);
  return [`/${target}`, slug, ...rest].join("/");
}

/** Best supported locale for an Accept-Language header. */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter((l) => l.tag && !Number.isNaN(l.q) && l.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}
