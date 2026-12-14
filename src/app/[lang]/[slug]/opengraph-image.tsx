import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { OG_SIZE, renderOgImage } from "@/lib/seo/og";
import { resolveSlug, slugParams } from "@/lib/seo/routes";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Wasmify";

export function generateStaticParams() {
  return slugParams();
}

export default async function Image({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang: raw, slug } = await params;
  const lang = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const resolved = resolveSlug(lang, slug);
  const es = lang === "es";
  const subtitle = es
    ? "Gratis · Sin subir archivos · En tu navegador"
    : "Free · No upload · Runs in your browser";

  if (resolved?.type === "pair") {
    const { from, to } = resolved.pair;
    return renderOgImage({
      badge: `${from.label} → ${to.label}`,
      title: es ? `Convertí ${from.label} a ${to.label} online, gratis y privado` : `Convert ${from.label} to ${to.label} online, free and private`,
      subtitle,
    });
  }
  const dict = getDictionary(lang);
  return renderOgImage({
    title:
      resolved?.type === "static" && resolved.page === "formats"
        ? dict.formatsPage.title
        : dict.howItWorks.title,
    subtitle,
  });
}
