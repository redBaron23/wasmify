/** schema.org JSON-LD builders shared by the pages. */
import { INPUT_FORMATS, OUTPUT_FORMATS } from "@/config/formats";
import { LOCALE_META, type Locale } from "@/i18n/config";
import { AUTHOR, REPO_URL, SITE_NAME, SITE_URL, absoluteUrl } from "./site";

const uniqueLabels = (list: { label: string }[]) => [...new Set(list.map((f) => f.label))];

export function webApplicationJsonLd(opts: {
  locale: Locale;
  name: string;
  description: string;
  path: string;
  featureList?: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    inLanguage: LOCALE_META[opts.locale].htmlLang,
    applicationCategory: "MultimediaApplication",
    applicationSubCategory: "File converter",
    operatingSystem: "Any (runs in a web browser)",
    browserRequirements: "Requires a modern browser with WebAssembly support",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: opts.featureList,
    softwareHelp: absoluteUrl(`/${opts.locale}`),
    author: { "@type": "Person", name: AUTHOR.name, url: AUTHOR.url },
    sameAs: [REPO_URL],
  };
}

export function websiteJsonLd(locale: Locale, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description,
    inLanguage: LOCALE_META[locale].htmlLang,
    publisher: { "@type": "Person", name: AUTHOR.name, url: AUTHOR.url },
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

export function howToJsonLd(opts: {
  name: string;
  description: string;
  steps: string[];
  locale: Locale;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: opts.name,
    description: opts.description,
    inLanguage: LOCALE_META[opts.locale].htmlLang,
    totalTime: "PT1M",
    estimatedCost: { "@type": "MonetaryAmount", currency: "USD", value: "0" },
    tool: [{ "@type": "HowToTool", name: "A modern web browser" }],
    step: opts.steps.map((text, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: text.split(/[.:]/)[0],
      text,
      url: `${absoluteUrl(opts.path)}#step-${i + 1}`,
    })),
  };
}

/** Input/output format labels, for feature lists. */
export function formatFeatureList(locale: Locale): string[] {
  const inputs = uniqueLabels(INPUT_FORMATS).join(", ");
  const outputs = uniqueLabels(OUTPUT_FORMATS).join(", ");
  return locale === "es"
    ? [
        `Lee: ${inputs}`,
        `Genera: ${outputs}`,
        "Conversión 100 % local con WebAssembly, sin subir archivos",
        "Conversión por lotes y descarga en .zip",
        "Calidad, resolución y cuadros por segundo ajustables",
      ]
    : [
        `Reads: ${inputs}`,
        `Writes: ${outputs}`,
        "100% local conversion with WebAssembly, no uploads",
        "Batch conversion and .zip download",
        "Adjustable quality, resolution and frame rate",
      ];
}
