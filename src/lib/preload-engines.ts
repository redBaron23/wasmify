import type { MediaKind } from "@/config/formats";

/**
 * Warms up the conversion engines a set of files will need, without blocking
 * the UI: ffmpeg.wasm (~31 MB, only for video/audio files; for videos only
 * downloaded, not started, when WebCodecs is available) and the Rust/wasm
 * image encoder. Neither is downloaded on page load. Failures are ignored —
 * the conversion itself retries and reports errors.
 */
export function preloadEngines(kinds: Iterable<MediaKind>): void {
  const set = new Set(kinds);
  if (set.has("audio")) {
    import("./ffmpeg").then((m) => m.preloadFFmpeg()).catch(() => {});
  } else if (set.has("video")) {
    // Videos go through WebCodecs where the browser has it; ffmpeg.wasm is
    // then only downloaded (for GIF, audio extraction and fallbacks), not run.
    import("./webcodecs-converter")
      .then(({ hasWebCodecs, preloadWebCodecs }) => {
        if (!hasWebCodecs()) return import("./ffmpeg").then((m) => m.preloadFFmpeg());
        preloadWebCodecs();
        return import("./ffmpeg").then((m) => m.prefetchFFmpeg());
      })
      .catch(() => {});
  }
  if (set.has("image")) {
    import("./media-converter")
      .then((m) => m.preloadImageEngine())
      .catch(() => {});
  }
}
