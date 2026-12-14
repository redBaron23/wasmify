import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { JsonLd } from "@/components/site/json-ld";
import { INPUT_FORMATS, OUTPUT_FORMATS, MEDIA_KINDS, type MediaKind } from "@/config/formats";
import { getFormatFacts } from "@/content/format-facts";
import { homePath, pairPath, staticPagePath, type Locale } from "@/i18n/config";
import { getDictionary, kindNames } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo/metadata";
import { getConversionPairs } from "@/lib/seo/pairs";
import { breadcrumbJsonLd } from "@/lib/seo/schema";
import { absoluteUrl } from "@/lib/seo/site";

export function formatsMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale).formatsPage;
  return pageMetadata({
    locale,
    title: t.metaTitle,
    description: t.metaDescription,
    pathFor: (l) => staticPagePath(l, "formats"),
  });
}

export function FormatsPage({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.formatsPage;
  const path = staticPagePath(locale, "formats");
  const pairs = getConversionPairs();
  const outputIds = [...new Set(OUTPUT_FORMATS.map((f) => f.id))];
  const crumbs = [
    { name: dict.breadcrumbHome, href: homePath(locale) },
    { name: dict.nav.formats, href: path },
  ];
  const kinds = Object.keys(MEDIA_KINDS) as MediaKind[];
  const sep = locale === "es" ? "a" : "to";

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: t.allConversions,
            numberOfItems: pairs.length,
            itemListElement: pairs.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: `${p.from.label} ${sep} ${p.to.label}`,
              url: absoluteUrl(pairPath(locale, p.from.id, p.to.id)),
            })),
          },
          breadcrumbJsonLd(crumbs),
        ]}
      />
      <div className="container max-w-5xl pb-20 pt-6 sm:pt-10">
        <Breadcrumbs items={crumbs} label="Breadcrumb" />
        <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="mt-4 max-w-3xl text-pretty text-lg leading-relaxed">
          {t.lead(INPUT_FORMATS.length, outputIds.length, pairs.length)}
        </p>

        {kinds.map((kind) => {
          const inputs = INPUT_FORMATS.filter((f) => f.kind === kind);
          if (!inputs.length) return null;
          return (
            <section key={kind} aria-labelledby={`kind-${kind}`} className="mt-14">
              <h2 id={`kind-${kind}`} className="text-2xl font-semibold tracking-tight">
                {kindNames(locale, kind).title}
              </h2>
              <div className="mt-5 overflow-x-auto rounded-2xl border bg-card shadow-xs">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">
                    {t.inputs} — {kindNames(locale, kind).title}
                  </caption>
                  <thead className="border-b bg-muted/40">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">{t.format}</th>
                      <th scope="col" className="px-4 py-3 font-medium">{t.extensions}</th>
                      <th scope="col" className="px-4 py-3 font-medium">{t.about}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {inputs.map((f) => (
                      <tr key={f.id} className="align-top">
                        <th scope="row" className="px-4 py-3 font-mono font-medium">{f.label}</th>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {f.extensions.map((e) => `.${e}`).join(" ")}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {getFormatFacts(f.id)?.text[locale].summary ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {inputs.map((f) => {
                  const from = pairs.filter((p) => p.from.id === f.id);
                  if (!from.length) return null;
                  return (
                    <div key={f.id}>
                      <h3 className="font-semibold">{t.conversionsFrom(f.label)}</h3>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {from.map((p) => (
                          <li key={p.to.id}>
                            <Link
                              href={pairPath(locale, p.from.id, p.to.id)}
                              className="inline-block rounded-md border bg-background px-2 py-1 text-xs transition-colors hover:border-primary/50 hover:text-primary"
                            >
                              {p.from.label} {sep} {p.to.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        <section aria-labelledby="outputs-title" className="mt-14">
          <h2 id="outputs-title" className="text-2xl font-semibold tracking-tight">{t.outputs}</h2>
          <div className="mt-5 overflow-x-auto rounded-2xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">{t.format}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t.type}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t.about}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {outputIds.map((id) => {
                  const variants = OUTPUT_FORMATS.filter((f) => f.id === id);
                  return (
                    <tr key={id} className="align-top">
                      <th scope="row" className="px-4 py-3 font-mono font-medium">{variants[0].label}</th>
                      <td className="px-4 py-3 text-muted-foreground">
                        {[...new Set(variants.map((v) => kindNames(locale, v.kind).title))].join(", ")}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {getFormatFacts(id)?.text[locale].summary ?? variants[0].description}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
