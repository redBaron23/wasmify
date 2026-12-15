import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { MAGIC, addFiles, chooseFormat, convertAll, download, openConverter } from "./helpers";

/**
 * Real-world video shapes, through both engines: WebCodecs (+ Mediabunny)
 * where the browser can decode the input and encode the output, ffmpeg.wasm
 * otherwise (Playwright's Chromium has no H.264/AAC, so MP4 inputs fall back
 * to ffmpeg.wasm there while Chrome uses WebCodecs). Real-world video shapes (regression for "reel-manicura-team.mp4", a vertical
 * 1080×1920 phone reel with 48 kHz stereo AAC that failed with "Your browser
 * ran out of memory"). Outputs are checked with ffprobe: size, duration and
 * that the audio track survived.
 *
 * Fixtures are 1-2 s test patterns (e2e/fixtures/*-WxH.mp4) generated with:
 *   ffmpeg -f lavfi -i testsrc2=size=WxH:rate=30:duration=2 \
 *     -f lavfi -i sine=f=440:sample_rate=48000 -f lavfi -i sine=f=660:sample_rate=48000 \
 *     -filter_complex "[1:a][2:a]amerge=inputs=2[a]" -map 0:v -map "[a]" -t 2 \
 *     -c:v libx264 -crf 32 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart out.mp4
 */
test.describe.configure({ timeout: 180_000 });

interface Probe {
  streams: { codec_type: string; codec_name: string; width?: number; height?: number }[];
  format: { duration: string };
}

function ffprobe(bytes: Buffer, name: string): Probe | null {
  const path = test.info().outputPath(name);
  writeFileSync(path, bytes);
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_streams", "-show_format", "-of", "json", path],
      { encoding: "utf8" }
    );
    return JSON.parse(out) as Probe;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT" && !process.env.CI) {
      test.info().annotations.push({ type: "skip-probe", description: "ffprobe not installed" });
      return null;
    }
    throw error;
  }
}

function expectVideo(
  probe: Probe | null,
  { width, height, duration }: { width: number; height: number; duration: number }
) {
  if (!probe) return;
  const video = probe.streams.find((s) => s.codec_type === "video");
  const audio = probe.streams.find((s) => s.codec_type === "audio");
  expect(video, "video stream").toBeTruthy();
  expect({ width: video!.width, height: video!.height }).toEqual({ width, height });
  expect(audio, "audio stream").toBeTruthy();
  expect(Number(probe.format.duration)).toBeGreaterThan(duration - 0.3);
  expect(Number(probe.format.duration)).toBeLessThan(duration + 0.5);
}

const CASES = [
  { input: "reel-1080x1920.mp4", format: "webm", width: 1080, height: 1920, duration: 2 },
  { input: "reel-1080x1920.mp4", format: "mp4", width: 1080, height: 1920, duration: 2 },
  { input: "reel-1080x1920.webm", format: "webm", width: 1080, height: 1920, duration: 2 },
  { input: "landscape-1920x1080.mp4", format: "webm", width: 1920, height: 1080, duration: 2 },
  { input: "landscape-1920x1080.mp4", format: "mov", width: 1920, height: 1080, duration: 2 },
  { input: "uhd-3840x2160.mp4", format: "mp4", width: 3840, height: 2160, duration: 1 },
] as const;

async function convertVideo(page: Page, input: string, format: string) {
  await openConverter(page);
  await addFiles(page, input);
  await chooseFormat(page, "video", format);
  await convertAll(page, 150_000);
  const result = await download(page, page.getByTestId("download-file"));
  const engine = await page.getByTestId("file-item").getAttribute("data-engine");
  test.info().annotations.push({ type: "engine", description: engine ?? "unknown" });

  const ext = input.split(".").pop()!;
  expect(result.download.suggestedFilename()).toBe(input.replace(`.${ext}`, `.${format}`));
  expect(format === "webm" ? MAGIC.webm(result.bytes) : MAGIC.mp4(result.bytes)).toBe(true);
  await expect(page.getByTestId("file-error")).toHaveCount(0);
  // Full resolution: no light-mode fallback was needed.
  await expect(page.getByTestId("file-light-mode")).toHaveCount(0);
  return { ...result, engine };
}

for (const c of CASES) {
  test(`converts ${c.input} (${c.width}×${c.height}) to ${c.format.toUpperCase()}`, async ({
    page,
  }) => {
    const { bytes } = await convertVideo(page, c.input, c.format);
    expectVideo(ffprobe(bytes, `out.${c.format}`), c);
  });
}

test("uses WebCodecs for VP9/Opus → WebM (every Chromium build has those codecs)", async ({
  page,
}) => {
  const { engine } = await convertVideo(page, "reel-1080x1920.webm", "webm");
  expect(engine).toBe("webcodecs");
});

test("falls back to ffmpeg.wasm without WebCodecs (older Safari/Firefox)", async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ["VideoEncoder", "VideoDecoder", "AudioEncoder", "AudioDecoder"])
      delete (window as unknown as Record<string, unknown>)[name];
  });
  const { bytes, engine } = await convertVideo(page, "reel-1080x1920.mp4", "webm");
  expect(engine).toBe("ffmpeg");
  expectVideo(ffprobe(bytes, "out.webm"), { width: 1080, height: 1920, duration: 2 });
});
