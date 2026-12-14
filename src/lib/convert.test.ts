import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeFile } from "@/test/files";

const convertImage = vi.fn(async () => new Blob(["image"]));
const convertVideo = vi.fn(async () => new Blob(["video"]));
const convertAudio = vi.fn(async () => new Blob(["audio"]));

vi.mock("./media-converter", () => ({ convertImage }));
vi.mock("./video-converter", () => ({ convertVideo }));
vi.mock("./audio-converter", () => ({ convertAudio }));

const { convertFile } = await import("./convert");

describe("convertFile routing", () => {
  const onProgress = () => {};

  beforeEach(() => {
    convertImage.mockClear();
    convertVideo.mockClear();
    convertAudio.mockClear();
  });

  it.each([
    ["photo.jpg", "image", "png"],
    ["photo.png", "image", "webp"],
    ["IMG_0001.HEIC", "image", "jpg"],
    ["logo.svg", "image", "png"],
    ["anim.gif", "image", "png"],
  ] as const)("%s -> %s uses the image engine", async (name, kind, format) => {
    const file = fakeFile(name);
    const settings = { format, quality: 80 };
    await convertFile(file, kind, settings, onProgress);
    expect(convertImage).toHaveBeenCalledWith(file, settings, onProgress);
    expect(convertVideo).not.toHaveBeenCalled();
    expect(convertAudio).not.toHaveBeenCalled();
  });

  it.each([
    ["clip.mp4", "video", "webm"],
    ["clip.mov", "video", "gif"],
    // Animated GIF -> video is an image input handled by ffmpeg.
    ["anim.gif", "image", "mp4"],
    ["anim.gif", "image", "webm"],
  ] as const)("%s (%s) -> %s uses ffmpeg", async (name, kind, format) => {
    const file = fakeFile(name);
    await convertFile(file, kind, { format, quality: 75 }, onProgress);
    expect(convertVideo).toHaveBeenCalledOnce();
    expect(convertImage).not.toHaveBeenCalled();
    expect(convertAudio).not.toHaveBeenCalled();
  });

  it.each([
    // Audio extracted from a video…
    ["clip.mp4", "video", "mp3"],
    ["clip.mkv", "video", "flac"],
    // …and audio files.
    ["song.wav", "audio", "mp3"],
    ["song.flac", "audio", "opus"],
  ] as const)("%s (%s) -> %s uses the audio engine", async (name, kind, format) => {
    await convertFile(fakeFile(name), kind, { format, quality: 75 }, onProgress);
    expect(convertAudio).toHaveBeenCalledOnce();
    expect(convertVideo).not.toHaveBeenCalled();
    expect(convertImage).not.toHaveBeenCalled();
  });

  it("falls back to the file kind for unknown outputs", async () => {
    await convertFile(fakeFile("clip.mp4"), "video", { format: "xyz", quality: 1 }, onProgress);
    expect(convertVideo).toHaveBeenCalledOnce();
    await convertFile(fakeFile("a.png"), "image", { format: "xyz", quality: 1 }, onProgress);
    expect(convertImage).toHaveBeenCalledOnce();
  });

  it("returns the engine's blob", async () => {
    const blob = await convertFile(fakeFile("a.png"), "image", { format: "jpg", quality: 80 }, onProgress);
    expect(await blob.text()).toBe("image");
  });
});
