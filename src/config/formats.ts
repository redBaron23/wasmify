/**
 * Single source of truth for every format Wasmify knows about.
 *
 * To support a new format, add an entry to INPUT_FORMATS (what users can drop)
 * and/or OUTPUT_FORMATS (what they can convert to). The dropzone, the format
 * picker, file validation, the "supported formats" section and the
 * conversion engines (via src/lib/formats.ts) all read from here, so no
 * component needs to change.
 */

export type MediaKind = "image" | "video" | "audio";

/**
 * Which engine produces an output: Rust/wasm (+canvas) for images, or
 * ffmpeg.wasm — "video" for video/GIF outputs, "audio" for audio-only outputs
 * (audio files, and audio extracted from videos).
 */
export type ConversionEngine = "image" | "video" | "audio";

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
  /** Audio outputs: show the bitrate picker (lossy codecs). */
  supportsBitrate?: boolean;
}

export const MEDIA_KINDS: Record<MediaKind, { label: string; plural: string }> =
  {
    image: { label: "Image", plural: "Images" },
    video: { label: "Video", plural: "Videos" },
    audio: { label: "Audio file", plural: "Audio files" },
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
  // Audio (decoded by ffmpeg.wasm). Where an extension is shared with a video
  // container (.webm, .mp4, .ogg) the MIME type decides; see findInputFormat.
  { id: "mp3", label: "MP3", kind: "audio", extensions: ["mp3"], mimeTypes: ["audio/mpeg", "audio/mp3"] },
  { id: "wav", label: "WAV", kind: "audio", extensions: ["wav", "wave"], mimeTypes: ["audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"] },
  { id: "ogg", label: "OGG", kind: "audio", extensions: ["ogg", "oga"], mimeTypes: ["audio/ogg", "application/ogg"] },
  { id: "opus", label: "Opus", kind: "audio", extensions: ["opus"], mimeTypes: ["audio/opus"] },
  { id: "aac", label: "AAC", kind: "audio", extensions: ["aac"], mimeTypes: ["audio/aac", "audio/x-aac"] },
  { id: "m4a", label: "M4A", kind: "audio", extensions: ["m4a", "m4b"], mimeTypes: ["audio/mp4", "audio/x-m4a", "audio/m4a"] },
  { id: "flac", label: "FLAC", kind: "audio", extensions: ["flac"], mimeTypes: ["audio/flac", "audio/x-flac"] },
  { id: "wma", label: "WMA", kind: "audio", extensions: ["wma"], mimeTypes: ["audio/x-ms-wma"] },
  { id: "aiff", label: "AIFF", kind: "audio", extensions: ["aiff", "aif", "aifc"], mimeTypes: ["audio/aiff", "audio/x-aiff"] },
  { id: "weba", label: "WebM audio", kind: "audio", extensions: ["weba"], mimeTypes: ["audio/webm"] },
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
  // Video → audio track (ffmpeg.wasm, audio pipeline)
  { id: "mp3", label: "MP3", kind: "video", engine: "audio", description: "Extract audio", mimeType: "audio/mpeg", supportsBitrate: true },
  { id: "m4a", label: "M4A", kind: "video", engine: "audio", description: "Extract audio · AAC", mimeType: "audio/mp4", supportsBitrate: true },
  { id: "ogg", label: "OGG", kind: "video", engine: "audio", description: "Extract audio · Vorbis", mimeType: "audio/ogg", supportsBitrate: true },
  { id: "opus", label: "Opus", kind: "video", engine: "audio", description: "Extract audio · Opus", mimeType: "audio/ogg", supportsBitrate: true },
  { id: "wav", label: "WAV", kind: "video", engine: "audio", description: "Extract audio · lossless", mimeType: "audio/wav" },
  { id: "flac", label: "FLAC", kind: "video", engine: "audio", description: "Extract audio · lossless", mimeType: "audio/flac" },
  // Audio (ffmpeg.wasm)
  { id: "mp3", label: "MP3", kind: "audio", engine: "audio", description: "Plays everywhere", mimeType: "audio/mpeg", recommended: true, supportsBitrate: true },
  { id: "m4a", label: "M4A", kind: "audio", engine: "audio", description: "AAC · Apple devices", mimeType: "audio/mp4", supportsBitrate: true },
  { id: "ogg", label: "OGG", kind: "audio", engine: "audio", description: "Vorbis · open format", mimeType: "audio/ogg", supportsBitrate: true },
  { id: "opus", label: "Opus", kind: "audio", engine: "audio", description: "Best at low bitrates", mimeType: "audio/ogg", supportsBitrate: true },
  { id: "wav", label: "WAV", kind: "audio", engine: "audio", description: "Uncompressed", mimeType: "audio/wav" },
  { id: "flac", label: "FLAC", kind: "audio", engine: "audio", description: "Lossless & smaller", mimeType: "audio/flac" },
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

/** Audio options. `AUTO` lets the encoder pick (VBR / codec default). */
export const AUTO = "auto";

export const AUDIO_BITRATES = [
  { value: AUTO, label: "Auto · High quality" },
  { value: "320", label: "320 kbps · Best" },
  { value: "256", label: "256 kbps" },
  { value: "192", label: "192 kbps · Great" },
  { value: "160", label: "160 kbps" },
  { value: "128", label: "128 kbps · Good" },
  { value: "96", label: "96 kbps" },
  { value: "64", label: "64 kbps · Voice" },
];

export const AUDIO_SAMPLE_RATES = [
  { value: ORIGINAL, label: "Original" },
  { value: "48000", label: "48 kHz" },
  { value: "44100", label: "44.1 kHz · CD" },
  { value: "32000", label: "32 kHz" },
  { value: "22050", label: "22.05 kHz" },
  { value: "16000", label: "16 kHz · Voice" },
];

export const AUDIO_CHANNELS = [
  { value: ORIGINAL, label: "Original" },
  { value: "2", label: "Stereo" },
  { value: "1", label: "Mono" },
];

export const DEFAULT_QUALITY: Record<MediaKind, number> = {
  image: 80,
  video: 75,
  audio: 75,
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
 * no (or a generic) MIME type for MKV, AVI, HEIC, etc. When the MIME type
 * names a different format that also lists the extension (an audio-only
 * .webm reported as audio/webm), the MIME type breaks the tie.
 */
export function findInputFormat(file: File): InputFormat | undefined {
  const ext = getExtension(file.name);
  const mime = file.type.toLowerCase().split(";")[0].trim();
  const byMime = mime ? INPUT_FORMATS.find((f) => f.mimeTypes.includes(mime)) : undefined;
  if (ext && byMime && byMime.kind === "audio" && SHARED_AUDIO_EXTENSIONS.includes(ext))
    return byMime;
  return (
    INPUT_FORMATS.find((f) => ext && f.extensions.includes(ext)) ??
    INPUT_FORMATS.find((f) => mime && f.mimeTypes.includes(mime))
  );
}

/** Video containers that can also hold just audio (judged by MIME type). */
const SHARED_AUDIO_EXTENSIONS = ["webm", "mp4", "mkv"];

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
