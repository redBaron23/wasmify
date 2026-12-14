import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormatsPage, formatsMetadata } from "@/components/pages/formats-page";
import { HowItWorksPage, howItWorksMetadata } from "@/components/pages/how-it-works-page";
import { PairPage, pairMetadata } from "@/components/pages/pair-page";
import { isLocale } from "@/i18n/config";
import { resolveSlug, slugParams } from "@/lib/seo/routes";

// Every conversion pair (from src/config/formats.ts) and static page is
// prerendered; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return slugParams();
}

async function resolve(params: PageProps<"/[lang]/[slug]">["params"]) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return null;
  const resolved = resolveSlug(lang, slug);
  return resolved ? { lang, resolved } : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[slug]">): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return {};
  const { lang, resolved } = r;
  if (resolved.type === "pair") return pairMetadata(lang, resolved.pair);
  return resolved.page === "formats" ? formatsMetadata(lang) : howItWorksMetadata(lang);
}

export default async function SlugPage({ params }: PageProps<"/[lang]/[slug]">) {
  const r = await resolve(params);
  if (!r) notFound();
  const { lang, resolved } = r;
  if (resolved.type === "pair") return <PairPage locale={lang} pair={resolved.pair} />;
  return resolved.page === "formats" ? (
    <FormatsPage locale={lang} />
  ) : (
    <HowItWorksPage locale={lang} />
  );
}
