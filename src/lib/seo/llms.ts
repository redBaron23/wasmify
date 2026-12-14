/**
 * /llms.txt and /llms-full.txt (https://llmstxt.org): a plain-markdown map of
 * the site for AI assistants, generated from the same sources as the pages.
 */
import { INPUT_FORMATS, OUTPUT_FORMATS, MEDIA_KINDS } from "@/config/formats";
import { getFormatFacts } from "@/content/format-facts";
import { homePath, pairPath, staticPagePath } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { buildPairContent } from "./pair-content";
import { getConversionPairs, getPairsByKind } from "./pairs";
import { REPO_URL, SITE_URL, absoluteUrl } from "./site";

const labels = (list: { label: string }[]) => [...new Set(list.map((f) => f.label))].join(", ");

function header(): string[] {
  const en = getDictionary("en");
  return [
    "# Wasmify",
    "",
    "> Wasmify is a free, open-source image, video and audio converter that runs entirely in the web browser. Files are converted on the user's device with WebAssembly (a Rust image encoder and ffmpeg.wasm) and are never uploaded to a server. No sign-up, no watermarks, no file limits.",
    "",
    `- Website: ${SITE_URL}`,
    `- Languages: English (${absoluteUrl("/en")}), Spanish (${absoluteUrl("/es")})`,
    `- Source code: ${REPO_URL}`,
    `- Image inputs: ${labels(INPUT_FORMATS.filter((f) => f.kind === "image"))}`,
    `- Video inputs: ${labels(INPUT_FORMATS.filter((f) => f.kind === "video"))}`,
    // Kinds added later (e.g. audio) are listed automatically.
    ...(Object.keys(MEDIA_KINDS) as string[])
      .filter((k) => k !== "image" && k !== "video" && INPUT_FORMATS.some((f) => f.kind === k))
      .map((k) => `- ${(MEDIA_KINDS as Record<string, { label: string }>)[k].label} inputs: ${labels(INPUT_FORMATS.filter((f) => f.kind === k))}`),
    `- Outputs: ${labels(OUTPUT_FORMATS)}`,
    `- Supported conversions: ${getConversionPairs().length}`,
    "",
    "Key facts:",
    "- Privacy: there is no upload step and no conversion server; conversion works offline once the page has loaded.",
    "- Images: Rust `image` crate compiled to WebAssembly, run in a Web Worker. HEIC (pure-Rust decoder) and SVG (resvg) are decoded in Rust; only AVIF input is decoded by the browser. Tools: compress to a target size, resize, crop, rotate/flip, strip EXIF. Transparent areas become white in JPG. ICO output is at most 256×256.",
    "- Video: ffmpeg.wasm (single-threaded core). MP4 = H.264 + AAC, WebM = VP8 + Opus, plus MOV and animated GIF. Resolution, frame rate, quality and audio can be adjusted. The engine (~30 MB) is downloaded on the first video conversion and cached.",
    "- Audio: ffmpeg.wasm reads MP3, WAV, OGG, Opus, AAC, M4A, FLAC, WMA, AIFF and WebM audio and writes MP3, M4A (AAC), OGG (Vorbis), Opus, WAV and FLAC, with bitrate, sample rate, channels, trim and loudness normalization (EBU R128). The same audio outputs can be extracted from any video.",
    "- Batch conversion with per-file progress and .zip download. Works on desktop and mobile browsers.",
    "",
    "## Main pages",
    "",
    `- [Converter (English)](${absoluteUrl(homePath("en"))}): ${en.meta.homeDescription}`,
    `- [Conversor (Español)](${absoluteUrl(homePath("es"))}): ${getDictionary("es").meta.homeDescription}`,
    `- [How it works & privacy](${absoluteUrl(staticPagePath("en", "howItWorks"))}): ${en.howItWorks.metaDescription}`,
    `- [Cómo funciona y privacidad](${absoluteUrl(staticPagePath("es", "howItWorks"))})`,
    `- [Supported formats](${absoluteUrl(staticPagePath("en", "formats"))}): every input and output format with a page per conversion.`,
    `- [Formatos compatibles](${absoluteUrl(staticPagePath("es", "formats"))})`,
    `- [Full text for LLMs](${absoluteUrl("/llms-full.txt")}): all format descriptions and conversion guides in one file.`,
    "",
  ];
}

export function buildLlmsTxt(): string {
  const lines = header();
  for (const { kind, pairs } of getPairsByKind()) {
    lines.push(`## ${MEDIA_KINDS[kind]?.label ?? kind} conversions`, "");
    for (const p of pairs) {
      lines.push(
        `- [${p.from.label} to ${p.to.label}](${absoluteUrl(pairPath("en", p.from.id, p.to.id))}) · [${p.from.label} a ${p.to.label}](${absoluteUrl(pairPath("es", p.from.id, p.to.id))})`
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function buildLlmsFullTxt(): string {
  const lines = header();
  const en = getDictionary("en").howItWorks;
  lines.push("## How Wasmify works", "", en.lead, "");
  for (const s of en.sections) {
    lines.push(`### ${s.title}`, "", s.answer, "", ...s.body.flatMap((b) => [b, ""]));
  }

  lines.push("## Formats", "");
  const ids = [...new Set([...INPUT_FORMATS.map((f) => f.id), ...OUTPUT_FORMATS.map((f) => f.id)])];
  for (const id of ids) {
    const facts = getFormatFacts(id);
    const label = INPUT_FORMATS.find((f) => f.id === id)?.label ?? OUTPUT_FORMATS.find((f) => f.id === id)?.label ?? id;
    if (!facts) continue;
    const t = facts.text.en;
    lines.push(
      `### ${label} — ${facts.fullName}`,
      "",
      t.summary,
      "",
      `- Best for: ${t.bestFor.join(", ")}`,
      `- Drawbacks: ${t.drawbacks.join(", ")}`,
      ""
    );
  }

  lines.push("## Conversion guides", "");
  for (const pair of getConversionPairs()) {
    const c = buildPairContent(pair, "en");
    lines.push(
      `### ${pair.from.label} to ${pair.to.label}`,
      "",
      `URL: ${absoluteUrl(pairPath("en", pair.from.id, pair.to.id))} (Español: ${absoluteUrl(pairPath("es", pair.from.id, pair.to.id))})`,
      "",
      c.intro,
      "",
      "When to convert:",
      ...c.when.map((w) => `- ${w}`),
      ...(c.notes.length ? ["", "Good to know:", ...c.notes.map((n) => `- ${n}`)] : []),
      ""
    );
  }
  return lines.join("\n");
}
