/**
 * Conversion pairs (PNG → JPG, MP4 → WebM…) derived from src/config/formats.ts.
 *
 * Every landing page, sitemap entry and llms.txt line is generated from this
 * list, so adding an input or output format there (images, video, audio…)
 * creates its landing pages automatically. Only pairs the converter really
 * supports are listed: the output must be offered for that single input
 * (respecting `onlyFrom`) and differ from it.
 */
import {
  INPUT_FORMATS,
  getOutputFormats,
  type InputFormat,
  type MediaKind,
  type OutputFormat,
} from "@/config/formats";
import { parsePairSlug, type Locale } from "@/i18n/config";

export interface ConversionPair {
  from: InputFormat;
  to: OutputFormat;
  /** Group the converter puts the input in (decides which output picker). */
  kind: MediaKind;
}

let cache: ConversionPair[] | undefined;

export function getConversionPairs(): ConversionPair[] {
  if (cache) return cache;
  const pairs: ConversionPair[] = [];
  const seen = new Set<string>();
  for (const from of INPUT_FORMATS) {
    for (const to of getOutputFormats(from.kind, [from.id])) {
      const key = `${from.id}:${to.id}`;
      if (to.id === from.id || seen.has(key)) continue;
      seen.add(key);
      pairs.push({ from, to, kind: from.kind });
    }
  }
  cache = pairs;
  return pairs;
}

export function findPair(from: string, to: string): ConversionPair | undefined {
  return getConversionPairs().find((p) => p.from.id === from && p.to.id === to);
}

export function findPairBySlug(
  locale: Locale,
  slug: string
): ConversionPair | undefined {
  const ids = parsePairSlug(locale, slug);
  return ids ? findPair(ids.from, ids.to) : undefined;
}

/**
 * Pairs to link from a landing page: the reverse conversion, other targets
 * for the same source, and other sources for the same target.
 */
export function getRelatedPairs(pair: ConversionPair, limit = 12): ConversionPair[] {
  const all = getConversionPairs();
  const isSelf = (p: ConversionPair) =>
    p.from.id === pair.from.id && p.to.id === pair.to.id;
  const reverse = all.filter(
    (p) => p.from.id === pair.to.id && p.to.id === pair.from.id
  );
  const sameFrom = all.filter((p) => p.from.id === pair.from.id && !isSelf(p));
  const sameTo = all.filter((p) => p.to.id === pair.to.id && !isSelf(p));

  const result: ConversionPair[] = [];
  const add = (p: ConversionPair) => {
    if (!result.some((r) => r.from.id === p.from.id && r.to.id === p.to.id))
      result.push(p);
  };
  reverse.forEach(add);
  // Interleave so both groups are represented even with a small limit.
  for (let i = 0; i < Math.max(sameFrom.length, sameTo.length); i++) {
    if (sameFrom[i]) add(sameFrom[i]);
    if (sameTo[i]) add(sameTo[i]);
  }
  return result.slice(0, limit);
}

/** Pairs grouped by source kind, for the formats page and llms.txt. */
export function getPairsByKind(): { kind: MediaKind; pairs: ConversionPair[] }[] {
  const groups = new Map<MediaKind, ConversionPair[]>();
  for (const pair of getConversionPairs()) {
    groups.set(pair.kind, [...(groups.get(pair.kind) ?? []), pair]);
  }
  return [...groups].map(([kind, pairs]) => ({ kind, pairs }));
}
