/**
 * Engine-facing view of the format registry.
 *
 * All format data lives in src/config/formats.ts — this module only adapts it
 * to the shape the conversion engines use (`value`/`engine`, lookups by File).
 * Do not add format lists here.
 */
import {
  findInputFormat,
  getDropzoneAccept,
  getExtension,
  getInputFormats,
  getMimeTypeForOutput,
  getOutputFormats as getOutputFormatsForKind,
  formatList,
  type ConversionEngine,
  type MediaKind,
} from "@/config/formats";

export { getExtension };
export type { ConversionEngine };
export type FileKind = MediaKind;

export interface OutputFormat {
  value: string;
  label: string;
  description: string;
  engine: ConversionEngine;
}

export function detectFileKind(file: File): FileKind | null {
  const format = findInputFormat(file);
  if (format) return format.kind;
  // Fall back to the MIME type for files without a usable extension.
  const type = file.type.toLowerCase();
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("audio/")) return "audio";
  return null;
}

export function isGifFile(file: File): boolean {
  return findInputFormat(file)?.id === "gif";
}

/** Outputs available for a single file (GIF also offers MP4/WebM). */
export function getOutputFormats(file: File, kind: FileKind): OutputFormat[] {
  const inputId = findInputFormat(file)?.id;
  return getOutputFormatsForKind(kind, inputId ? [inputId] : []).map((f) => ({
    value: f.id,
    label: f.label,
    description: f.description,
    engine: f.engine,
  }));
}

export function getOutputMimeType(format: string): string {
  const id = format.toLowerCase() === "jpeg" ? "jpg" : format.toLowerCase();
  return getMimeTypeForOutput(id);
}

export const DROPZONE_ACCEPT = getDropzoneAccept();

export const SUPPORTED_INPUT_LABEL = {
  image: formatList(getInputFormats("image")),
  video: formatList(getInputFormats("video")),
  audio: formatList(getInputFormats("audio")),
};
