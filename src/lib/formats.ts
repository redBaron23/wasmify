/**
 * Single source of truth for which files we accept and what they can be
 * converted to. UI components read from here instead of hard-coding lists.
 */

export type FileKind = "image" | "video";

/** Which engine produces a given output: Rust/wasm (+canvas) or ffmpeg.wasm. */
export type ConversionEngine = "image" | "video";

export interface OutputFormat {
  value: string;
  label: string;
  description: string;
  engine: ConversionEngine;
}

export const IMAGE_INPUT_EXTENSIONS = [
  "jpg",
  "jpeg",
  "jfif",
  "png",
  "webp",
  "avif",
  "gif",
  "bmp",
  "tif",
  "tiff",
  "ico",
  "svg",
  "heic",
  "heif",
] as const;

export const VIDEO_INPUT_EXTENSIONS = [
  "mp4",
  "m4v",
  "webm",
  "mov",
  "avi",
  "mkv",
] as const;

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  bmp: "image/bmp",
  tif: "image/tiff",
  tiff: "image/tiff",
  ico: "image/x-icon",
  svg: "image/svg+xml",
  heic: "image/heic",
  heif: "image/heif",
};

const VIDEO_MIME_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/x-m4v",
  webm: "video/webm",
  mov: "video/quicktime",
  avi: "video/x-msvideo",
  mkv: "video/x-matroska",
};

const OUTPUT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  bmp: "image/bmp",
  tiff: "image/tiff",
  ico: "image/x-icon",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
};

export const IMAGE_OUTPUT_FORMATS: OutputFormat[] = [
  { value: "webp", label: "WebP", description: "Recommended", engine: "image" },
  { value: "png", label: "PNG", description: "Lossless", engine: "image" },
  { value: "jpg", label: "JPG", description: "Smaller Size", engine: "image" },
  { value: "avif", label: "AVIF", description: "Next-Gen", engine: "image" },
  { value: "gif", label: "GIF", description: "256 Colors", engine: "image" },
  { value: "bmp", label: "BMP", description: "Uncompressed", engine: "image" },
  { value: "tiff", label: "TIFF", description: "Print", engine: "image" },
  { value: "ico", label: "ICO", description: "Favicon", engine: "image" },
];

export const VIDEO_OUTPUT_FORMATS: OutputFormat[] = [
  { value: "mp4", label: "MP4", description: "Recommended", engine: "video" },
  { value: "webm", label: "WebM", description: "Better Compression", engine: "video" },
  { value: "mov", label: "MOV", description: "Apple", engine: "video" },
  { value: "gif", label: "GIF", description: "Animated", engine: "video" },
  { value: "mp3", label: "MP3", description: "Extract Audio", engine: "video" },
];

/** Extra outputs offered for animated GIF input (handled by ffmpeg). */
const GIF_TO_VIDEO_FORMATS: OutputFormat[] = [
  { value: "mp4", label: "MP4", description: "Animated GIF → Video", engine: "video" },
  { value: "webm", label: "WebM", description: "Animated GIF → Video", engine: "video" },
];

export function getExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx === -1 ? "" : name.slice(idx + 1).toLowerCase();
}

export function detectFileKind(file: File): FileKind | null {
  const ext = getExtension(file.name);
  if ((VIDEO_INPUT_EXTENSIONS as readonly string[]).includes(ext)) return "video";
  if ((IMAGE_INPUT_EXTENSIONS as readonly string[]).includes(ext)) return "image";
  // Fall back to the MIME type for files without a usable extension.
  const type = file.type.toLowerCase();
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("image/")) return "image";
  return null;
}

export function isGifFile(file: File): boolean {
  return getExtension(file.name) === "gif" || file.type === "image/gif";
}

export function getOutputFormats(file: File, kind: FileKind): OutputFormat[] {
  if (kind === "video") return VIDEO_OUTPUT_FORMATS;
  if (isGifFile(file)) return [...IMAGE_OUTPUT_FORMATS, ...GIF_TO_VIDEO_FORMATS];
  return IMAGE_OUTPUT_FORMATS;
}

export function getOutputMimeType(format: string): string {
  return OUTPUT_MIME[format.toLowerCase()] ?? "application/octet-stream";
}

/** `accept` map for react-dropzone / <input accept>. */
export const DROPZONE_ACCEPT: Record<string, string[]> = (() => {
  const accept: Record<string, string[]> = {};
  const add = (map: Record<string, string>) => {
    for (const [ext, mime] of Object.entries(map)) {
      (accept[mime] ??= []).push(`.${ext}`);
    }
  };
  add(IMAGE_MIME_BY_EXT);
  add(VIDEO_MIME_BY_EXT);
  // Common alternate MIME types reported by some OSes/browsers.
  accept["image/vnd.microsoft.icon"] = [".ico"];
  accept["video/avi"] = [".avi"];
  return accept;
})();

export const SUPPORTED_INPUT_LABEL = {
  image: "JPG · PNG · WebP · AVIF · GIF · BMP · TIFF · ICO · SVG · HEIC",
  video: "MP4 · WebM · MOV · AVI · MKV · GIF",
};
