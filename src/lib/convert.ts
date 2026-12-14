import { convertImage, type ConversionSettings } from "./media-converter";
import { convertVideo } from "./video-converter";
import { getOutputFormats, type FileKind } from "./formats";

export type { ConversionSettings };

/**
 * Converts `file` to `settings.format`, routing to the right engine:
 * ffmpeg.wasm for video/audio outputs (including animated GIF -> MP4/WebM),
 * the Rust/wasm image encoder for image outputs.
 */
export async function convertFile(
  file: File,
  kind: FileKind,
  settings: ConversionSettings,
  onProgress: (progress: number) => void
): Promise<Blob> {
  const target = getOutputFormats(file, kind).find((f) => f.value === settings.format);
  const engine = target?.engine ?? kind;
  return engine === "video"
    ? convertVideo(file, settings, onProgress)
    : convertImage(file, settings, onProgress);
}
