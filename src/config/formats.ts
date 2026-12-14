/**
 * Single source of truth for every format the UI knows about.
 *
 * To support a new format, add an entry to INPUT_FORMATS (what users can drop)
 * and/or OUTPUT_FORMATS (what they can convert to). The dropzone, the format
 * picker, the "supported formats" section and file validation all read from
 * here, so no component needs to change.
 */

export type MediaKind = "image" | "video";

export interface InputFormat {
  /** Short identifier, usually the canonical extension. */
  id: string;
  /** Human readable label shown in the UI. */
  label: string;
  kind: MediaKind;
  /** File extensions (without the dot), lowercase. */
  extensions: string[];
  /** MIME types browsers report for this format. */
  mimeTypes: string[];
}

export interface OutputFormat {
  /** Value passed to the converter; also used as the output extension. */
  id: string;
  label: string;
  kind: MediaKind;
  /** One-line hint shown under the label in the picker. */
  description: string;
  mimeType: string;
  /** Pre-selected when a file of this kind is added. One per kind. */
  recommended?: boolean;
  /**
   * Show the quality slider. Only enable it when the converter actually
   * honours `quality` for this format.
   */
  supportsQuality?: boolean;
}

export const MEDIA_KINDS: Record<MediaKind, { label: string; plural: string }> =
  {
    image: { label: "Image", plural: "Images" },
    video: { label: "Video", plural: "Videos" },
  };

export const INPUT_FORMATS: InputFormat[] = [
  // Images
  { id: "jpg", label: "JPG", kind: "image", extensions: ["jpg", "jpeg"], mimeTypes: ["image/jpeg"] },
  { id: "png", label: "PNG", kind: "image", extensions: ["png"], mimeTypes: ["image/png"] },
  { id: "webp", label: "WebP", kind: "image", extensions: ["webp"], mimeTypes: ["image/webp"] },
  { id: "gif", label: "GIF", kind: "image", extensions: ["gif"], mimeTypes: ["image/gif"] },
  { id: "heic", label: "HEIC", kind: "image", extensions: ["heic", "heif"], mimeTypes: ["image/heic", "image/heif"] },
  // Videos
  { id: "mp4", label: "MP4", kind: "video", extensions: ["mp4", "m4v"], mimeTypes: ["video/mp4"] },
  { id: "webm", label: "WebM", kind: "video", extensions: ["webm"], mimeTypes: ["video/webm"] },
  { id: "mov", label: "MOV", kind: "video", extensions: ["mov"], mimeTypes: ["video/quicktime"] },
  { id: "mkv", label: "MKV", kind: "video", extensions: ["mkv"], mimeTypes: ["video/x-matroska"] },
  { id: "avi", label: "AVI", kind: "video", extensions: ["avi"], mimeTypes: ["video/x-msvideo"] },
];

export const OUTPUT_FORMATS: OutputFormat[] = [
  // Images
  { id: "webp", label: "WebP", kind: "image", description: "Modern & compact", mimeType: "image/webp", recommended: true },
  { id: "jpg", label: "JPG", kind: "image", description: "Works everywhere", mimeType: "image/jpeg" },
  { id: "png", label: "PNG", kind: "image", description: "Lossless", mimeType: "image/png" },
  { id: "gif", label: "GIF", kind: "image", description: "Animations", mimeType: "image/gif" },
  // Videos
  { id: "mp4", label: "MP4", kind: "video", description: "Plays everywhere", mimeType: "video/mp4", recommended: true, supportsQuality: true },
  { id: "webm", label: "WebM", kind: "video", description: "Best for the web", mimeType: "video/webm", supportsQuality: true },
  { id: "mov", label: "MOV", kind: "video", description: "Apple devices", mimeType: "video/quicktime", supportsQuality: true },
];

/** Extra video options. `ORIGINAL` means "keep the source value". */
export const ORIGINAL = "original";
export const VIDEO_RESOLUTIONS = [
  { value: ORIGINAL, label: "Original" },
  { value: "2160p", label: "4K · 2160p" },
  { value: "1440p", label: "2K · 1440p" },
  { value: "1080p", label: "Full HD · 1080p" },
  { value: "720p", label: "HD · 720p" },
  { value: "480p", label: "SD · 480p" },
];

export const VIDEO_FRAME_RATES = [
  { value: ORIGINAL, label: "Original" },
  { value: "60", label: "60 fps · Smooth" },
  { value: "30", label: "30 fps · Standard" },
  { value: "24", label: "24 fps · Cinematic" },
];

export const DEFAULT_QUALITY: Record<MediaKind, number> = {
  image: 80,
  video: 75,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function getExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function findInputFormat(file: File): InputFormat | undefined {
  const mime = file.type.toLowerCase();
  const ext = getExtension(file.name);
  return (
    INPUT_FORMATS.find((f) => ext && f.extensions.includes(ext)) ??
    INPUT_FORMATS.find((f) => mime && f.mimeTypes.includes(mime))
  );
}

export function getInputFormats(kind: MediaKind): InputFormat[] {
  return INPUT_FORMATS.filter((f) => f.kind === kind);
}

export function getOutputFormats(kind: MediaKind): OutputFormat[] {
  return OUTPUT_FORMATS.filter((f) => f.kind === kind);
}

export function getOutputFormat(id: string, kind: MediaKind) {
  return OUTPUT_FORMATS.find((f) => f.id === id && f.kind === kind);
}

export function getDefaultOutputFormat(kind: MediaKind): OutputFormat {
  const formats = getOutputFormats(kind);
  return formats.find((f) => f.recommended) ?? formats[0];
}

/** `accept` map for react-dropzone / the native file picker. */
export function getDropzoneAccept(): Record<string, string[]> {
  const accept: Record<string, string[]> = {};
  for (const format of INPUT_FORMATS) {
    const exts = format.extensions.map((e) => `.${e}`);
    // Some browsers report an empty MIME type (e.g. HEIC), so every format
    // also registers its extensions under its primary MIME type.
    const [primary, ...rest] = format.mimeTypes;
    accept[primary] = [...(accept[primary] ?? []), ...exts];
    for (const mime of rest) accept[mime] = accept[mime] ?? [];
  }
  return accept;
}

/** "JPG, PNG, WebP…" style list for copy. */
export function formatList(formats: { label: string }[]): string {
  return formats.map((f) => f.label).join(" · ");
}
