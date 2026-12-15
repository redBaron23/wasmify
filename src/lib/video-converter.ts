import { getOutputMimeType } from "./formats";
import { runFFmpegJob, type ProbeInfo } from "./ffmpeg";
import {
  ConversionError,
  isRetryable,
  toConversionError,
  type ConversionErrorCode,
} from "./conversion-errors";
import {
  MAX_LIGHT_LEVEL,
  deviceMemoryGB,
  even,
  initialLightLevel,
  planVideo,
  type LightAdjustment,
  type VideoPlan,
} from "./video-plan";

/**
 * Video engine.
 *
 * 1. WebCodecs (./webcodecs-converter) when the browser can decode the input
 *    and encode the output: hardware-accelerated where available, and frames
 *    are streamed from the File to the muxer, so memory stays flat.
 * 2. ffmpeg.wasm otherwise (GIF output, AVI input, codecs the browser can't
 *    handle, browsers without WebCodecs). It retries automatically with
 *    lighter settings ("light mode") if the encoder crashes or runs out of
 *    memory, and starts lighter on low-memory devices.
 *
 * Audio-only outputs (MP3, WAV… extracted from a video) go through
 * ./audio-converter instead.
 */

export type VideoConversionSettings = {
  format: string;
  quality: number;
  preserveAudio?: boolean;
  resolution?: string;
  fps?: number;
};

export type VideoEngine = "webcodecs" | "ffmpeg";

/** Extra information about a finished conversion, for the UI. */
export interface ConversionReport {
  engine?: VideoEngine;
  /** Set when light mode reduced the resolution/frame rate. */
  light?: LightAdjustment & {
    /** Why: a crash, running out of memory, or a low-memory device. */
    reason: "encoder-crash" | "out-of-memory" | "device";
  };
}

/** GIFs get huge quickly, so cap their size/frame rate. */
const GIF_MAX_HEIGHT = 480;
const GIF_MAX_FPS = 15;

/** Maps the 0-100 quality slider onto a codec CRF (lower = better). */
function qualityToCrf(best: number, worst: number, quality: number): number {
  const q = Math.min(Math.max(quality, 0), 100) / 100;
  return Math.round(worst - q * (worst - best));
}

/**
 * Scale filter that only ever downsizes and keeps dimensions even. The cap is
 * applied to the short side *after* ffmpeg's auto-rotation, so a phone video
 * with rotation metadata is sized like its upright picture.
 */
function scaleFilter(plan: VideoPlan): string {
  if (plan.shortSide) {
    const s = even(plan.shortSide);
    const flags = plan.fast ? "bilinear" : "lanczos";
    // Quoted so the commas aren't read as filter separators.
    return `scale=w='if(gte(iw,ih),-2,${s})':h='if(gte(iw,ih),${s},-2)':flags=${flags}`;
  }
  // H.264/yuv420p needs even dimensions.
  return "scale=trunc(iw/2)*2:trunc(ih/2)*2";
}

/** libopus in @ffmpeg/core 0.12.10 crashes on stereo input at compression ≥ 5. */
export const OPUS_SAFE_ARGS = ["-compression_level", "4"];

