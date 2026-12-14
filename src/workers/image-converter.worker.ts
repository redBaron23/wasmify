/// <reference lib="webworker" />
// Runs the Rust/wasm image engine off the main thread so the UI (and the
// progress bar) stays responsive. Every step — decoding (incl. HEIC),
// rotate/flip/crop/resize and encoding — happens in Rust. SVGs are rasterized
// by a second Rust module (resvg) that is only downloaded for SVG input. The
// browser's decoder is only used for inputs Rust can't read (AVIF: libdav1d is
// C with hand-written assembly and the pure-Rust AV1 decoders are AGPL).
import wasmInit, {
  can_decode,
  process,
  process_rgba,
  sniff_format,
  type ProcessResult,
} from "../wasm/media_converter";

export type ImageWorkerRequest =
  | {
      id: number;
      bytes: Uint8Array;
      /** Passed to Rust as-is; see rust/src/options.rs. */
      options: Record<string, unknown>;
    }
  /** Fetch + compile the main wasm ahead of the first conversion. No reply. */
  | { id: number; warmup: true };

export type ImageWorkerResult = {
  bytes: Uint8Array;
  width: number;
  height: number;
  /** Quality actually used (lower than requested with a target size). */
  quality: number;
};

export type ImageWorkerResponse =
  | { id: number; type: "progress"; progress: number }
  | ({ id: number; type: "done" } & ImageWorkerResult)
  | { id: number; type: "error"; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
let ready: Promise<unknown> | null = null;
let svgReady: Promise<typeof import("../wasm/svg/svg_renderer")> | null = null;
let fontsReady: Promise<void> | null = null;

/** Metric-compatible with Arial/Helvetica, Times and Courier (SIL OFL). */
const SVG_FONTS = [
  "LiberationSans-Regular.ttf",
  "LiberationSans-Bold.ttf",
  "LiberationSerif-Regular.ttf",
  "LiberationMono-Regular.ttf",
];

function init() {
  ready ??= wasmInit({
    module_or_path: new URL("../wasm/media_converter_bg.wasm", import.meta.url),
  }).catch((error) => {
    ready = null; // allow a retry on the next request
    throw error;
  });
  return ready;
}

function initSvg() {
  svgReady ??= import("../wasm/svg/svg_renderer")
    .then(async (svg) => {
      await svg.default({
        module_or_path: new URL("../wasm/svg/svg_renderer_bg.wasm", import.meta.url),
      });
      return svg;
    })
    .catch((error) => {
      svgReady = null;
      throw error;
    });
  return svgReady;
}

/** Fonts are only downloaded the first time an SVG with text is converted. */
function loadFonts(register: (data: Uint8Array) => void) {
  fontsReady ??= Promise.all(
    SVG_FONTS.map(async (name) => {
      const response = await fetch(`/fonts/${name}`);
      if (!response.ok) throw new Error(`Couldn't load font ${name}`);
      register(new Uint8Array(await response.arrayBuffer()));
    })
  )
    .then(() => undefined)
    .catch((error) => {
      fontsReady = null;
      // Text is skipped rather than failing the whole conversion.
      console.warn("SVG fonts unavailable:", error);
    });
  return fontsReady;
}

/** Decodes with the browser (AVIF and anything else Rust rejects) to RGBA. */
async function browserDecode(bytes: Uint8Array) {
  const bitmap = await createImageBitmap(new Blob([bytes as BlobPart]));
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is not available");
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height, {
      colorSpace: "srgb",
    });
    return {
      rgba: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
      width: bitmap.width,
      height: bitmap.height,
    };
  } finally {
    bitmap.close();
  }
}

type ResizeOption = {
  width?: number;
  height?: number;
  percent?: number;
  mode?: "fit" | "fill" | "stretch";
};

/**
 * Rasterizes an SVG straight at the requested output size so vector art
 * stays sharp, and returns the options left for the main engine.
 */
async function renderSvg(bytes: Uint8Array, options: Record<string, unknown>) {
  const svg = await initSvg();
  if (svg.needs_fonts(bytes)) await loadFonts(svg.register_font);

  const resize = options.resize as ResizeOption | undefined;
  const rest = { ...options };
  let width: number | undefined;
  let height: number | undefined;
  let scale: number | undefined;
  // Crops and stretches are relative to the original drawing: render at the
  // intrinsic size and let the engine handle them.
  if (resize && !options.crop && resize.mode !== "stretch") {
    const swap = Number(options.rotate ?? 0) % 180 === 90;
    width = swap ? resize.height : resize.width;
    height = swap ? resize.width : resize.height;
    if (resize.percent && !width && !height) {
      scale = resize.percent / 100;
      delete rest.resize; // already applied
    }
  }
  const raster = svg.render(bytes, width, height, scale, resize?.mode === "fill");
  const { width: w, height: h } = raster;
  return { rgba: raster.into_rgba(), width: w, height: h, options: rest };
}

function toResult(result: ProcessResult): ImageWorkerResult {
  const { width, height, quality } = result;
  return { width, height, quality, bytes: result.into_bytes() };
}

ctx.onmessage = async (event: MessageEvent<ImageWorkerRequest>) => {
  if ("warmup" in event.data) {
    await init().catch(() => {});
    return;
  }
  const { id, bytes, options } = event.data;
  const onProgress = (progress: number) =>
    ctx.postMessage({ id, type: "progress", progress } satisfies ImageWorkerResponse);
  try {
    await init();

    let result: ImageWorkerResult | null = null;
    if (sniff_format(bytes) === "svg") {
      const { rgba, width, height, options: rest } = await renderSvg(bytes, options);
      onProgress(20);
      result = toResult(process_rgba(rgba, width, height, rest, onProgress));
    } else if (can_decode(bytes)) {
      try {
        result = toResult(process(bytes, options, onProgress));
      } catch (error) {
        // Exotic sub-formats the Rust decoders reject: let the browser try.
        if (!String((error as Error)?.message ?? error).startsWith("Error decoding image"))
          throw error;
      }
    }
    if (!result) {
      const { rgba, width, height } = await browserDecode(bytes);
      result = toResult(process_rgba(rgba, width, height, options, onProgress));
    }

    ctx.postMessage({ id, type: "done", ...result } satisfies ImageWorkerResponse, [
      result.bytes.buffer,
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.postMessage({ id, type: "error", message } satisfies ImageWorkerResponse);
  }
};
