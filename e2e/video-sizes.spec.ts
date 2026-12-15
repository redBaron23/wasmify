import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { MAGIC, convertOne } from "./helpers";

/**
 * Real-world video shapes (regression for "reel-manicura-team.mp4", a vertical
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
  { input: "landscape-1920x1080.mp4", format: "webm", width: 1920, height: 1080, duration: 2 },
  { input: "landscape-1920x1080.mp4", format: "mov", width: 1920, height: 1080, duration: 2 },
  { input: "uhd-3840x2160.mp4", format: "mp4", width: 3840, height: 2160, duration: 1 },
] as const;

for (const c of CASES) {
  test(`converts ${c.input} (${c.width}×${c.height}) to ${c.format.toUpperCase()}`, async ({
    page,
  }) => {
    const { download, bytes } = await convertOne(page, c.input, "video", c.format, 150_000);
    expect(download.suggestedFilename()).toBe(c.input.replace(/\.mp4$/, `.${c.format}`));
    expect(c.format === "webm" ? MAGIC.webm(bytes) : MAGIC.mp4(bytes)).toBe(true);

    const item = page.getByTestId("file-item");
    await expect(page.getByTestId("file-error")).toHaveCount(0);
    // Full resolution: no light-mode fallback was needed.
    await expect(page.getByTestId("file-light-mode")).toHaveCount(0);
    test.info().annotations.push({
      type: "engine",
      description: (await item.getAttribute("data-engine")) ?? "unknown",
    });

    expectVideo(ffprobe(bytes, `out.${c.format}`), c);
  });
}
