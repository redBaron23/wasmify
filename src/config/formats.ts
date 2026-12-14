/**
 * Single source of truth for every format Wasmify knows about.
 *
 * To support a new format, add an entry to INPUT_FORMATS (what users can drop)
 * and/or OUTPUT_FORMATS (what they can convert to). The dropzone, the format
 * picker, file validation, the "supported formats" section and the
 * conversion engines (via src/lib/formats.ts) all read from here, so no
 * component needs to change.
 */

export type MediaKind = "image" | "video";

/** Which engine produces an output: Rust/wasm (+canvas) or ffmpeg.wasm. */
export type ConversionEngine = "image" | "video";

export interface InputFormat {
  /** Short identifier, usually the canonical extension. */
  id: string;
  /** Human readable label shown in the UI. */
  label: string;
  kind: MediaKind;
  /** File extensions (without the dot), lowercase. */
  extensions: string[];
  /** MIME types browsers report for this format (first one is canonical). */
  mimeTypes: string[];
}

export interface OutputFormat {
  /** Value passed to the converter; also used as the output extension. */
  id: string;
  label: string;
  /** Which group of files this output is offered for. */
  kind: MediaKind;
  /** Engine that produces it (e.g. GIF → MP4 is an image input on ffmpeg). */
  engine: ConversionEngine;
  /** One-line hint shown under the label in the picker. */
  description: string;
  mimeType: string;
  /** Pre-selected when a file of this kind is added. One per kind. */
  recommended?: boolean;
  /** Show the quality slider: the converter honours `quality` for it. */
  supportsQuality?: boolean;
  /** Only offer this output when every input file is one of these formats. */
  onlyFrom?: string[];
}

export const MEDIA_KINDS: Record<MediaKind, { label: string; plural: string }> =
  {
    image: { label: "Image", plural: "Images" },
    video: { label: "Video", plural: "Videos" },
  };

export const INPUT_FORMATS: InputFormat[] = [
  // Images
  { id: "jpg", label: "JPG", kind: "image", extensions: ["jpg", "jpeg", "jfif"], mimeTypes: ["image/jpeg", "image/pjpeg"] },
  { id: "png", label: "PNG", kind: "image", extensions: ["png"], mimeTypes: ["image/png"] },
  { id: "webp", label: "WebP", kind: "image", extensions: ["webp"], mimeTypes: ["image/webp"] },
  { id: "avif", label: "AVIF", kind: "image", extensions: ["avif"], mimeTypes: ["image/avif"] },
  { id: "gif", label: "GIF", kind: "image", extensions: ["gif"], mimeTypes: ["image/gif"] },
  { id: "bmp", label: "BMP", kind: "image", extensions: ["bmp"], mimeTypes: ["image/bmp", "image/x-ms-bmp"] },
  { id: "tiff", label: "TIFF", kind: "image", extensions: ["tif", "tiff"], mimeTypes: ["image/tiff"] },
  { id: "ico", label: "ICO", kind: "image", extensions: ["ico"], mimeTypes: ["image/x-icon", "image/vnd.microsoft.icon"] },
  { id: "svg", label: "SVG", kind: "image", extensions: ["svg"], mimeTypes: ["image/svg+xml"] },
  { id: "heic", label: "HEIC", kind: "image", extensions: ["heic", "heif"], mimeTypes: ["image/heic", "image/heif"] },
  // Videos
  { id: "mp4", label: "MP4", kind: "video", extensions: ["mp4", "m4v"], mimeTypes: ["video/mp4", "video/x-m4v"] },
  { id: "webm", label: "WebM", kind: "video", extensions: ["webm"], mimeTypes: ["video/webm"] },
  { id: "mov", label: "MOV", kind: "video", extensions: ["mov"], mimeTypes: ["video/quicktime"] },
  { id: "avi", label: "AVI", kind: "video", extensions: ["avi"], mimeTypes: ["video/x-msvideo", "video/avi"] },
  { id: "mkv", label: "MKV", kind: "video", extensions: ["mkv"], mimeTypes: ["video/x-matroska"] },
];

