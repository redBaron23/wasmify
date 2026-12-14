import { describe, expect, it } from "vitest";
import { fakeFile } from "@/test/files";
import { isHeicFile } from "./heic-converter";

describe("isHeicFile", () => {
  it("matches by MIME type or extension", () => {
    expect(isHeicFile(fakeFile("a.bin", "image/heic"))).toBe(true);
    expect(isHeicFile(fakeFile("a.bin", "IMAGE/HEIF"))).toBe(true);
    expect(isHeicFile(fakeFile("IMG_0001.HEIC"))).toBe(true);
    expect(isHeicFile(fakeFile("a.heif"))).toBe(true);
  });

  it("rejects other images", () => {
    expect(isHeicFile(fakeFile("a.jpg", "image/jpeg"))).toBe(false);
    expect(isHeicFile(fakeFile("heic.png"))).toBe(false);
  });
});
