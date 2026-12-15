import { describe, expect, it } from "vitest";
import {
  LIGHT_LEVELS,
  initialLightLevel,
  planVideo,
  scaledSize,
  videoBitrate,
} from "./video-plan";

const reel = { width: 1080, height: 1920, fps: 30 };
const landscape = { width: 1920, height: 1080, fps: 30 };
const uhd = { width: 3840, height: 2160, fps: 30 };

describe("planVideo", () => {
  it("keeps the source as is by default", () => {
    expect(planVideo(reel, {})).toEqual({
      level: 0,
      shortSide: undefined,
      fps: undefined,
      fast: false,
      adjusted: undefined,
    });
  });

  it("treats resolution presets as the short side (vertical reels stay 1080×1920)", () => {
    expect(planVideo(reel, { resolution: "1080p" }).shortSide).toBeUndefined();
    expect(planVideo(reel, { resolution: "720p" }).shortSide).toBe(720);
    expect(planVideo(landscape, { resolution: "720p" }).shortSide).toBe(720);
  });

  it("never upscales or raises the frame rate", () => {
    const plan = planVideo(reel, { resolution: "2160p", fps: 60 });
    expect(plan.shortSide).toBeUndefined();
    expect(plan.fps).toBeUndefined();
    expect(plan.adjusted).toBeUndefined();
  });

  it("caps size and fps at light levels and reports only what changed", () => {
    const level1 = planVideo(uhd, {}, 1);
    expect(level1).toMatchObject({ shortSide: 1080, fps: undefined, fast: false });
    expect(level1.adjusted).toEqual({ shortSide: 1080 });

    const level2 = planVideo({ ...reel, fps: 60 }, {}, 2);
    expect(level2).toMatchObject({ shortSide: 720, fps: 30, fast: true });
    expect(level2.adjusted).toEqual({ shortSide: 720, fps: 30 });
  });

  it("does not report light mode when the user already asked for less", () => {
    const plan = planVideo(uhd, { resolution: "720p", fps: 24 }, 1);
    expect(plan).toMatchObject({ shortSide: 720, fps: 24 });
    expect(plan.adjusted).toBeUndefined();
  });

  it("clamps the level", () => {
    expect(planVideo(uhd, {}, 99).level).toBe(LIGHT_LEVELS.length - 1);
    expect(planVideo(uhd, {}, -3).level).toBe(0);
  });

  it("caps even when the source size is unknown", () => {
    expect(planVideo({}, {}, 2).shortSide).toBe(720);
    expect(planVideo({}, {}, 0).shortSide).toBeUndefined();
  });
});

describe("initialLightLevel", () => {
  it("starts at full quality without deviceMemory (Safari, Firefox)", () => {
    expect(initialLightLevel(uhd, undefined)).toBe(0);
  });

  it("starts lighter for big frames on low-memory devices", () => {
    expect(initialLightLevel(reel, 8)).toBe(0);
    expect(initialLightLevel(reel, 2)).toBe(0);
    expect(initialLightLevel(uhd, 2)).toBe(1);
    expect(initialLightLevel(uhd, 4)).toBe(1);
    expect(initialLightLevel(uhd, 8)).toBe(0);
    expect(initialLightLevel(reel, 1)).toBe(2);
    expect(initialLightLevel({ width: 640, height: 360 }, 0.5)).toBe(0);
  });

  it("considers multi-GB files on 4 GB devices", () => {
    expect(initialLightLevel({ ...reel, size: 3 * 1024 ** 3 }, 4)).toBe(1);
  });
});

describe("scaledSize", () => {
  it("scales the short side and keeps dimensions even", () => {
    expect(scaledSize(1080, 1920, 720)).toEqual({ width: 720, height: 1280 });
    expect(scaledSize(3840, 2160, 1080)).toEqual({ width: 1920, height: 1080 });
    expect(scaledSize(1081, 1921)).toEqual({ width: 1080, height: 1920 });
    expect(scaledSize(640, 360, 1080)).toEqual({ width: 640, height: 360 });
  });
});

describe("videoBitrate", () => {
  it("grows with quality and resolution, within bounds", () => {
    const low = videoBitrate(1080, 1920, 30, 20);
    const high = videoBitrate(1080, 1920, 30, 90);
    expect(high).toBeGreaterThan(low);
    expect(videoBitrate(3840, 2160, 60, 100)).toBeLessThanOrEqual(40_000_000);
    expect(videoBitrate(16, 16, 1, 0)).toBe(300_000);
  });
});
