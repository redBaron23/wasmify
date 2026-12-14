import { LOCALES, DEFAULT_LOCALE, type Locale } from "@/i18n/config";

/**
 * Canonical origin of the site, without a trailing slash.
 *
 * Set NEXT_PUBLIC_SITE_URL in production (e.g. https://wasmify.app). On
 * Vercel we fall back to the production domain it exposes, and finally to the
 * default *.vercel.app URL.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://wasmify.vercel.app")
).replace(/\/+$/, "");

export const SITE_NAME = "Wasmify";
export const REPO_URL = "https://github.com/redBaron23/wasmify";
export const AUTHOR = { name: "Patricio Toledo", url: "https://patriciotoledo.ar" };

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * `alternates` for Next metadata: canonical + hreflang for every locale and
 * x-default (English).
 */
export function alternatesFor(
  locale: Locale,
  pathFor: (locale: Locale) => string
) {
  const languages: Record<string, string> = {};
  for (const l of LOCALES) languages[l] = absoluteUrl(pathFor(l));
  languages["x-default"] = absoluteUrl(pathFor(DEFAULT_LOCALE));
  return { canonical: absoluteUrl(pathFor(locale)), languages };
}
