import { beforeEach, describe, expect, it, vi } from "vitest";

const preloadFFmpeg = vi.fn();
const preloadImageEngine = vi.fn();
vi.mock("./ffmpeg", () => ({ preloadFFmpeg }));
vi.mock("./media-converter", () => ({ preloadImageEngine }));

const { preloadEngines } = await import("./preload-engines");
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("preloadEngines", () => {
  beforeEach(() => {
    preloadFFmpeg.mockClear();
    preloadImageEngine.mockClear();
  });

  it("only loads ffmpeg when a video is added", async () => {
    preloadEngines(["image", "image"]);
    await flush();
    expect(preloadFFmpeg).not.toHaveBeenCalled();
    expect(preloadImageEngine).toHaveBeenCalledOnce();
  });

  it("loads ffmpeg for videos", async () => {
    preloadEngines(["video"]);
    await flush();
    expect(preloadFFmpeg).toHaveBeenCalledOnce();
    expect(preloadImageEngine).not.toHaveBeenCalled();
  });

  it("loads ffmpeg for audio", async () => {
    preloadEngines(["audio"]);
    await flush();
    expect(preloadFFmpeg).toHaveBeenCalledOnce();
  });

  it("does nothing for no files", async () => {
    preloadEngines([]);
    await flush();
    expect(preloadFFmpeg).not.toHaveBeenCalled();
    expect(preloadImageEngine).not.toHaveBeenCalled();
  });
});
