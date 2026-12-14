import { getOutputMimeType } from "./formats";
import { runFFmpegJob, type ProbeInfo } from "./ffmpeg";

/**
 * Video engine (ffmpeg.wasm). The instance is shared with the audio engine and
 * loaded lazily in ./ffmpeg. Audio-only outputs (MP3, WAV… extracted from a
 * video) go through ./audio-converter instead.
 */

export type VideoConversionSettings = {
  format: string;
  quality: number;
  preserveAudio?: boolean;
  resolution?: string;
  fps?: number;
};

const RESOLUTION_HEIGHTS: Record<string, number> = {
  "2160p": 2160,
  "1440p": 1440,
  "1080p": 1080,
  "720p": 720,
  "480p": 480,
};

/** GIFs get huge quickly, so cap their size/frame rate. */
const GIF_MAX_HEIGHT = 480;
const GIF_MAX_FPS = 15;

/** Maps the 0-100 quality slider onto a codec CRF (lower = better). */
function qualityToCrf(best: number, worst: number, quality: number): number {
  const q = Math.min(Math.max(quality, 0), 100) / 100;
  return Math.round(worst - q * (worst - best));
}

const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2);

/** Builds a scale filter that only ever downsizes and keeps dimensions even. */
function scaleFilter(info: ProbeInfo, maxHeight?: number): string {
  if (maxHeight && info.height && info.height > maxHeight) {
    return `scale=-2:${even(maxHeight)}:flags=lanczos`;
  }
  if (maxHeight && !info.height) {
    return `scale=-2:trunc(min(${maxHeight}\\,ih)/2)*2:flags=lanczos`;
  }
  // H.264/yuv420p needs even dimensions.
  return "scale=trunc(iw/2)*2:trunc(ih/2)*2";
}

function targetFps(info: ProbeInfo, requested?: number, cap?: number): number | undefined {
  let fps = requested;
  if (cap) fps = fps ? Math.min(fps, cap) : cap;
  if (!fps) return undefined;
  // Never raise the frame rate above the source's (that only duplicates frames).
  if (info.fps && fps >= info.fps) return undefined;
  return fps;
}

function buildArgs(
  input: string,
  output: string,
  format: string,
  options: VideoConversionSettings,
  info: ProbeInfo
): string[] {
  const args = ["-hide_banner", "-i", input];
  const maxHeight = RESOLUTION_HEIGHTS[options.resolution || ""];
  const keepAudio = options.preserveAudio !== false && info.hasAudio;

  if (!info.hasVideo) {
    throw new Error(
      "This file has no video track. Pick an audio format (MP3, WAV…) to extract its sound."
    );
  }

  if (format === "gif") {
    const fps = targetFps(info, options.fps, GIF_MAX_FPS);
    const height = Math.min(maxHeight || GIF_MAX_HEIGHT, GIF_MAX_HEIGHT);
    const filters = [
      fps ? `fps=${fps}` : null,
      info.height && info.height <= height ? null : `scale=-2:${even(height)}:flags=lanczos`,
    ].filter(Boolean);
    const pre = filters.length ? `${filters.join(",")},` : "";
    args.push(
      "-map",
      "0:v:0",
      "-filter_complex",
      `[0:v:0]${pre}split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5`,
      "-loop",
      "0",
      output
    );
    return args;
  }

  args.push("-map", "0:v:0");
  if (keepAudio) args.push("-map", "0:a:0");
  args.push("-vf", scaleFilter(info, maxHeight));

  const fps = targetFps(info, options.fps);
  if (fps) args.push("-r", String(fps));

  if (format === "webm") {
    // VP8, not VP9: libvpx-vp9 crashes the single-threaded ffmpeg.wasm core
    // (the tab's wasm instance aborts). With VP8, -crf sets the quality and
    // -b:v is the bitrate ceiling.
    args.push(
      "-c:v",
      "libvpx",
      "-crf",
      String(qualityToCrf(6, 50, options.quality)),
      "-b:v",
      "8M",
      "-deadline",
      "good",
      "-cpu-used",
      "5",
      "-pix_fmt",
      "yuv420p"
    );
    if (keepAudio) args.push("-c:a", "libopus", "-b:a", "128k");
  } else {
    // mp4 / mov
    args.push(
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      String(qualityToCrf(18, 34, options.quality)),
      "-pix_fmt",
      "yuv420p"
    );
    if (format === "mp4") args.push("-movflags", "+faststart");
    if (keepAudio) args.push("-c:a", "aac", "-b:a", "160k");
  }

  if (!keepAudio) args.push("-an");
  args.push("-sn", "-dn", output);
  return args;
}

export function convertVideo(
  file: File,
  options: VideoConversionSettings,
  onProgress: (progress: number) => void
): Promise<Blob> {
  const format = options.format.toLowerCase();
  return runFFmpegJob({
    file,
    format,
    onProgress,
    mimeType: getOutputMimeType(format),
    buildArgs: (input, output, info) => buildArgs(input, output, format, options, info),
  });
}
