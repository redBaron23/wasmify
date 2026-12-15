import type { VideoConversionSettings } from "./video-converter";

/**
 * Hook for a WebCodecs (hardware-accelerated) video engine. Returning null
 * means "not handled here", and the caller falls back to ffmpeg.wasm. Until
 * that engine lands every video goes through ffmpeg.wasm.
 */
export async function convertWithWebCodecs(
  ...args: [file: File, options: VideoConversionSettings, onProgress: (progress: number) => void]
): Promise<Blob | null> {
  void args;
  return null;
}
