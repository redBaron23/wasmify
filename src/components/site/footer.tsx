import Link from "next/link";
import { homePath, pairPath, staticPagePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getPopularPairs } from "@/lib/seo/popular";
import { AUTHOR, REPO_URL } from "@/lib/seo/site";

export function Footer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.footer;
  const popular = getPopularPairs(8);
  const sep = locale === "es" ? "a" : "to";

  return (
    <footer className="border-t bg-muted/20 py-10">
      <div className="container max-w-5xl space-y-8 text-sm text-muted-foreground">
        <nav aria-label={t.explore} className="grid gap-6 sm:grid-cols-[1fr_2fr]">
          <ul className="space-y-2">
            <li>
              <Link href={homePath(locale)} className="hover:text-foreground hover:underline underline-offset-4">
                Wasmify
              </Link>
            </li>
            <li>
              <Link href={staticPagePath(locale, "formats")} className="hover:text-foreground hover:underline underline-offset-4">
                {dict.nav.formats}
              </Link>
            </li>
            <li>
              <Link href={staticPagePath(locale, "howItWorks")} className="hover:text-foreground hover:underline underline-offset-4">
                {dict.nav.howItWorks}
              </Link>
            </li>
          </ul>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
            {popular.map((p) => (
              <li key={`${p.from.id}-${p.to.id}`}>
                <Link
                  href={pairPath(locale, p.from.id, p.to.id)}
                  className="hover:text-foreground hover:underline underline-offset-4"
                >
                  {p.from.label} {sep} {p.to.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col items-center justify-between gap-3 border-t pt-6 sm:flex-row">
          <p>
            {t.builtWith}{" "}
            <a
              href={AUTHOR.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              @redBaron23
            </a>
          </p>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            {t.source}
          </a>
        </div>
      </div>
    </footer>
  );
}
