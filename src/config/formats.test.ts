import { describe, expect, it } from "vitest";
import { fakeFile } from "@/test/files";
import {
  INPUT_FORMATS,
  MEDIA_KINDS,
  OUTPUT_FORMATS,
  findInputFormat,
  formatList,
  getDefaultOutputFormat,
  getDropzoneAccept,
  getExtension,
  getInputFormats,
  getMimeTypeForOutput,
  getOutputFormat,
  getOutputFormats,
  getOutputLabels,
  type MediaKind,
} from "./formats";

const KINDS = Object.keys(MEDIA_KINDS) as MediaKind[];

describe("getExtension", () => {
  it.each([
    ["photo.JPG", "jpg"],
    ["archive.tar.gz", "gz"],
    ["no-extension", ""],
    [".hidden", "hidden"],
    ["trailing.", ""],
  ])("%s -> %s", (name, ext) => {
    expect(getExtension(name)).toBe(ext);
  });
});

describe("findInputFormat", () => {
  it.each([
    ["a.jpg", "jpg"],
    ["a.JPEG", "jpg"],
    ["a.jfif", "jpg"],
    ["a.png", "png"],
    ["a.webp", "webp"],
    ["a.avif", "avif"],
    ["a.gif", "gif"],
    ["a.bmp", "bmp"],
    ["a.tif", "tiff"],
    ["a.tiff", "tiff"],
    ["a.ico", "ico"],
    ["a.svg", "svg"],
    ["IMG_0001.HEIC", "heic"],
    ["a.heif", "heic"],
    ["a.mp4", "mp4"],
    ["a.m4v", "mp4"],
    ["a.webm", "webm"],
    ["a.mov", "mov"],
    ["a.avi", "avi"],
    ["a.mkv", "mkv"],
    ["song.mp3", "mp3"],
    ["song.WAV", "wav"],
    ["song.flac", "flac"],
  ])("detects %s by extension as %s", (name, id) => {
    expect(findInputFormat(fakeFile(name))?.id).toBe(id);
  });

  it("prefers the extension over a misleading MIME type", () => {
    // Browsers report e.g. "application/octet-stream" or a wrong type.
    expect(findInputFormat(fakeFile("clip.mkv", "video/mp4"))?.id).toBe("mkv");
  });

  it("falls back to the MIME type when there is no known extension", () => {
    expect(findInputFormat(fakeFile("pasted", "image/png"))?.id).toBe("png");
    expect(findInputFormat(fakeFile("blob.bin", "video/quicktime"))?.id).toBe("mov");
  });

  it("returns undefined for unsupported files", () => {
    expect(findInputFormat(fakeFile("notes.txt", "text/plain"))).toBeUndefined();
    expect(findInputFormat(fakeFile("noext"))).toBeUndefined();
  });
});

describe("registry invariants", () => {
  it("has unique input ids and extensions", () => {
    const ids = INPUT_FORMATS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    const exts = INPUT_FORMATS.flatMap((f) => f.extensions);
    expect(new Set(exts).size).toBe(exts.length);
  });

  it("uses lowercase extensions without dots and at least one MIME type", () => {
    for (const f of INPUT_FORMATS) {
      expect(f.mimeTypes.length).toBeGreaterThan(0);
      for (const ext of f.extensions) expect(ext).toMatch(/^[a-z0-9]+$/);
    }
  });

  it("has unique output ids per kind", () => {
    for (const kind of KINDS) {
      const ids = OUTPUT_FORMATS.filter((f) => f.kind === kind).map((f) => f.id);
      expect(new Set(ids).size, kind).toBe(ids.length);
    }
  });

  it("has exactly one recommended output per kind", () => {
    for (const kind of KINDS) {
      const recommended = OUTPUT_FORMATS.filter((f) => f.kind === kind && f.recommended);
      expect(recommended, kind).toHaveLength(1);
    }
  });

  it("only restricts outputs to known input ids of the same kind", () => {
    for (const f of OUTPUT_FORMATS.filter((o) => o.onlyFrom)) {
      for (const id of f.onlyFrom!) {
        expect(INPUT_FORMATS.find((i) => i.id === id)?.kind).toBe(f.kind);
      }
    }
  });
});

describe("getOutputFormats", () => {
  it("lists image outputs without the GIF-only video outputs for mixed inputs", () => {
    const ids = getOutputFormats("image", ["png", "gif"]).map((f) => f.id);
    expect(ids).toEqual(expect.arrayContaining(["webp", "jpg", "png", "avif"]));
    expect(ids).not.toContain("mp4");
    expect(ids).not.toContain("webm");
  });

  it("offers GIF -> MP4/WebM when every image is a GIF", () => {
    const gifOnly = getOutputFormats("image", ["gif"]);
    expect(gifOnly.find((f) => f.id === "mp4")?.engine).toBe("video");
    expect(gifOnly.find((f) => f.id === "webm")?.engine).toBe("video");
  });

  it("does not offer restricted outputs for an empty group", () => {
    expect(getOutputFormats("image", []).map((f) => f.id)).not.toContain("mp4");
  });

  it("lists everything when no inputs are given", () => {
    expect(getOutputFormats("image").map((f) => f.id)).toContain("mp4");
  });

  it("offers audio extraction for videos", () => {
    expect(getOutputFormats("video", ["mp4"]).map((f) => f.id)).toEqual(
      expect.arrayContaining(["mp4", "webm", "mov", "gif", "mp3"])
    );
  });
});

describe("lookups", () => {
  it("defaults to the recommended output", () => {
    expect(getDefaultOutputFormat("image").id).toBe("webp");
    expect(getDefaultOutputFormat("video").id).toBe("mp4");
  });

  it("finds outputs per kind", () => {
    expect(getOutputFormat("gif", "image")?.engine).toBe("image");
    expect(getOutputFormat("gif", "video")?.engine).toBe("video");
    expect(getOutputFormat("nope", "image")).toBeUndefined();
  });

  it("maps outputs to MIME types", () => {
    expect(getMimeTypeForOutput("jpg")).toBe("image/jpeg");
    expect(getMimeTypeForOutput("PNG")).toBe("image/png");
    expect(getMimeTypeForOutput("mp3")).toBe("audio/mpeg");
    expect(getMimeTypeForOutput("webm")).toBe("video/webm");
    expect(getMimeTypeForOutput("unknown")).toBe("application/octet-stream");
  });

  it("deduplicates output labels", () => {
    const labels = getOutputLabels("image").map((f) => f.id);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("splits inputs by kind", () => {
    expect(getInputFormats("image").every((f) => f.kind === "image")).toBe(true);
    expect(getInputFormats("video").map((f) => f.id)).toContain("mkv");
  });

  it("formats lists for copy", () => {
    expect(formatList([{ label: "JPG" }, { label: "PNG" }])).toBe("JPG · PNG");
  });
});

describe("getDropzoneAccept", () => {
  const accept = getDropzoneAccept();

  it("registers every extension under some MIME type", () => {
    const all = Object.values(accept).flat();
    for (const f of INPUT_FORMATS) {
      for (const ext of f.extensions) expect(all).toContain(`.${ext}`);
    }
  });

  it("registers secondary MIME types too", () => {
    expect(accept).toHaveProperty("image/heif");
    expect(accept).toHaveProperty("video/x-m4v");
    expect(accept["image/heic"]).toEqual([".heic", ".heif"]);
  });
});
