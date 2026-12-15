/**
 * Pure planning helpers for video conversions, shared by the WebCodecs and
 * ffmpeg.wasm engines (and unit tested on their own):
 *
 * - "Resolution" presets mean the SHORT side of the frame, so "1080p" keeps a
 *   vertical 1080×1920 reel at 1080×1920 (as phones and editors label it)
 *   instead of shrinking it to 608×1080.
 * - "Light mode" levels: progressively lighter settings used when the
 *   ffmpeg.wasm encoder crashes or runs out of memory, or up front on devices
 *   with little memory. Each level caps the short side and the frame rate and
 *   switches to faster encoder presets.
 */

export const RESOLUTION_SHORT_SIDES: Record<string, number> = {
  "2160p": 2160,
  "1440p": 1440,
  "1080p": 1080,
  "720p": 720,
  "480p": 480,
};

export interface LightLevel {
  /** Short-side cap in pixels (undefined = no cap). */
  maxShortSide?: number;
  maxFps?: number;
  /** Faster encoder presets (less memory and CPU, slightly bigger files). */
  fast: boolean;
}

/** Index 0 = exactly what the user asked for. */
export const LIGHT_LEVELS: readonly LightLevel[] = [
  { fast: false },
  { maxShortSide: 1080, maxFps: 30, fast: false },
  { maxShortSide: 720, maxFps: 30, fast: true },
  { maxShortSide: 480, maxFps: 24, fast: true },
];

export const MAX_LIGHT_LEVEL = LIGHT_LEVELS.length - 1;

export interface SourceInfo {
  width?: number;
  height?: number;
  fps?: number;
  /** Bytes. */
  size?: number;
}

export interface VideoRequest {
  /** "1080p", "720p"… or undefined for the original size. */
  resolution?: string;
  fps?: number;
}

/** What light mode changed compared to the user's request (for the UI). */
export interface LightAdjustment {
  /** Short side of the output, when it was reduced. */
  shortSide?: number;
  /** Frame rate of the output, when it was reduced. */
  fps?: number;
}

export interface VideoPlan {
  level: number;
  /** Short side to scale down to (undefined = keep the source size). */
  shortSide?: number;
  /** Output frame rate (undefined = keep the source's). */
  fps?: number;
  fast: boolean;
  /** Undefined when the output is exactly what was requested. */
  adjusted?: LightAdjustment;
}

const shortSideOf = (src: SourceInfo) =>
  src.width && src.height ? Math.min(src.width, src.height) : undefined;

export const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2);

function minDefined(...values: (number | undefined)[]): number | undefined {
  const defined = values.filter((v): v is number => v !== undefined && v > 0);
  return defined.length ? Math.min(...defined) : undefined;
}

/**
 * The light-mode level to start at, from the device's memory
 * (`navigator.deviceMemory`, in GB: 0.25-8, Chromium only) and the source.
 * Big frames are what make the single-threaded ffmpeg.wasm heap (2 GB max)
 * run out, so only high resolutions on low-memory devices start lighter.
 */
export function initialLightLevel(src: SourceInfo, deviceMemory?: number): number {
  const shortSide = shortSideOf(src);
  const memory = deviceMemory && deviceMemory > 0 ? deviceMemory : undefined;
  if (!shortSide || !memory) return 0;
  if (memory <= 1 && shortSide > 720) return 2;
  if (memory <= 2 && shortSide > 1080) return 1;
  // 4K+ (or a multi-GB file) on a 4 GB phone/laptop.
  if (memory <= 4 && (shortSide > 1440 || (src.size ?? 0) > 2 * 1024 ** 3)) return 1;
  return 0;
}

/** Output size/fps for the given request at a light-mode level. */
export function planVideo(src: SourceInfo, request: VideoRequest, level = 0): VideoPlan {
  const index = Math.min(Math.max(Math.round(level), 0), MAX_LIGHT_LEVEL);
  const limits = LIGHT_LEVELS[index];
  const sourceShort = shortSideOf(src);
  const requestedShort = request.resolution
    ? RESOLUTION_SHORT_SIDES[request.resolution]
    : undefined;

  // What the user's request alone would produce…
  const wantedShort = minDefined(requestedShort, sourceShort);
  // …and with the light-mode cap.
  const cappedShort = minDefined(wantedShort ?? requestedShort, limits.maxShortSide);
  // Only ever scale down.
  const shortSide =
    cappedShort !== undefined && (sourceShort === undefined || cappedShort < sourceShort)
      ? even(cappedShort)
      : undefined;

  const wantedFps = minDefined(request.fps, src.fps);
  const cappedFps = minDefined(wantedFps ?? request.fps, limits.maxFps);
  // Never raise the frame rate above the source's (that only duplicates frames).
  const fps =
    cappedFps !== undefined && (src.fps === undefined || cappedFps < src.fps)
      ? cappedFps
      : undefined;

  const adjusted: LightAdjustment = {};
  if (shortSide !== undefined && (wantedShort === undefined || shortSide < wantedShort))
    adjusted.shortSide = shortSide;
  if (fps !== undefined && (wantedFps === undefined || fps < wantedFps)) adjusted.fps = fps;

  return {
    level: index,
    shortSide,
    fps,
    fast: limits.fast,
    adjusted: adjusted.shortSide || adjusted.fps ? adjusted : undefined,
  };
}

/** Output dimensions (even) for a source and a short-side cap. */
export function scaledSize(
  width: number,
  height: number,
  shortSide?: number
): { width: number; height: number } {
  const short = Math.min(width, height);
  if (!shortSide || shortSide >= short) return { width: even(width), height: even(height) };
  const ratio = shortSide / short;
  return { width: even(Math.round(width * ratio)), height: even(Math.round(height * ratio)) };
}

/** Video bitrate (bits/s) for WebCodecs encoders: quality 0-100 → bits per pixel. */
export function videoBitrate(width: number, height: number, fps: number, quality: number): number {
  const q = Math.min(Math.max(quality, 0), 100) / 100;
  // ~0.03 bpp (small) to ~0.15 bpp (near transparent) for H.264-class codecs
  // at 30 fps. Higher frame rates need less per frame (frames are more alike).
  const bitsPerPixel = 0.03 + q * q * 0.12;
  const frameFactor = 30 * Math.pow(Math.min(Math.max(fps || 30, 1), 60) / 30, 0.6);
  const bitrate = width * height * frameFactor * bitsPerPixel;
  return Math.round(Math.min(Math.max(bitrate, 300_000), 40_000_000));
}

/** `navigator.deviceMemory` where available (Chromium), in GB. */
export function deviceMemoryGB(): number | undefined {
  if (typeof navigator === "undefined") return undefined;
  const value = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof value === "number" && value > 0 ? value : undefined;
}
