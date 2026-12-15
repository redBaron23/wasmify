import { describe, expect, it } from "vitest";
import {
  ConversionError,
  classifyError,
  isRetryable,
  toConversionError,
} from "./conversion-errors";

describe("classifyError", () => {
  it("does not mistake a wasm crash for running out of memory", () => {
    // What libopus in @ffmpeg/core 0.12.10 throws on stereo input.
    const crash = new WebAssembly.RuntimeError("memory access out of bounds");
    expect(classifyError(crash)).toBe("encoder-crash");
    expect(classifyError("RuntimeError: unreachable")).toBe("encoder-crash");
    expect(classifyError("Aborted(native code called abort())")).toBe("encoder-crash");
  });

  it("recognises real allocation failures", () => {
    expect(classifyError(new RangeError("Array buffer allocation failed"))).toBe("out-of-memory");
    expect(classifyError("Aborted(OOM)")).toBe("out-of-memory");
    expect(classifyError("Cannot enlarge memory arrays to size 2147483648")).toBe(
      "out-of-memory"
    );
    expect(classifyError("[libx264] malloc of size 1234 failed: Cannot allocate memory")).toBe(
      "out-of-memory"
    );
  });

  it("recognises unsupported inputs and network failures", () => {
    expect(classifyError("in.avi: Invalid data found when processing input")).toBe("unsupported");
    expect(classifyError(new TypeError("Failed to fetch"))).toBe("load-failed");
    expect(classifyError(new Error("whatever"))).toBe("failed");
  });

  it("keeps the code of typed errors", () => {
    expect(classifyError(new ConversionError("no-video", "x"))).toBe("no-video");
  });
});

describe("helpers", () => {
  it("only retries crashes and memory errors", () => {
    expect(isRetryable("encoder-crash")).toBe(true);
    expect(isRetryable("out-of-memory")).toBe(true);
    expect(isRetryable("unsupported")).toBe(false);
    expect(isRetryable("no-video")).toBe(false);
  });

  it("wraps unknown errors", () => {
    const wrapped = toConversionError(new WebAssembly.RuntimeError("memory access out of bounds"));
    expect(wrapped).toBeInstanceOf(ConversionError);
    expect(wrapped.code).toBe("encoder-crash");
    expect(wrapped.retriedLight).toBe(false);
  });
});
