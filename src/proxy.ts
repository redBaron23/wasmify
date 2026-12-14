import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isLocale,
  negotiateLocale,
  translatePath,
} from "@/i18n/config";

/**
 * Sends unprefixed URLs (/, /png-to-jpg…) to their localized version using
 * the language picked in the switcher (cookie) or the browser's
 * Accept-Language. Localized pages themselves are static and never hit this.
 */
export function proxy(request: NextRequest) {
  const first = request.nextUrl.pathname.split("/")[1];
  if (isLocale(first)) return NextResponse.next();
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookie)
    ? cookie
    : negotiateLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  // Unprefixed slugs are read as English (/png-to-jpg) and translated, so
  // a Spanish visitor lands on /es/png-a-jpg.
  url.pathname =
    url.pathname === "/"
      ? `/${locale}`
      : translatePath(`/${DEFAULT_LOCALE}${url.pathname}`, locale);
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

export const config = {
  // Skip locale-prefixed pages, Next internals, API routes and any file
  // with an extension (robots.txt, sitemap.xml, llms.txt, images, wasm…).
  matcher: ["/((?!en(?:/|$)|es(?:/|$)|_next/|api/|.*\\..*).*)"],
};
