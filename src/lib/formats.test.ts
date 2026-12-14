import { describe, expect, it } from "vitest";
import { fakeFile } from "@/test/files";
import {
  DROPZONE_ACCEPT,
  SUPPORTED_INPUT_LABEL,
  detectFileKind,
  getOutputFormats,
  getOutputMimeType,
  isGifFile,
} from "./formats";

describe("detectFileKind", () => {
  it("detects by extension", () => {
    expect(detectFileKind(fakeFile("photo.heic"))).toBe("image");
    expect(detectFileKind(fakeFile("clip.MKV"))).toBe("video");
  });

  it("falls back to a generic MIME prefix", () => {
    expect(detectFileKind(fakeFile("x", "image/x-exotic"))).toBe("image");
    expect(detectFileKind(fakeFile("x", "video/x-exotic"))).toBe("video");
  });

  it("rejects everything else", () => {
    expect(detectFileKind(fakeFile("doc.pdf", "application/pdf"))).toBeNull();
  });
});

describe("isGifFile", () => {
  it("matches GIFs only", () => {
    expect(isGifFile(fakeFile("a.gif"))).toBe(true);
    expect(isGifFile(fakeFile("a", "image/gif"))).toBe(true);
    expect(isGifFile(fakeFile("a.png"))).toBe(false);
  });
});

describe("getOutputFormats (per file)", () => {
  it("adapts the registry to the engine shape", () => {
    const formats = getOutputFormats(fakeFile("a.png"), "image");
    expect(formats[0]).toEqual({
      value: expect.any(String),
      label: expect.any(String),
      description: expect.any(String),
      engine: "image",
    });
    expect(formats.map((f) => f.value)).not.toContain("mp4");
  });

  it("offers video outputs for a GIF", () => {
    const formats = getOutputFormats(fakeFile("a.gif"), "image");
    expect(formats.find((f) => f.value === "mp4")?.engine).toBe("video");
  });

  it("ignores onlyFrom restrictions for unknown inputs", () => {
    const formats = getOutputFormats(fakeFile("blob", "image/x-exotic"), "image");
    expect(formats.map((f) => f.value)).not.toContain("mp4");
  });
});

describe("getOutputMimeType", () => {
  it("accepts the jpeg alias and any casing", () => {
    expect(getOutputMimeType("jpeg")).toBe("image/jpeg");
    expect(getOutputMimeType("JPG")).toBe("image/jpeg");
    expect(getOutputMimeType("mp3")).toBe("audio/mpeg");
  });
});

describe("derived constants", () => {
  it("exposes the dropzone accept map and labels", () => {
    expect(DROPZONE_ACCEPT["image/png"]).toContain(".png");
    expect(SUPPORTED_INPUT_LABEL.image).toContain("HEIC");
    expect(SUPPORTED_INPUT_LABEL.video).toContain("MP4");
  });
});
