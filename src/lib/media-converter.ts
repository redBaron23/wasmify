import { getOutputMimeType, isGifFile } from "./formats";
import type { ImageEngineOptions } from "@/config/image-tools";
import { hasEdits } from "@/config/image-tools";
import type {
  ImageWorkerRequest,
  ImageWorkerResponse,
  ImageWorkerResult,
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
  /** Image tools: compress to size, resize, crop, rotate/flip, metadata. */
  image?: ImageEngineOptions;
};

/* -------------------------------------------------------------------------- */
/*                      Rust/wasm engine (in a Web Worker)                     */
/* -------------------------------------------------------------------------- */

let worker: Worker | null = null;
let nextRequestId = 0;
const pending = new Map<
  number,
  {
    resolve: (result: ImageWorkerResult) => void;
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
      if (msg.type === "done") job.resolve(msg);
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
 * Spins up the image worker and compiles the Rust/wasm engine in the
 * background (called when an image is added) so the first conversion
 * doesn't pay for it. The wasm is never fetched on page load.
 */
export function preloadImageEngine(): void {
  if (typeof Worker === "undefined") return;
  getWorker().postMessage({ id: -1, warmup: true } satisfies ImageWorkerRequest);
}

/** Runs the full decode → edit → encode pipeline in the worker. */
export function processImage(
  bytes: Uint8Array,
  options: Record<string, unknown>,
  onProgress: (progress: number) => void = () => {}
): Promise<ImageWorkerResult> {
  return new Promise((resolve, reject) => {
    const id = nextRequestId++;
    pending.set(id, { resolve, reject, onProgress });
    const request: ImageWorkerRequest = { id, bytes, options };
    getWorker().postMessage(request, [bytes.buffer]);
  });
}

function normalizeFormat(format: string): string {
  const f = format.toLowerCase();
  if (f === "jpeg") return "jpg";
  if (f === "tif") return "tiff";
  return f;
}

/* -------------------------------------------------------------------------- */
/*                                 Pipeline                                    */
/* -------------------------------------------------------------------------- */

export async function convertImage(
  file: File,
  options: ConversionSettings,
  onProgress: (progress: number) => void
): Promise<Blob> {
  const format = normalizeFormat(options.format);
  const mime = getOutputMimeType(format);
  const tools = options.image ?? {};

  onProgress(2);

  // Animated GIF -> GIF: re-encoding would keep only the first frame.
  if (
    format === "gif" &&
    isGifFile(file) &&
    !options.maxWidth &&
    !options.maxHeight &&
    !hasEdits(tools)
  ) {
    onProgress(100);
    return new Blob([file], { type: mime });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  onProgress(5);
  const result = await processImage(
    bytes,
    {
      format,
      quality: options.quality,
      maxWidth: options.maxWidth,
      maxHeight: options.maxHeight,
      ...tools,
    },
    (p) => onProgress(5 + p * 0.95)
  );
  onProgress(100);
  return new Blob([result.bytes as BlobPart], { type: mime });
}

/**
 * Small JPEG thumbnail for inputs browsers can't display (HEIC, TIFF).
 * Decoded by the same Rust engine, so it also respects EXIF orientation.
 */
export async function renderPreview(file: File, maxSize = 480): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await processImage(bytes, {
    format: "jpg",
    quality: 75,
    resize: { width: maxSize, height: maxSize, mode: "fit" },
  });
  return new Blob([result.bytes as BlobPart], { type: "image/jpeg" });
}
