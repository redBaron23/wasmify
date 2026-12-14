/// <reference lib="webworker" />
// Runs the Rust/wasm image encoder off the main thread so the UI (and the
// progress bar) stays responsive during slow encodes such as AVIF.
import wasmInit, { MediaConverter } from "../wasm/media_converter";

export type ImageWorkerRequest =
  | {
      id: number;
      bytes: Uint8Array;
      options: Record<string, unknown>;
    }
  /** Fetch + compile the wasm ahead of the first conversion. No reply. */
  | { id: number; warmup: true };

export type ImageWorkerResponse =
  | { id: number; type: "progress"; progress: number }
  | { id: number; type: "done"; bytes: Uint8Array }
  | { id: number; type: "error"; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
let ready: Promise<unknown> | null = null;

function ensureWasm(): Promise<unknown> {
  ready ??= wasmInit({
    module_or_path: new URL("../wasm/media_converter_bg.wasm", import.meta.url),
  }).catch((error) => {
    ready = null; // allow a retry on the next request
    throw error;
  });
  return ready;
}

ctx.onmessage = async (event: MessageEvent<ImageWorkerRequest>) => {
  if ("warmup" in event.data) {
    await ensureWasm().catch(() => {});
    return;
  }
  const { id, bytes, options } = event.data;
  try {
    await ensureWasm();

    const converter = new MediaConverter(options);
    converter.set_progress_callback((progress: number) => {
      ctx.postMessage({ id, type: "progress", progress } satisfies ImageWorkerResponse);
    });
    const result = converter.convert_image(bytes);
    converter.free();
    ctx.postMessage({ id, type: "done", bytes: result } satisfies ImageWorkerResponse, [
      result.buffer,
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.postMessage({ id, type: "error", message } satisfies ImageWorkerResponse);
  }
};
