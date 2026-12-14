import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { getExtension, getOutputMimeType } from "./formats";

/**
 * ffmpeg.wasm assets are served from /public/ffmpeg/<version> (copied from
 * node_modules by scripts/copy-ffmpeg-assets.mjs; the versioned folder lets
 * them be cached as immutable — see next.config.ts).
 *
 * We pass our own `classWorkerURL` instead of letting the bundler pick up the
 * worker inside @ffmpeg/ffmpeg: once webpack bundles that worker it rewrites
 * its `import(coreURL)` into webpack's module loader, which fails at runtime
 * with `Cannot find module 'blob:...'` — that was why video conversion never
 * worked. The single-threaded core is used, so no SharedArrayBuffer and no
 * COOP/COEP headers are needed.
 */
const FFMPEG_BASE_PATH = process.env.NEXT_PUBLIC_FFMPEG_BASE_PATH ?? "/ffmpeg";

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

/** Rolling buffer of ffmpeg log lines, used for probing and error messages. */
let logLines: string[] = [];
const MAX_LOG_LINES = 400;

function assetURL(file: string): string {
  return new URL(`${FFMPEG_BASE_PATH}/${file}`, window.location.href).href;
}

export async function initFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const ffmpeg = new FFmpeg();

    ffmpeg.on("log", ({ message }) => {
      logLines.push(message);
      if (logLines.length > MAX_LOG_LINES) logLines.splice(0, logLines.length - MAX_LOG_LINES);
    });

    await ffmpeg.load({
      classWorkerURL: assetURL("worker.js"),
      coreURL: assetURL("ffmpeg-core.js"),
      wasmURL: assetURL("ffmpeg-core.wasm"),
    });

    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await loadPromise;
  } catch (error) {
    loadPromise = null;
    console.error("Failed to load ffmpeg.wasm:", error);
    throw new Error(
      "Could not load the video engine (ffmpeg.wasm). Check your connection and try again."
    );
  }
}

/**
 * Starts downloading and compiling ffmpeg.wasm in the background (e.g. as
 * soon as a video is added) so the first conversion starts right away.
 * Errors are ignored here; convertVideo() retries and reports them.
 */
export function preloadFFmpeg(): void {
  initFFmpeg().catch(() => {});
}

/** Drops the instance so the next conversion starts from a fresh worker. */
function resetFFmpeg() {
  try {
    ffmpegInstance?.terminate();
  } catch {
    // ignore
  }
  ffmpegInstance = null;
  loadPromise = null;
}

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

interface ProbeInfo {
  duration?: number; // seconds
  fps?: number;
  width?: number;
  height?: number;
  hasVideo: boolean;
  hasAudio: boolean;
}

function parseTimestamp(value: string): number | undefined {
  const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(value);
  if (!m) return undefined;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

async function probe(ffmpeg: FFmpeg, inputFile: string): Promise<ProbeInfo> {
  logLines = [];
  // With no output file ffmpeg exits with an error, but still prints the
  // stream information we need.
  await ffmpeg.exec(["-hide_banner", "-i", inputFile]);
  const log = logLines.join("\n");

  const info: ProbeInfo = {
    hasVideo: /Stream #.*Video:/.test(log),
    hasAudio: /Stream #.*Audio:/.test(log),
  };

  const durationMatch = /Duration:\s*([\d:.]+)/.exec(log);
  if (durationMatch) info.duration = parseTimestamp(durationMatch[1]);

  const videoLine = log.split("\n").find((l) => /Stream #.*Video:/.test(l));
  if (videoLine) {
    const size = /,\s*(\d{2,5})x(\d{2,5})/.exec(videoLine);
    if (size) {
      info.width = Number(size[1]);
      info.height = Number(size[2]);
    }
    const fps = /([\d.]+)\s*fps/.exec(videoLine) || /([\d.]+)\s*tbr/.exec(videoLine);
    if (fps) info.fps = Number(fps[1]);
  }
  return info;
}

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

  if (format === "mp3") {
    if (!info.hasAudio) {
      throw new Error("This file has no audio track to extract.");
    }
    // libmp3lame VBR: 0 = best, 9 = worst.
    const q = Math.round(9 - (Math.min(Math.max(options.quality, 0), 100) / 100) * 9);
    args.push("-map", "0:a:0", "-vn", "-c:a", "libmp3lame", "-q:a", String(q), output);
    return args;
  }

  if (!info.hasVideo) {
    throw new Error("This file has no video track.");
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

function lastErrorLine(): string {
  const interesting = logLines
    .filter((l) => /error|invalid|not found|unsupported|failed/i.test(l))
    .slice(-2);
  return interesting.join(" ").trim();
}

export async function convertVideo(
  file: File,
  options: VideoConversionSettings,
  onProgress: (progress: number) => void
): Promise<Blob> {
  onProgress(1);
  const ffmpeg = await initFFmpeg();
  onProgress(5);

  const format = options.format.toLowerCase();
  const inputExt = getExtension(file.name) || "bin";
  const inputFile = `input.${inputExt}`;
  const outputFile = `output.${format}`;

  const { fetchFile } = await import("@ffmpeg/util");
  await ffmpeg.writeFile(inputFile, await fetchFile(file));
  onProgress(8);

  let succeeded = false;
  try {
    const info = await probe(ffmpeg, inputFile);
    onProgress(10);

    const args = buildArgs(inputFile, outputFile, format, options, info);

    // Progress: prefer the encoder's `time=` vs. the probed duration (works for
    // every container); fall back to ffmpeg.wasm's own ratio.
    let current = 10;
    const report = (ratio: number) => {
      if (!Number.isFinite(ratio) || ratio <= 0) return;
      const value = 10 + Math.min(ratio, 1) * 88;
      if (value > current) {
        current = value;
        onProgress(Math.round(value));
      }
    };
    const onLog = ({ message }: { message: string }) => {
      if (!info.duration) return;
      const m = /time=\s*([\d:.]+)/.exec(message);
      const t = m && parseTimestamp(m[1]);
      if (t) report(t / info.duration);
    };
    const onFFProgress = ({ progress }: { progress: number }) => report(progress);
    ffmpeg.on("log", onLog);
    ffmpeg.on("progress", onFFProgress);

    logLines = [];
    let code: number;
    try {
      code = await ffmpeg.exec(args);
    } finally {
      ffmpeg.off("log", onLog);
      ffmpeg.off("progress", onFFProgress);
    }

    if (code !== 0) {
      const detail = lastErrorLine();
      throw new Error(`ffmpeg failed (exit code ${code})${detail ? `: ${detail}` : ""}`);
    }

    const data = await ffmpeg.readFile(outputFile);
    const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
    if (bytes.byteLength === 0) throw new Error("ffmpeg produced an empty file");

    succeeded = true;
    onProgress(100);
    return new Blob([bytes], { type: getOutputMimeType(format) });
  } finally {
    if (succeeded) {
      await ffmpeg.deleteFile(inputFile).catch(() => {});
      await ffmpeg.deleteFile(outputFile).catch(() => {});
    } else {
      // A failed run can leave the wasm instance in a bad state; start fresh.
      resetFFmpeg();
    }
  }
}