export function buildVideoArgs(
  input: string,
  output: string,
  format: string,
  options: VideoConversionSettings,
  info: ProbeInfo,
  plan: VideoPlan
): string[] {
  const args = ["-hide_banner", "-i", input];
  const keepAudio = options.preserveAudio !== false && info.hasAudio;

  if (!info.hasVideo) {
    throw new ConversionError(
      "no-video",
      "This file has no video track. Pick an audio format (MP3, WAV…) to extract its sound."
    );
  }

  if (format === "gif") {
    let fps = Math.min(plan.fps ?? GIF_MAX_FPS, GIF_MAX_FPS);
    if (info.fps && fps >= info.fps) fps = 0;
    const height = Math.min(plan.shortSide ?? GIF_MAX_HEIGHT, GIF_MAX_HEIGHT);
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
  args.push("-vf", scaleFilter(plan));
  if (plan.fps) args.push("-r", String(plan.fps));

  if (format === "webm") {
    // VP8, not VP9: libvpx-vp9 crashes the single-threaded ffmpeg.wasm core.
    // With VP8, -crf sets the quality and -b:v is the bitrate ceiling. No
    // look-ahead/alt-ref frames: libvpx would otherwise buffer 25 full frames
    // (≈300 MB at 4K) inside the 2 GB wasm heap.
    const ceiling = plan.level >= 3 ? "2M" : plan.level >= 2 ? "4M" : "8M";
    args.push(
      "-c:v",
      "libvpx",
      "-crf",
      String(qualityToCrf(6, 50, options.quality)),
      "-b:v",
      ceiling,
      "-deadline",
      plan.fast ? "realtime" : "good",
      "-cpu-used",
      plan.fast ? "8" : "5",
      "-lag-in-frames",
      "0",
      "-auto-alt-ref",
      "0",
      "-threads",
      "1",
      "-pix_fmt",
      "yuv420p"
    );
    if (keepAudio) args.push("-c:a", "libopus", "-b:a", "128k", ...OPUS_SAFE_ARGS);
  } else {
    // mp4 / mov
    args.push(
      "-c:v",
      "libx264",
      "-preset",
      plan.fast ? "ultrafast" : "veryfast",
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

const samePlan = (a: VideoPlan, b: VideoPlan) =>
  a.shortSide === b.shortSide && a.fps === b.fps && a.fast === b.fast;

/** The next light-mode level that actually changes something, if any. */
export function nextLightLevel(
  info: Pick<ProbeInfo, "width" | "height" | "fps">,
  options: Pick<VideoConversionSettings, "resolution" | "fps">,
  current: VideoPlan
): number | undefined {
  for (let level = current.level + 1; level <= MAX_LIGHT_LEVEL; level++) {
    if (!samePlan(planVideo(info, options, level), current)) return level;
  }
  return undefined;
}

async function convertWithFFmpeg(
  file: File,
  format: string,
  options: VideoConversionSettings,
  onProgress: (progress: number) => void,
  onReport: (report: ConversionReport) => void
): Promise<Blob> {
  const memory = deviceMemoryGB();
  let minLevel = 0;
  let reason: NonNullable<ConversionReport["light"]>["reason"] = "device";
  let lastErrorCode: ConversionErrorCode | undefined;

  for (let attempt = 0; attempt <= MAX_LIGHT_LEVEL; attempt++) {
    let plan: VideoPlan | undefined;
    let probed: ProbeInfo | undefined;
    try {
      const blob = await runFFmpegJob({
        file,
        format,
        onProgress,
        mimeType: getOutputMimeType(format),
        buildArgs: (input, output, info) => {
          probed = info;
          const start = initialLightLevel({ ...info, size: file.size }, memory);
          plan = planVideo(info, options, Math.max(start, minLevel));
          return buildVideoArgs(input, output, format, options, info, plan);
        },
      });
      const done = plan as VideoPlan | undefined;
      onReport({
        engine: "ffmpeg",
        light: done?.adjusted ? { ...done.adjusted, reason } : undefined,
      });
      return blob;
    } catch (error) {
      const failure = toConversionError(error);
      const current = plan as VideoPlan | undefined;
      const next =
        current && probed && isRetryable(failure.code)
          ? nextLightLevel(probed, options, current)
          : undefined;
      if (next === undefined) {
        if (attempt === 0) throw failure;
        throw new ConversionError(failure.code, failure.message, {
          cause: failure,
          retriedLight: true,
        });
      }
      console.warn(
        `Video conversion failed (${failure.code}) at light level ${current?.level}; retrying at level ${next}.`,
        error
      );
      lastErrorCode = failure.code;
      reason = failure.code === "out-of-memory" ? "out-of-memory" : "encoder-crash";
      minLevel = next;
      onProgress(1);
    }
  }
  throw new ConversionError(lastErrorCode ?? "failed", "Video conversion failed.", {
    retriedLight: true,
  });
}

export async function convertVideo(
  file: File,
  options: VideoConversionSettings,
  onProgress: (progress: number) => void,
  onReport: (report: ConversionReport) => void = () => {}
): Promise<Blob> {
  const format = options.format.toLowerCase();

  if (format !== "gif") {
    const { convertWithWebCodecs } = await import("./webcodecs-converter");
    const result = await convertWithWebCodecs(file, { ...options, format }, onProgress);
    if (result) {
      onReport({ engine: "webcodecs" });
      return result;
    }
  }

  return convertWithFFmpeg(file, format, options, onProgress, onReport);
}
