import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Film, ImageIcon, Lock, Music, Sparkles, Zap } from "lucide-react";
import { Converter } from "@/components/converter/converter";
import { FaqList } from "@/components/site/faq-list";
import { JsonLd } from "@/components/site/json-ld";
import {
  MEDIA_KINDS,
  MediaKind,
  getInputFormats,
  getOutputLabels,
} from "@/config/formats";
import { homePath, isLocale, pairPath, staticPagePath } from "@/i18n/config";
import { getDictionary, kindNames } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo/metadata";
import { getPopularPairs } from "@/lib/seo/popular";
import {
  faqJsonLd,
  formatFeatureList,
  webApplicationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/schema";

const VALUE_ICONS = [Lock, Zap, Sparkles];

const KIND_ICONS: Record<string, typeof ImageIcon> = {
  image: ImageIcon,
  video: Film,
  audio: Music,
};

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang).meta;
  return pageMetadata({
    locale: lang,
    title: t.homeTitle,
    description: t.homeDescription,
    pathFor: homePath,
  });
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const t = dict.home;
  const sep = lang === "es" ? "a" : "to";

  return (
    <>
      <JsonLd
        data={[
          websiteJsonLd(lang, dict.meta.homeDescription),
          webApplicationJsonLd({
            locale: lang,
            name: "Wasmify",
            description: dict.meta.homeDescription,
            path: homePath(lang),
            featureList: formatFeatureList(lang),
          }),
          faqJsonLd(t.faq),
        ]}
      />

      {/* Hero + converter */}
      <section className="container max-w-5xl pb-16 pt-6 sm:pb-24 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            {t.badge}
          </p>
          <h1 className="mt-4 text-balance text-[2rem] font-semibold leading-[1.1] tracking-tight sm:mt-5 sm:text-5xl sm:leading-none md:text-6xl">
            {t.h1a}{" "}
            <span className="bg-linear-to-r from-primary to-fuchsia-500 bg-clip-text text-transparent">
              {t.h1b}
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-[15px] text-muted-foreground sm:mt-4 sm:text-lg">
            {t.subtitle}
          </p>
        </div>

        <ul className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm sm:mt-7 sm:gap-x-6">
          {t.valueProps.map(({ title, text }, i) => {
            const Icon = VALUE_ICONS[i] ?? Sparkles;
            return (
              <li key={title} className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                </span>
                <span>
                  <span className="font-medium">{title}</span>
                  <span className="hidden text-muted-foreground sm:inline"> · {text}</span>
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 sm:mt-10">
          <Converter />
        </div>
      </section>

      {/* What is it (direct, citable answer) */}
      <section aria-labelledby="what-title" className="border-t py-14 sm:py-16">
        <div className="container max-w-3xl">
          <h2 id="what-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t.whatTitle}
          </h2>
          <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">{t.whatText}</p>
          <Link
            href={staticPagePath(lang, "howItWorks")}
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {dict.nav.howItWorks}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* Supported formats */}
      <section
        id="formats"
        className="scroll-mt-16 border-t bg-muted/30 py-16 sm:py-20"
        aria-labelledby="formats-title"
      >
        <div className="container max-w-5xl">
          <div className="max-w-xl">
            <h2 id="formats-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.formatsTitle}
            </h2>
            <p className="mt-2 text-muted-foreground">{t.formatsText}</p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(MEDIA_KINDS) as MediaKind[]).map((kind) => {
              const Icon = KIND_ICONS[kind] ?? ImageIcon;
              return (
                <div key={kind} className="rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <h3 className="font-semibold">{kindNames(lang, kind).title}</h3>
                  </div>
                  <dl className="mt-5 space-y-4 text-sm">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {t.convertFrom}
                      </dt>
                      <dd className="mt-2 flex flex-wrap gap-1.5">
                        {getInputFormats(kind).map((f) => (
                          <span key={f.id} className="rounded-md border bg-background px-2 py-0.5 font-mono text-xs">
                            {f.label}
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {t.convertTo}
                      </dt>
                      <dd className="mt-2 flex flex-wrap gap-1.5">
                        {getOutputLabels(kind).map((f) => (
                          <span
                            key={f.id}
                            className="rounded-md border border-primary/30 bg-primary/5 px-2 py-0.5 font-mono text-xs text-primary"
                          >
                            {f.label}
                          </span>
                        ))}
                      </dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>

          <h3 className="mt-12 text-lg font-semibold tracking-tight">{t.popularTitle}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t.popularText}</p>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {getPopularPairs().map((p) => (
              <li key={`${p.from.id}-${p.to.id}`}>
                <Link
                  href={pairPath(lang, p.from.id, p.to.id)}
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
          <Link
            href={staticPagePath(lang, "formats")}
            className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {t.allFormats}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-16 py-16 sm:py-20" aria-labelledby="faq-title">
        <div className="container grid max-w-5xl gap-8 md:grid-cols-[1fr_1.6fr] md:gap-12">
          <div>
            <h2 id="faq-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.faqTitle}
            </h2>
            <p className="mt-2 text-muted-foreground">{t.faqSubtitle}</p>
          </div>
          <FaqList items={t.faq} />
        </div>
      </section>
    </>
  );
}
