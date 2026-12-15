import type { VideoConversionSettings } from "./video-converter";

/** Placeholder until the WebCodecs engine lands: always falls back to ffmpeg. */
export async function convertWithWebCodecs(
  _file: File,
  _options: VideoConversionSettings,
  _onProgress: (progress: number) => void
): Promise<Blob | null> {
  return null;
}
