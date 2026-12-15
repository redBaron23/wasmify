import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FFmpegJob, ProbeInfo } from "./ffmpeg";
import { planVideo } from "./video-plan";

const runFFmpegJob = vi.fn<(job: FFmpegJob) => Promise<Blob>>();
const convertWithWebCodecs = vi.fn(async (): Promise<Blob | null> => null);

vi.mock("./ffmpeg", () => ({ runFFmpegJob }));
vi.mock("./webcodecs-converter", () => ({ convertWithWebCodecs }));

const { buildVideoArgs, convertVideo, nextLightLevel } = await import("./video-converter");

/** A vertical phone reel: 1080×1920, 30 fps, 48 kHz stereo AAC. */
const reel: ProbeInfo = {
  width: 1080,
  height: 1920,
  fps: 30,
  duration: 12,
  hasVideo: true,
  hasAudio: true,
  sampleRate: 48000,
  channels: 2,
};
const settings = { format: "webm", quality: 75 };
const file = new File([new Uint8Array(16)], "reel-manicura-team.mp4", { type: "video/mp4" });

const argAfter = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

describe("buildVideoArgs", () => {
  it("uses crash-safe libvpx and libopus settings for WebM", () => {
    const args = buildVideoArgs("in.mp4", "out.webm", "webm", settings, reel, planVideo(reel, {}));
    expect(argAfter(args, "-c:v")).toBe("libvpx");
    expect(argAfter(args, "-lag-in-frames")).toBe("0");
    expect(argAfter(args, "-auto-alt-ref")).toBe("0");
    expect(argAfter(args, "-threads")).toBe("1");
    expect(argAfter(args, "-c:a")).toBe("libopus");
    // libopus in @ffmpeg/core 0.12.10 aborts on stereo at compression >= 5.
    expect(Number(argAfter(args, "-compression_level"))).toBeLessThanOrEqual(4);
    expect(argAfter(args, "-vf")).toBe("scale=trunc(iw/2)*2:trunc(ih/2)*2");
  });

  it("scales the short side (after rotation) in light mode", () => {
    const plan = planVideo(reel, {}, 2);
    const args = buildVideoArgs("in.mp4", "out.mp4", "mp4", settings, reel, plan);
    expect(argAfter(args, "-vf")).toBe(
      "scale=w='if(gte(iw,ih),-2,720)':h='if(gte(iw,ih),720,-2)':flags=bilinear"
    );
    expect(argAfter(args, "-preset")).toBe("ultrafast");
  });

  it("drops the audio when asked or when there is none", () => {
    const args = buildVideoArgs(
      "in.mp4",
      "out.mp4",
      "mp4",
      { ...settings, preserveAudio: false },
      reel,
      planVideo(reel, {})
    );
    expect(args).toContain("-an");
    expect(args).not.toContain("0:a:0");
  });

  it("throws a typed error without a video track", () => {
    expect(() =>
      buildVideoArgs("in.mp3", "o.mp4", "mp4", settings, { hasVideo: false, hasAudio: true }, planVideo({}, {}))
    ).toThrow(expect.objectContaining({ code: "no-video" }));
  });
});

describe("nextLightLevel", () => {
  it("skips levels that would not change anything", () => {
    const small = { width: 640, height: 360, fps: 30 };
    expect(nextLightLevel(small, {}, planVideo(small, {}, 0))).toBe(2); // only "fast" changes
    expect(nextLightLevel(small, {}, planVideo(small, {}, 2))).toBe(3); // fps 30 → 24
    expect(nextLightLevel(small, {}, planVideo(small, {}, 3))).toBeUndefined();
    expect(nextLightLevel(reel, {}, planVideo(reel, {}, 0))).toBe(2);
  });
});

describe("convertVideo with ffmpeg.wasm", () => {
  beforeEach(() => {
    runFFmpegJob.mockReset();
    convertWithWebCodecs.mockClear();
  });

  /** Simulates ffmpeg: builds the args (as the real job does), then crashes or succeeds. */
  const job = (outcome: "crash" | "oom" | "ok") => async (j: FFmpegJob) => {
    j.buildArgs("in.mp4", `out.${j.format}`, reel);
    if (outcome === "crash") throw new WebAssembly.RuntimeError("memory access out of bounds");
    if (outcome === "oom") throw new Error("Aborted(OOM)");
    return new Blob(["ok"]);
  };

  it("uses WebCodecs first when it can handle the file", async () => {
    convertWithWebCodecs.mockResolvedValueOnce(new Blob(["wc"]));
    const onReport = vi.fn();
    await convertVideo(file, settings, () => {}, onReport);
    expect(runFFmpegJob).not.toHaveBeenCalled();
    expect(onReport).toHaveBeenCalledWith({ engine: "webcodecs" });
  });

  it("never sends GIF through WebCodecs", async () => {
    runFFmpegJob.mockImplementation(job("ok"));
    await convertVideo(file, { format: "gif", quality: 75 }, () => {});
    expect(convertWithWebCodecs).not.toHaveBeenCalled();
  });

  it("retries in light mode after an encoder crash and says what changed", async () => {
    runFFmpegJob.mockImplementationOnce(job("crash")).mockImplementationOnce(job("ok"));
    const onReport = vi.fn();
    const blob = await convertVideo(file, settings, () => {}, onReport);
    expect(await blob.text()).toBe("ok");
    expect(runFFmpegJob).toHaveBeenCalledTimes(2);
    expect(onReport).toHaveBeenCalledWith({
      engine: "ffmpeg",
      light: { shortSide: 720, reason: "encoder-crash" },
    });
  });

  it("gives up after the lightest level and flags the retry", async () => {
    runFFmpegJob.mockImplementation(job("oom"));
    await expect(convertVideo(file, settings, () => {})).rejects.toMatchObject({
      code: "out-of-memory",
      retriedLight: true,
    });
    // level 0 → 2 → 3 (level 1 changes nothing for a 1080p reel).
    expect(runFFmpegJob).toHaveBeenCalledTimes(3);
  });

  it("does not retry errors that lighter settings can't fix", async () => {
    runFFmpegJob.mockRejectedValueOnce(new Error("in.mp4: Invalid data found when processing input"));
    await expect(convertVideo(file, settings, () => {})).rejects.toMatchObject({
      code: "unsupported",
      retriedLight: false,
    });
    expect(runFFmpegJob).toHaveBeenCalledOnce();
  });
});
