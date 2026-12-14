import { expect, test } from "@playwright/test";
import { MAGIC, convertOne } from "./helpers";

// ffmpeg.wasm (video and audio): ~31 MB download + compile, then a short clip.
test.describe.configure({ timeout: 120_000 });

test("converts MP4 to WebM", async ({ page }) => {
  const { download, bytes } = await convertOne(page, "sample.mp4", "video", "webm", 90_000);
  expect(download.suggestedFilename()).toBe("sample.webm");
  expect(MAGIC.webm(bytes)).toBe(true);
});

test("extracts MP3 audio from MP4", async ({ page }) => {
  const { download, bytes } = await convertOne(page, "sample.mp4", "video", "mp3", 90_000);
  expect(download.suggestedFilename()).toBe("sample.mp3");
  expect(MAGIC.mp3(bytes)).toBe(true);
});

test("extracts M4A audio from MP4", async ({ page }) => {
  const { download, bytes } = await convertOne(page, "sample.mp4", "video", "m4a", 90_000);
  expect(download.suggestedFilename()).toBe("sample.m4a");
  expect(MAGIC.mp4(bytes)).toBe(true);
});

test("converts WAV audio to MP3", async ({ page }) => {
  const { download, bytes } = await convertOne(page, "sample.wav", "audio", "mp3", 90_000);
  expect(download.suggestedFilename()).toBe("sample.mp3");
  expect(MAGIC.mp3(bytes)).toBe(true);
});
