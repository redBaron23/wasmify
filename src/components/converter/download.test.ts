// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { downloadAll, formatBytes, triggerDownload } from "./download";
import type { QueueItem } from "./use-conversion-queue";

function item(name: string, content: string | null): QueueItem {
  const blob = new Blob([content ?? ""]);
  return {
    id: name,
    file: new File(["x"], name),
    kind: "image",
    formatId: "png",
    formatLabel: "PNG",
    previewState: "none",
    status: content === null ? "error" : "done",
    progress: 100,
    result:
      content === null
        ? undefined
        : { url: `blob:${name}`, blob, name, signature: "s" },
  };
}

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1024, "1.0 KB"],
    [1536, "1.5 KB"],
    [10 * 1024, "10 KB"],
    [5 * 1024 * 1024, "5.0 MB"],
    [3 * 1024 ** 3, "3.0 GB"],
    [4096 * 1024 ** 3, "4096 GB"],
  ])("%d -> %s", (bytes, label) => {
    expect(formatBytes(bytes)).toBe(label);
  });
});

describe("downloads", () => {
  let clicks: { href: string; download: string }[];
  let blobs: Blob[];

  beforeEach(() => {
    clicks = [];
    blobs = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicks.push({ href: this.getAttribute("href")!, download: this.download });
    });
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:zip";
    });
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("triggerDownload clicks a temporary link", () => {
    triggerDownload("blob:abc", "photo.webp");
    expect(clicks).toEqual([{ href: "blob:abc", download: "photo.webp" }]);
    expect(document.querySelector("a")).toBeNull();
  });

  it("does nothing without results", async () => {
    await downloadAll([item("a.png", null)]);
    expect(clicks).toHaveLength(0);
  });

  it("downloads a single file directly", async () => {
    await downloadAll([item("a.webp", "A"), item("b.png", null)]);
    expect(clicks).toEqual([{ href: "blob:a.webp", download: "a.webp" }]);
  });

  it("bundles several files in a zip with unique names", async () => {
    vi.useFakeTimers();
    await downloadAll([
      item("photo.webp", "1"),
      item("photo.webp", "2"),
      item("photo.webp", "3"),
      item("clip.mp4", "4"),
      item("README", "5"),
      item("README", "6"),
    ]);
    expect(clicks).toEqual([{ href: "blob:zip", download: "wasmify-converted.zip" }]);

    const zip = blobs[0];
    expect(zip.type).toBe("application/zip");
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()));
    expect(
      Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strFromU8(v)]))
    ).toEqual({
      "photo.webp": "1",
      "photo (2).webp": "2",
      "photo (3).webp": "3",
      "clip.mp4": "4",
      README: "5",
      "README (2)": "6",
    });

    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:zip");
  });
});
