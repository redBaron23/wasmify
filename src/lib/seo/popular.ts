import { findPair, type ConversionPair } from "./pairs";

/** Most searched conversions, highlighted on the home page and footer. */
const POPULAR: [string, string][] = [
  ["heic", "jpg"],
  ["png", "jpg"],
  ["jpg", "png"],
  ["webp", "jpg"],
  ["mov", "mp4"],
  ["mp4", "gif"],
  ["png", "webp"],
  ["mp4", "mp3"],
  ["jpg", "webp"],
  ["svg", "png"],
  ["avif", "jpg"],
  ["gif", "mp4"],
  ["mkv", "mp4"],
  ["webm", "mp4"],
  ["png", "ico"],
  ["avi", "mp4"],
];

/** Popular pairs that are actually supported (formats may change). */
export function getPopularPairs(limit = POPULAR.length): ConversionPair[] {
  return POPULAR.map(([from, to]) => findPair(from, to))
    .filter((p): p is ConversionPair => !!p)
    .slice(0, limit);
}
