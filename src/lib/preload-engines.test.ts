import { beforeEach, describe, expect, it, vi } from "vitest";

const preloadFFmpeg = vi.fn();
const prefetchFFmpeg = vi.fn();
const preloadImageEngine = vi.fn();
const hasWebCodecs = vi.fn(() => false);
const preloadWebCodecs = vi.fn();
vi.mock("./ffmpeg", () => ({ preloadFFmpeg, prefetchFFmpeg }));
vi.mock("./webcodecs-converter", () => ({ hasWebCodecs, preloadWebCodecs }));
vi.mock("./media-converter", () => ({ preloadImageEngine }));

const { preloadEngines } = await import("./preload-engines");
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("preloadEngines", () => {
  beforeEach(() => {
    preloadFFmpeg.mockClear();
    prefetchFFmpeg.mockClear();
    preloadImageEngine.mockClear();
    preloadWebCodecs.mockClear();
    hasWebCodecs.mockReturnValue(false);
  });

  it("only loads ffmpeg when a video is added", async () => {
    preloadEngines(["image", "image"]);
    await flush();
    expect(preloadFFmpeg).not.toHaveBeenCalled();
    expect(preloadImageEngine).toHaveBeenCalledOnce();
  });

  it("loads ffmpeg for videos without WebCodecs", async () => {
    preloadEngines(["video"]);
    await flush();
    expect(preloadFFmpeg).toHaveBeenCalledOnce();
    expect(preloadImageEngine).not.toHaveBeenCalled();
  });

  it("only downloads ffmpeg for videos when WebCodecs is available", async () => {
    hasWebCodecs.mockReturnValue(true);
    preloadEngines(["video"]);
    await flush();
    await flush();
    expect(preloadWebCodecs).toHaveBeenCalledOnce();
    expect(prefetchFFmpeg).toHaveBeenCalledOnce();
    expect(preloadFFmpeg).not.toHaveBeenCalled();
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
