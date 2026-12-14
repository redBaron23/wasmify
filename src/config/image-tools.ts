/**
 * Presets and defaults for the image tools (compress, resize, crop,
 * rotate/flip, metadata). The Rust engine (rust/src/options.rs) does the
 * work; this file only describes what the UI offers.
 */

export const ORIGINAL = "original";
export const CUSTOM = "custom";

export type CompressMode = "quality" | "size";

/** Longest-edge presets ("fit inside N×N") plus percentages. */
export const RESIZE_PRESETS = [
  { value: ORIGINAL, label: "Original size" },
  { value: "3840", label: "4K · 3840 px" },
  { value: "2560", label: "2560 px" },
  { value: "1920", label: "Full HD · 1920 px" },
  { value: "1280", label: "HD · 1280 px" },
  { value: "800", label: "Web · 800 px" },
  { value: "320", label: "Thumbnail · 320 px" },
  { value: "50%", label: "50 %" },
  { value: "25%", label: "25 %" },
  { value: CUSTOM, label: "Custom…" },
] as const;

/** Centred crops; the value is the aspect ratio (width / height). */
export const CROP_PRESETS = [
  { value: ORIGINAL, label: "No crop" },
  { value: "1:1", label: "Square · 1:1" },
  { value: "4:5", label: "Portrait · 4:5" },
  { value: "4:3", label: "4:3" },
  { value: "3:2", label: "3:2" },
  { value: "16:9", label: "Wide · 16:9" },
  { value: "9:16", label: "Story · 9:16" },
] as const;

/** Outputs that can be compressed to a target file size. */
export const SIZE_TARGET_FORMATS = ["jpg", "webp", "avif"];
export const supportsTargetSize = (format: string) =>
  SIZE_TARGET_FORMATS.includes(format);
/** Highest quality tried when compressing to a target size. */
export const SIZE_TARGET_QUALITY = 92;

/** Target-size shortcuts, in KB. */
export const TARGET_SIZE_PRESETS_KB = [100, 250, 500, 1000] as const;

export interface ImageToolSettings {
  compressMode: CompressMode;
  targetSizeKb: number;
  resize: string;
  /** Custom resize box (px); empty = unconstrained. */
  width: string;
  height: string;
  keepAspect: boolean;
  crop: string;
  /** Clockwise degrees: 0, 90, 180, 270. */
  rotate: number;
  flipHorizontal: boolean;
  flipVertical: boolean;
  stripMetadata: boolean;
}

export const DEFAULT_IMAGE_TOOLS: ImageToolSettings = {
  compressMode: "quality",
  targetSizeKb: 250,
  resize: ORIGINAL,
  width: "",
  height: "",
  keepAspect: true,
  crop: ORIGINAL,
  rotate: 0,
  flipHorizontal: false,
  flipVertical: false,
  stripMetadata: true,
};

/** Options understood by the Rust engine (camelCase, see options.rs). */
export interface ImageEngineOptions {
  targetSize?: number;
  resize?: {
    width?: number;
    height?: number;
    percent?: number;
    mode?: "fit" | "fill" | "stretch";
  };
  crop?: { aspectRatio: number };
  rotate?: number;
  flipHorizontal?: boolean;
  flipVertical?: boolean;
  stripMetadata?: boolean;
}

function positive(value: string): number | undefined {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/**
 * Maps UI settings onto engine options. Only non-default values are set so
 * the result doubles as a stable "settings signature".
 */
export function toEngineOptions(
  s: ImageToolSettings,
  lossy: boolean
): ImageEngineOptions {
  const out: ImageEngineOptions = {};
  if (lossy && s.compressMode === "size" && s.targetSizeKb > 0)
    out.targetSize = Math.round(s.targetSizeKb * 1024);

  if (s.resize.endsWith("%")) {
    const percent = Number(s.resize.slice(0, -1));
    if (percent > 0 && percent !== 100) out.resize = { percent };
  } else if (s.resize === CUSTOM) {
    const width = positive(s.width);
    const height = positive(s.height);
    if (width || height)
      out.resize = {
        width,
        height,
        mode: s.keepAspect || !width || !height ? "fit" : "stretch",
      };
  } else if (s.resize !== ORIGINAL) {
    const edge = positive(s.resize);
    if (edge) out.resize = { width: edge, height: edge, mode: "fit" };
  }

  if (s.crop !== ORIGINAL) {
    const [w, h] = s.crop.split(":").map(Number);
    if (w > 0 && h > 0) out.crop = { aspectRatio: w / h };
  }
  const rotate = ((s.rotate % 360) + 360) % 360;
  if (rotate) out.rotate = rotate;
  if (s.flipHorizontal) out.flipHorizontal = true;
  if (s.flipVertical) out.flipVertical = true;
  if (!s.stripMetadata) out.stripMetadata = false;
  return out;
}

/** True when any geometry edit is active (GIF passthrough must re-encode). */
export function hasEdits(o: ImageEngineOptions): boolean {
  return !!(o.resize || o.crop || o.rotate || o.flipHorizontal || o.flipVertical);
}

/** Number of tools changed from their defaults (for the collapsed header). */
export function activeToolCount(s: ImageToolSettings, lossy: boolean): number {
  const o = toEngineOptions(s, lossy);
  return [
    o.targetSize,
    o.resize,
    o.crop,
    o.rotate || o.flipHorizontal || o.flipVertical,
    o.stripMetadata === false,
  ].filter(Boolean).length;
}
