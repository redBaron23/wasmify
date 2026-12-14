import type { MediaKind } from "@/config/formats";

/**
 * Warms up the conversion engines a set of files will need, without blocking
 * the UI: ffmpeg.wasm (~31 MB, only when a video is added) and the Rust/wasm
 * image encoder. Neither is downloaded on page load. Failures are ignored —
 * the conversion itself retries and reports errors.
 */
export function preloadEngines(kinds: Iterable<MediaKind>): void {
  const set = new Set(kinds);
  if (set.has("video")) {
    import("./video-converter").then((m) => m.preloadFFmpeg()).catch(() => {});
  }
  if (set.has("image")) {
    import("./media-converter")
      .then((m) => m.preloadImageEngine())
      .catch(() => {});
  }
}