export const OUTPUT_FORMATS: OutputFormat[] = [
  // Images (Rust/wasm encoder)
  { id: "webp", label: "WebP", kind: "image", engine: "image", description: "Modern & compact", mimeType: "image/webp", recommended: true, supportsQuality: true },
  { id: "jpg", label: "JPG", kind: "image", engine: "image", description: "Works everywhere", mimeType: "image/jpeg", supportsQuality: true },
  { id: "png", label: "PNG", kind: "image", engine: "image", description: "Lossless", mimeType: "image/png" },
  { id: "avif", label: "AVIF", kind: "image", engine: "image", description: "Next-gen, tiny", mimeType: "image/avif", supportsQuality: true },
  { id: "gif", label: "GIF", kind: "image", engine: "image", description: "256 colors", mimeType: "image/gif", supportsQuality: true },
  { id: "bmp", label: "BMP", kind: "image", engine: "image", description: "Uncompressed", mimeType: "image/bmp" },
  { id: "tiff", label: "TIFF", kind: "image", engine: "image", description: "Print & archive", mimeType: "image/tiff" },
  { id: "ico", label: "ICO", kind: "image", engine: "image", description: "Favicon", mimeType: "image/x-icon" },
  // Animated GIF → video (ffmpeg.wasm)
  { id: "mp4", label: "MP4", kind: "image", engine: "video", description: "GIF → video", mimeType: "video/mp4", supportsQuality: true, onlyFrom: ["gif"] },
  { id: "webm", label: "WebM", kind: "image", engine: "video", description: "GIF → video", mimeType: "video/webm", supportsQuality: true, onlyFrom: ["gif"] },
  // Videos (ffmpeg.wasm)
  { id: "mp4", label: "MP4", kind: "video", engine: "video", description: "Plays everywhere", mimeType: "video/mp4", recommended: true, supportsQuality: true },
  { id: "webm", label: "WebM", kind: "video", engine: "video", description: "Best for the web", mimeType: "video/webm", supportsQuality: true },
  { id: "mov", label: "MOV", kind: "video", engine: "video", description: "Apple devices", mimeType: "video/quicktime", supportsQuality: true },
  { id: "gif", label: "GIF", kind: "video", engine: "video", description: "Animated image", mimeType: "image/gif", supportsQuality: true },
  { id: "mp3", label: "MP3", kind: "video", engine: "video", description: "Extract audio", mimeType: "audio/mpeg", supportsQuality: true },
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

/**
 * Detects the input format. The extension wins because browsers often report
 * no (or a generic) MIME type for MKV, AVI, HEIC, etc.
 */
export function findInputFormat(file: File): InputFormat | undefined {
  const ext = getExtension(file.name);
  const mime = file.type.toLowerCase();
  return (
    INPUT_FORMATS.find((f) => ext && f.extensions.includes(ext)) ??
    INPUT_FORMATS.find((f) => mime && f.mimeTypes.includes(mime))
  );
}

export function getInputFormats(kind: MediaKind): InputFormat[] {
  return INPUT_FORMATS.filter((f) => f.kind === kind);
}

/**
 * Outputs offered for a group of files of `kind`. Pass the input format ids
 * in the group to include outputs restricted with `onlyFrom` (e.g. GIF → MP4
 * appears only when every image is a GIF). Omit them to list everything.
 */
export function getOutputFormats(
  kind: MediaKind,
  inputIds?: string[]
): OutputFormat[] {
  return OUTPUT_FORMATS.filter(
    (f) =>
      f.kind === kind &&
      (!f.onlyFrom ||
        !inputIds ||
        (inputIds.length > 0 && inputIds.every((id) => f.onlyFrom!.includes(id))))
  );
}

export function getOutputFormat(
  id: string,
  kind: MediaKind
): OutputFormat | undefined {
  return OUTPUT_FORMATS.find((f) => f.id === id && f.kind === kind);
}

export function getDefaultOutputFormat(kind: MediaKind): OutputFormat {
  const formats = getOutputFormats(kind, []);
  return formats.find((f) => f.recommended) ?? formats[0];
}

/** Unique output labels for a kind (for copy such as the formats section). */
export function getOutputLabels(kind: MediaKind): { id: string; label: string }[] {
  const seen = new Set<string>();
  return getOutputFormats(kind).filter((f) => !seen.has(f.id) && seen.add(f.id));
}

export function getMimeTypeForOutput(id: string): string {
  return (
    OUTPUT_FORMATS.find((f) => f.id === id.toLowerCase())?.mimeType ??
    "application/octet-stream"
  );
}

/** `accept` map for react-dropzone / the native file picker. */
export function getDropzoneAccept(): Record<string, string[]> {
  const accept: Record<string, string[]> = {};
  for (const format of INPUT_FORMATS) {
    const exts = format.extensions.map((e) => `.${e}`);
    // Some browsers report an empty MIME type (e.g. HEIC), so every format
    // also registers its extensions under its canonical MIME type.
    const [primary, ...rest] = format.mimeTypes;
    accept[primary] = [...(accept[primary] ?? []), ...exts];
    for (const mime of rest) accept[mime] = accept[mime] ?? [];
  }
  return accept;
}

/** "JPG · PNG · WebP…" style list for copy. */
export function formatList(formats: { label: string }[]): string {
  return formats.map((f) => f.label).join(" · ");
}
