import { expect, test } from "@playwright/test";
import { MAGIC, convertOne } from "./helpers";

// ffmpeg.wasm: ~31 MB download + compile, then a 1 s clip.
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
