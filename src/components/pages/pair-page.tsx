import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info, ThumbsDown, ThumbsUp } from "lucide-react";
import { Converter } from "@/components/converter/converter";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { FaqList } from "@/components/site/faq-list";
import { JsonLd } from "@/components/site/json-ld";
import { homePath, pairPath, staticPagePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo/metadata";
import { buildPairContent } from "@/lib/seo/pair-content";
import { getRelatedPairs, type ConversionPair } from "@/lib/seo/pairs";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  howToJsonLd,
  webApplicationJsonLd,
} from "@/lib/seo/schema";

export function pairMetadata(locale: Locale, pair: ConversionPair): Metadata {
  const c = buildPairContent(pair, locale);
  const A = pair.from.label;
  const B = pair.to.label;
  return pageMetadata({
    locale,
    title: c.title,
    description: c.metaDescription,
    pathFor: (l) => pairPath(l, pair.from.id, pair.to.id),
    keywords:
      locale === "es"
        ? [`convertir ${A} a ${B}`, `${A} a ${B}`, `pasar ${A} a ${B}`, `conversor ${A} ${B}`, `${A} a ${B} online gratis`]
        : [`${A} to ${B}`, `convert ${A} to ${B}`, `${A} to ${B} converter`, `${A} to ${B} online free`],
  });
}

export function PairPage({ locale, pair }: { locale: Locale; pair: ConversionPair }) {
  const dict = getDictionary(locale);
  const t = dict.pair;
  const c = buildPairContent(pair, locale);
  const A = pair.from.label;
  const B = pair.to.label;
  const path = pairPath(locale, pair.from.id, pair.to.id);
  const related = getRelatedPairs(pair);
  const sep = locale === "es" ? "a" : "to";
  const crumbs = [
    { name: dict.breadcrumbHome, href: homePath(locale) },
    { name: dict.nav.formats, href: staticPagePath(locale, "formats") },
    { name: `${A} ${sep} ${B}`, href: path },
  ];

  return (
    <>
      <JsonLd
        data={[
          webApplicationJsonLd({
            locale,
            name: locale === "es" ? `Conversor de ${A} a ${B} — Wasmify` : `${A} to ${B} converter — Wasmify`,
            description: c.metaDescription,
            path,
          }),
          howToJsonLd({ name: t.howTitle(A, B), description: c.intro, steps: c.steps, locale, path }),
          faqJsonLd(c.faq),
          breadcrumbJsonLd(crumbs),
        ]}
      />

      <section className="container max-w-5xl pb-12 pt-6 sm:pb-16 sm:pt-10">
        <Breadcrumbs items={crumbs} label="Breadcrumb" />
        <div className="mt-6 max-w-3xl">
          <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl sm:leading-10 md:text-5xl md:leading-none">
            {c.h1}
          </h1>
          <p className="mt-4 text-pretty leading-relaxed text-muted-foreground sm:text-lg sm:leading-7">{c.intro}</p>
        </div>
        <div className="mt-8">
          <Converter preset={{ kind: pair.kind, format: pair.to.id, fromLabel: A }} />
        </div>
      </section>

      <div className="border-t bg-muted/30">
        <div className="container grid max-w-5xl gap-12 py-14 sm:py-16 md:grid-cols-2">
          <section aria-labelledby="how-title">
            <h2 id="how-title" className="text-2xl font-semibold tracking-tight">
              {t.howTitle(A, B)}
            </h2>
            <ol className="mt-5 space-y-4">
              {c.steps.map((step, i) => (
                <li key={i} id={`step-${i + 1}`} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <p className="pt-0.5 text-sm leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="when-title">
            <h2 id="when-title" className="text-2xl font-semibold tracking-tight">
              {t.whenTitle(A, B)}
            </h2>
            <ul className="mt-5 space-y-3">
              {c.when.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="container max-w-5xl space-y-14 py-14 sm:py-16">
        <div className="grid gap-4 md:grid-cols-2">
          {c.about.map((f) => (
            <section key={f.label} aria-labelledby={`about-${f.label}`} className="rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
              <h2 id={`about-${f.label}`} className="text-xl font-semibold tracking-tight">
                {t.aboutTitle(f.label)}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.summary}</p>
              {f.bestFor.length > 0 && (
                <p className="mt-4 flex gap-2 text-sm">
                  <ThumbsUp className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>
                    <span className="font-medium">{t.bestFor}:</span> {f.bestFor.join(", ")}.
                  </span>
                </p>
              )}
              {f.drawbacks.length > 0 && (
                <p className="mt-2 flex gap-2 text-sm">
                  <ThumbsDown className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span>
                    <span className="font-medium">{t.drawbacks}:</span> {f.drawbacks.join(", ")}.
                  </span>
                </p>
              )}
            </section>
          ))}
        </div>

        <section aria-labelledby="compare-title">
          <h2 id="compare-title" className="text-2xl font-semibold tracking-tight">
            {t.compareTitle(A, B)}
          </h2>
          <div className="mt-5 overflow-x-auto rounded-2xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">{t.property}</th>
                  <th scope="col" className="px-4 py-3 font-mono font-medium">{A}</th>
                  <th scope="col" className="px-4 py-3 font-mono font-medium">{B}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {c.comparison.map((row) => (
                  <tr key={row.property}>
                    <th scope="row" className="px-4 py-3 font-medium text-muted-foreground">{row.property}</th>
                    <td className="px-4 py-3">{row.from}</td>
                    <td className="px-4 py-3">{row.to}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {c.notes.length > 0 && (
          <section aria-labelledby="notes-title">
            <h2 id="notes-title" className="text-2xl font-semibold tracking-tight">{t.notesTitle}</h2>
            <ul className="mt-5 space-y-3">
              {c.notes.map((note) => (
                <li key={note} className="flex gap-3 text-sm leading-relaxed">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  {note}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16">
          <h2 id="faq-title" className="text-2xl font-semibold tracking-tight">{t.faqTitle}</h2>
          <div className="mt-5">
            <FaqList items={c.faq} />
          </div>
        </section>

        {related.length > 0 && (
          <section aria-labelledby="related-title">
            <h2 id="related-title" className="text-2xl font-semibold tracking-tight">{t.relatedTitle}</h2>
            <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {related.map((p) => (
                <li key={`${p.from.id}-${p.to.id}`}>
                  <Link
                    href={pairPath(locale, p.from.id, p.to.id)}
                    className="flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-sm transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <span>
                      {p.from.label} {sep} {p.to.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
