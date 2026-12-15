/**
 * Typed conversion errors, so the UI can tell the user what actually went
 * wrong (and translate it) instead of guessing from an English message.
 *
 * - "encoder-crash": the wasm encoder aborted (e.g. `RuntimeError: memory
 *   access out of bounds`). That is a bug/limitation of the compiled codec,
 *   NOT the browser running out of memory, even though the V8 message says
 *   "memory".
 * - "out-of-memory": a real allocation failure (wasm heap could not grow,
 *   ArrayBuffer allocation failed…).
 * - "unsupported": the input could not be demuxed/decoded.
 * - "no-video" / "no-audio": the file lacks the track the output needs.
 * - "load-failed": the engine could not be downloaded.
 * - "failed": anything else.
 */
export type ConversionErrorCode =
  | "encoder-crash"
  | "out-of-memory"
  | "unsupported"
  | "no-video"
  | "no-audio"
  | "load-failed"
  | "failed";

export class ConversionError extends Error {
  readonly code: ConversionErrorCode;
  /** Set when the converter already retried with lighter settings. */
  readonly retriedLight: boolean;

  constructor(
    code: ConversionErrorCode,
    message: string,
    options: { cause?: unknown; retriedLight?: boolean } = {}
  ) {
    super(message, { cause: options.cause });
    this.name = "ConversionError";
    this.code = code;
    this.retriedLight = options.retriedLight ?? false;
  }
}

function rawMessage(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  if (typeof error === "string") return error;
  try {
    return String(error);
  } catch {
    return "";
  }
}

// Order matters: "OOM" aborts are also RuntimeErrors.
const OUT_OF_MEMORY =
  /out of memory|\bOOM\b|cannot enlarge memory|ENOMEM|cannot allocate memory|allocation failed|could not allocate|Array buffer allocation|QuotaExceeded/i;
const CRASH =
  /memory access out of bounds|unreachable|RuntimeError|Aborted\(|abort\(|null function|function signature mismatch|index out of bounds|table index|call stack size/i;
const LOAD = /failed to fetch|networkerror|load failed|could not load the media engine/i;
const UNSUPPORTED =
  /invalid data found|could not find codec|unknown (de|en)coder|decoder .* not found|unsupported|moov atom not found|no such file|invalid argument|not a supported/i;

/** Maps any thrown value onto a ConversionErrorCode. */
export function classifyError(error: unknown): ConversionErrorCode {
  if (error instanceof ConversionError) return error.code;
  if (error instanceof RangeError && /memory|allocation|buffer/i.test(error.message))
    return "out-of-memory";
  const raw = rawMessage(error);
  if (OUT_OF_MEMORY.test(raw)) return "out-of-memory";
  if (CRASH.test(raw)) return "encoder-crash";
  if (LOAD.test(raw)) return "load-failed";
  if (UNSUPPORTED.test(raw)) return "unsupported";
  return "failed";
}

/** Errors that a retry with lighter settings (and a fresh engine) can fix. */
export function isRetryable(code: ConversionErrorCode): boolean {
  return code === "encoder-crash" || code === "out-of-memory";
}

export function toConversionError(error: unknown): ConversionError {
  if (error instanceof ConversionError) return error;
  const message = error instanceof Error ? error.message : rawMessage(error);
  return new ConversionError(classifyError(error), message, { cause: error });
}
