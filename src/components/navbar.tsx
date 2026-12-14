import { GithubIcon } from "@/components/icons/github";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { homePath, staticPagePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { REPO_URL } from "@/lib/seo/site";

export function Navbar({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).nav;
  const links = [
    { href: staticPagePath(locale, "formats"), label: t.formats },
    { href: staticPagePath(locale, "howItWorks"), label: t.howItWorks },
    { href: `${homePath(locale)}#faq`, label: t.faq },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/75 backdrop-blur-lg supports-backdrop-filter:bg-background/60">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-1.5 focus:text-sm focus:text-primary-foreground"
      >
        {t.skip}
      </a>
      <div className="container flex h-14 items-center justify-between gap-2 sm:gap-4">
        <Link
          href={homePath(locale)}
          aria-label={t.home}
          className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            src="/icon.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-lg"
            priority
          />
          <span aria-hidden>Wasmify</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <LanguageSwitcher locale={locale} label={t.language} />
          <ThemeToggle />
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t.github}
            title={t.githubTitle}
          >
            <GithubIcon className="h-[1.1rem] w-[1.1rem]" />
          </a>
        </div>
      </div>
    </header>
  );
}
