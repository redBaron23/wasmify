const HEIC_MIME_TYPES = ["image/heic", "image/heif"];
const HEIC_EXTENSIONS = [".heic", ".heif"];

export function isHeicFile(file: File): boolean {
  if (HEIC_MIME_TYPES.includes(file.type.toLowerCase())) return true;
  const name = file.name.toLowerCase();
  return HEIC_EXTENSIONS.some((ext) => name.endsWith(ext));
}

/**
 * HEIC/HEIF can't be decoded by the `image` crate, so we decode it
 * in the browser (via libheif compiled to WASM) before handing bytes to our
 * Rust converter, which then handles the requested output format.
 */
export async function decodeHeicToJpeg(file: File): Promise<File> {
  return decodeHeic(file, "image/jpeg");
}

/** Lossless decode, used for conversion so we don't re-compress twice. */
export async function decodeHeicToPng(file: File): Promise<File> {
  return decodeHeic(file, "image/png");
}

async function decodeHeic(
  file: File,
  toType: "image/jpeg" | "image/png"
): Promise<File> {
  const heic2any = (await import("heic2any")).default;

  const result = await heic2any({
    blob: file,
    toType,
    quality: 0.95,
  });

  // Multi-image HEIC files return an array; use the primary (first) image.
  const blob = Array.isArray(result) ? result[0] : result;
  const baseName = file.name.replace(/\.(heic|heif)$/i, "");
  const ext = toType === "image/png" ? "png" : "jpg";

  return new File([blob], `${baseName}.${ext}`, { type: toType });
}
