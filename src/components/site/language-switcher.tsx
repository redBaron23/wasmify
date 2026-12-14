"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";
import {
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_META,
  translatePath,
  type Locale,
} from "@/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const pathname = usePathname() ?? `/${locale}`;

  return (
    <nav aria-label={label} className="flex items-center">
      <Languages className="mr-1 hidden h-4 w-4 text-muted-foreground sm:block" aria-hidden />
      <ul className="flex items-center rounded-md text-xs font-medium">
        {LOCALES.map((l) => {
          const active = l === locale;
          return (
            <li key={l}>
              <Link
                href={translatePath(pathname, l)}
                hrefLang={l}
                lang={l}
                aria-current={active ? "true" : undefined}
                title={LOCALE_META[l].name}
                onClick={() => {
                  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
                }}
                className={cn(
                  "inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 uppercase transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <span className="sr-only">{LOCALE_META[l].name}</span>
                <span aria-hidden>{l}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
