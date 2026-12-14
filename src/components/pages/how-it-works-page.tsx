import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { JsonLd } from "@/components/site/json-ld";
import { homePath, LOCALE_META, staticPagePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, faqJsonLd, howToJsonLd } from "@/lib/seo/schema";
import { AUTHOR, REPO_URL, absoluteUrl } from "@/lib/seo/site";

export function howItWorksMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale).howItWorks;
  return pageMetadata({
    locale,
    title: t.metaTitle,
    description: t.metaDescription,
    pathFor: (l) => staticPagePath(l, "howItWorks"),
  });
}

export function HowItWorksPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.howItWorks;
  const path = staticPagePath(locale, "howItWorks");
  const crumbs = [
    { name: dict.breadcrumbHome, href: homePath(locale) },
    { name: dict.nav.howItWorks, href: path },
  ];

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: t.title,
            description: t.metaDescription,
            inLanguage: LOCALE_META[locale].htmlLang,
            url: absoluteUrl(path),
            author: { "@type": "Person", name: AUTHOR.name, url: AUTHOR.url },
            about: ["WebAssembly", "Rust", "FFmpeg", "Privacy", "File conversion"],
            isBasedOn: REPO_URL,
          },
          howToJsonLd({ name: t.stepsTitle, description: t.lead, steps: t.steps, locale, path }),
          faqJsonLd(t.sections.map((s) => ({ q: s.title, a: `${s.answer} ${s.body.join(" ")}` }))),
          breadcrumbJsonLd(crumbs),
        ]}
      />
      <article className="container max-w-3xl pb-20 pt-6 sm:pt-10">
        <Breadcrumbs items={crumbs} label="Breadcrumb" />
        <h1 className="mt-6 text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl sm:leading-10">
          {t.title}
        </h1>
        <p className="mt-5 text-pretty text-lg leading-relaxed">{t.lead}</p>

        <nav aria-label="Contents" className="mt-8 rounded-2xl border bg-card p-5 text-sm shadow-xs">
          <ul className="space-y-1.5">
            {t.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-primary underline-offset-4 hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
            <li>
              <a href="#steps" className="text-primary underline-offset-4 hover:underline">
                {t.stepsTitle}
              </a>
            </li>
          </ul>
        </nav>

        {t.sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="mt-12 scroll-mt-20">
            <h2 id={`${s.id}-title`} className="text-2xl font-semibold tracking-tight">
              {s.title}
            </h2>
            <p className="mt-3 font-medium leading-relaxed">{s.answer}</p>
            {s.body.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-muted-foreground">
                {p}
              </p>
            ))}
          </section>
        ))}

        <section id="steps" aria-labelledby="steps-title" className="mt-12 scroll-mt-20">
          <h2 id="steps-title" className="text-2xl font-semibold tracking-tight">
            {t.stepsTitle}
          </h2>
          <ol className="mt-5 space-y-4">
            {t.steps.map((step, i) => (
              <li key={step} id={`step-${i + 1}`} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <p className="pt-0.5 leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
          <Link
            href={`${homePath(locale)}#converter`}
            className="mt-8 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/25 transition-colors hover:bg-primary/90"
          >
            {dict.pair.convertNow}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>
      </article>
    </>
  );
}
