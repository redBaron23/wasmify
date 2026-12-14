import { decodeHeicToPng, isHeicFile } from "./heic-converter";
import { getExtension, getOutputMimeType, isGifFile } from "./formats";
import type {
  ImageWorkerRequest,
  ImageWorkerResponse,
} from "@/workers/image-converter.worker";

export type ConversionSettings = {
  format: string;
  quality: number;
  preserveAudio?: boolean;
  resolution?: string;
  fps?: number;
  /** Optional bounding box for images; they are only ever scaled down. */
  maxWidth?: number;
  maxHeight?: number;
};

/* -------------------------------------------------------------------------- */
/*                      Rust/wasm encoder (in a Web Worker)                    */
/* -------------------------------------------------------------------------- */

let worker: Worker | null = null;
let nextRequestId = 0;
const pending = new Map<
  number,
  {
    resolve: (bytes: Uint8Array) => void;
    reject: (error: Error) => void;
    onProgress: (progress: number) => void;
  }
>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(
    new URL("../workers/image-converter.worker.ts", import.meta.url),
    { type: "module" }
  );
  worker.onmessage = (event: MessageEvent<ImageWorkerResponse>) => {
    const msg = event.data;
    const job = pending.get(msg.id);
    if (!job) return;
    if (msg.type === "progress") {
      job.onProgress(msg.progress);
    } else {
      pending.delete(msg.id);
      if (msg.type === "done") job.resolve(msg.bytes);
      else job.reject(new Error(msg.message));
    }
  };
  worker.onerror = (event) => {
    const error = new Error(event.message || "Image worker crashed");
    for (const job of pending.values()) job.reject(error);
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

/**
 * Spins up the image worker and compiles the Rust/wasm encoder in the
 * background (called when an image is added) so the first conversion
 * doesn't pay for it. The wasm is never fetched on page load.
 */
export function preloadImageEngine(): void {
  if (typeof Worker === "undefined") return;
  getWorker().postMessage({ id: -1, warmup: true } satisfies ImageWorkerRequest);
}

/** Decodes `bytes` (any format the `image` crate reads) and encodes to `options.format`. */
function rustConvert(
  bytes: Uint8Array,
  options: ConversionSettings,
  onProgress: (progress: number) => void
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const id = nextRequestId++;
    pending.set(id, { resolve, reject, onProgress });
    const request: ImageWorkerRequest = {
      id,
      bytes,
      options: {
        format: options.format,
        quality: options.quality,
        maxWidth: options.maxWidth,
        maxHeight: options.maxHeight,
      },
    };
    getWorker().postMessage(request, [bytes.buffer]);
  });
}

/* -------------------------------------------------------------------------- */
/*                         Browser (canvas) helpers                            */
/* -------------------------------------------------------------------------- */

/** Fallback size for SVGs that declare no intrinsic width/height. */
const SVG_DEFAULT_SIZE = 1024;

async function drawToCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available");

  if (blob.type !== "image/svg+xml" && typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      return canvas;
    } catch {
      // fall through to <img> decoding
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (!w || !h) {
      w = h = SVG_DEFAULT_SIZE;
    }
    canvas.width = w;
    canvas.height = h;
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Uses the browser's decoder (AVIF, SVG, ...) and returns lossless PNG bytes. */
async function browserDecodeToPng(blob: Blob): Promise<Uint8Array> {
  const canvas = await drawToCanvas(blob);
  const png = await canvasToBlob(canvas, "image/png");
  if (!png) throw new Error("The browser could not decode this image");
  return new Uint8Array(await png.arrayBuffer());
}

/* -------------------------------------------------------------------------- */
/*                                 Pipeline                                    */
/* -------------------------------------------------------------------------- */

/** Inputs the Rust decoder can't read; the browser decodes them first. */
const BROWSER_DECODED_EXTENSIONS = ["svg", "avif"];

function normalizeFormat(format: string): string {
  const f = format.toLowerCase();
  if (f === "jpeg") return "jpg";
  if (f === "tif") return "tiff";
  return f;
}

export async function convertImage(
  file: File,
  options: ConversionSettings,
  onProgress: (progress: number) => void
): Promise<Blob> {
  const format = normalizeFormat(options.format);
  const settings = { ...options, format };
  const ext = getExtension(file.name);
  const mime = getOutputMimeType(format);

  onProgress(2);

  // Animated GIF -> GIF: re-encoding would keep only the first frame.
  if (format === "gif" && isGifFile(file) && !options.maxWidth && !options.maxHeight) {
    onProgress(100);
    return new Blob([file], { type: mime });
  }

  // 1. Get bytes the Rust decoder understands.
  let input: Uint8Array;
  if (isHeicFile(file)) {
    input = new Uint8Array(await (await decodeHeicToPng(file)).arrayBuffer());
  } else if (BROWSER_DECODED_EXTENSIONS.includes(ext) || file.type === "image/svg+xml") {
    const typed =
      ext === "svg" ? new Blob([file], { type: "image/svg+xml" }) : file;
    input = await browserDecodeToPng(typed);
  } else {
    input = new Uint8Array(await file.arrayBuffer());
  }
  onProgress(10);

  const scaled = (p: number) => onProgress(10 + p * 0.85);

  // 2. Lossy WebP: the Rust encoder is lossless-only, so use the browser's
  //    encoder when it supports WebP (Chrome, Edge, Firefox). Otherwise fall
  //    back to lossless WebP from Rust.
  if (format === "webp" && options.quality < 100) {
    try {
      const png = await rustConvert(input.slice(), { ...settings, format: "png" }, (p) =>
        scaled(p * 0.6)
      );
      const canvas = await drawToCanvas(new Blob([png], { type: "image/png" }));
      const webp = await canvasToBlob(canvas, "image/webp", options.quality / 100);
      if (webp && webp.type === "image/webp") {
        onProgress(100);
        return webp;
      }
    } catch (error) {
      console.warn("Canvas WebP encoding failed, using lossless encoder:", error);
    }
  }

  // 3. Encode with Rust. If its decoder rejects the input (e.g. an exotic
  //    sub-format), retry with the browser's decoder.
  let output: Uint8Array;
  try {
    output = await rustConvert(input.slice(), settings, scaled);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.startsWith("Error decoding image")) throw error;
    const png = await browserDecodeToPng(file);
    output = await rustConvert(png, settings, scaled);
  }

  onProgress(100);
  return new Blob([output], { type: mime });
}
