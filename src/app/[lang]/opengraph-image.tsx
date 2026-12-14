import { LOCALES, isLocale, DEFAULT_LOCALE } from "@/i18n/config";
import { OG_SIZE, renderOgImage } from "@/lib/seo/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Wasmify — private image, video and audio converter";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = isLocale(raw) ? raw : DEFAULT_LOCALE;
  return renderOgImage(
    lang === "es"
      ? {
          title: "Convertí imágenes, videos y audio sin subirlos",
          subtitle: "Gratis · Privado · 100 % en tu navegador con WebAssembly",
        }
      : {
          title: "Convert images, videos & audio without uploading them",
          subtitle: "Free · Private · 100% in your browser with WebAssembly",
        }
  );
}
