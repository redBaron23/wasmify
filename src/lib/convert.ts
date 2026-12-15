import type { ConversionSettings as ImageVideoSettings } from "./media-converter";
import type { AudioOptions } from "./audio-converter";
import type { ConversionReport } from "./video-converter";
import { getOutputFormats, type FileKind } from "./formats";

export type { ConversionReport };

export type ConversionSettings = ImageVideoSettings & {
  /** Audio-only outputs (audio files, or audio extracted from a video). */
  audio?: AudioOptions;
};

/**
 * Converts `file` to `settings.format`, routing to the right engine:
 * ffmpeg.wasm for video outputs (including animated GIF -> MP4/WebM) and audio
 * outputs, the Rust/wasm image encoder for image outputs. Each engine is
 * imported on demand, so ffmpeg is only fetched for audio/video work.
 */
export async function convertFile(
  file: File,
  kind: FileKind,
  settings: ConversionSettings,
  onProgress: (progress: number) => void,
  /** Engine used / light-mode adjustments (video outputs only). */
  onReport?: (report: ConversionReport) => void
): Promise<Blob> {
  const target = getOutputFormats(file, kind).find((f) => f.value === settings.format);
  const engine = target?.engine ?? kind;
  if (engine === "audio") {
    const { convertAudio } = await import("./audio-converter");
    return convertAudio(file, settings, onProgress);
  }
  if (engine === "video") {
    const { convertVideo } = await import("./video-converter");
    return onReport
      ? convertVideo(file, settings, onProgress, onReport)
      : convertVideo(file, settings, onProgress);
  }
  const { convertImage } = await import("./media-converter");
  return convertImage(file, settings, onProgress);
}
