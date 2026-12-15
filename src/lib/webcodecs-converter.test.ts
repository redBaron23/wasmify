import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A fake Mediabunny: one video track and (optionally) one audio track. */
const state = {
  canRead: true,
  videoDecodable: true,
  videoCodec: "vp9" as string | null,
  audio: { codec: "aac", decodable: true } as { codec: string; decodable: boolean } | null,
  encodableAudio: "opus" as string | null,
  discarded: [] as { track: unknown; reason: string }[],
  executeError: null as Error | null,
};
const calls = { videoCodecs: [] as string[][], init: [] as Record<string, unknown>[] };

const videoTrack = {
  type: "video",
  canDecode: async () => state.videoDecodable,
  getDisplayWidth: async () => 1080,
  getDisplayHeight: async () => 1920,
  computePacketStats: async () => ({ averagePacketRate: 29.97 }),
};
const audioTrack = {
  type: "audio",
  getCodec: async () => state.audio?.codec ?? null,
  canDecode: async () => state.audio?.decodable ?? false,
  getNumberOfChannels: async () => 2,
  getSampleRate: async () => 48000,
};

vi.mock("mediabunny", () => {
  class Input {
    canRead = async () => state.canRead;
    getPrimaryVideoTrack = async () => videoTrack;
    getPrimaryAudioTrack = async () => (state.audio ? audioTrack : null);
    dispose() {}
  }
  class BufferTarget {
    buffer: ArrayBuffer | null = null;
  }
  class Output {
    constructor(public options: { target: BufferTarget }) {}
  }
  class Quality {
    constructor(public options: unknown) {}
  }
  class Format {
    constructor(public options?: unknown) {}
  }
  const Conversion = {
    init: async (options: Record<string, unknown>) => {
      calls.init.push(options);
      return {
        isValid: true,
        discardedTracks: state.discarded,
        onProgress: undefined as undefined | ((p: number) => void),
        async execute() {
          if (state.executeError) throw state.executeError;
          this.onProgress?.(0.5);
          (options.output as Output).options.target.buffer = new ArrayBuffer(8);
        },
      };
    },
  };
  return {
    ALL_FORMATS: [],
    BlobSource: class {},
    Input,
    BufferTarget,
    Output,
    Quality,
    Conversion,
    WebMOutputFormat: Format,
    Mp4OutputFormat: Format,
    MovOutputFormat: Format,
    getFirstEncodableVideoCodec: async (codecs: string[]) => {
      calls.videoCodecs.push(codecs);
      return state.videoCodec && codecs.includes(state.videoCodec) ? state.videoCodec : null;
    },
    getFirstEncodableAudioCodec: async (codecs: string[]) =>
      state.encodableAudio && codecs.includes(state.encodableAudio) ? state.encodableAudio : null,
  };
});

const { convertWithWebCodecs, hasWebCodecs } = await import("./webcodecs-converter");

const file = new File([new Uint8Array(8)], "reel.mp4", { type: "video/mp4" });
const webm = { format: "webm", quality: 75 };
const mp4 = { format: "mp4", quality: 75 };
const codecGlobals = ["VideoEncoder", "VideoDecoder", "AudioDecoder"] as const;

describe("convertWithWebCodecs", () => {
  beforeEach(() => {
    for (const name of codecGlobals) vi.stubGlobal(name, class {});
    Object.assign(state, {
      canRead: true,
      videoDecodable: true,
      videoCodec: "vp9",
      audio: { codec: "aac", decodable: true },
      encodableAudio: "opus",
      discarded: [],
      executeError: null,
    });
    calls.videoCodecs = [];
    calls.init = [];
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("needs WebCodecs", async () => {
    vi.unstubAllGlobals();
    expect(hasWebCodecs()).toBe(false);
    expect(await convertWithWebCodecs(file, webm, () => {})).toBeNull();
  });

  it("converts to WebM with the best encodable codec and transcodes AAC to Opus", async () => {
    const progress: number[] = [];
    const blob = await convertWithWebCodecs(file, webm, (p) => progress.push(p));
    expect(blob?.type).toBe("video/webm");
    expect(calls.videoCodecs[0]).toEqual(["vp9", "vp8", "av1"]);
    const init = calls.init[0] as { video: Record<string, unknown>; audio: Record<string, unknown> };
    expect(init.video).toMatchObject({
      codec: "vp9",
      width: 1080,
      height: 1920,
      frameRate: 30,
      forceTranscode: true,
      allowTransformationMetadata: false,
    });
    expect(init.audio).toMatchObject({ codec: "opus", numberOfChannels: 2 });
    expect(progress.at(-1)).toBe(100);
  });

  it("copies AAC into MP4 without re-encoding it", async () => {
    state.videoCodec = "avc";
    const blob = await convertWithWebCodecs(file, mp4, () => {});
    expect(blob?.type).toBe("video/mp4");
    expect(calls.videoCodecs[0]).toEqual(["avc"]);
    expect((calls.init[0] as { audio: unknown }).audio).toMatchObject({
      codec: "aac",
      numberOfChannels: undefined,
    });
  });

  it("applies the resolution preset to the short side", async () => {
    await convertWithWebCodecs(file, { ...webm, resolution: "720p" }, () => {});
    expect((calls.init[0] as { video: unknown }).video).toMatchObject({ width: 720, height: 1280 });
  });

  it("drops the audio only when asked", async () => {
    await convertWithWebCodecs(file, { ...webm, preserveAudio: false }, () => {});
    expect((calls.init[0] as { audio: unknown }).audio).toEqual({ discard: true });
  });

  it.each([
    ["the container can't be read (e.g. AVI)", webm, () => (state.canRead = false)],
    ["the video can't be decoded (e.g. HEVC)", webm, () => (state.videoDecodable = false)],
    // Only VP9 can be encoded, but MP4 needs H.264.
    ["no suitable video encoder exists", mp4, () => (state.videoCodec = "vp9")],
    ["the audio could not be kept", webm, () => (state.encodableAudio = null)],
    [
      "a track would be discarded",
      webm,
      () => (state.discarded = [{ track: audioTrack, reason: "undecodable_source_codec" }]),
    ],
    ["the encoder fails mid-way", webm, () => (state.executeError = new Error("EncodingError"))],
  ])("falls back to ffmpeg.wasm when %s", async (_, target, setup) => {
    setup();
    expect(await convertWithWebCodecs(file, target, () => {})).toBeNull();
  });

  it("leaves GIF and unknown outputs to ffmpeg.wasm", async () => {
    expect(await convertWithWebCodecs(file, { format: "gif", quality: 75 }, () => {})).toBeNull();
  });
});
