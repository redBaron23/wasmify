import type { AudioCodec, InputAudioTrack, VideoCodec } from "mediabunny";
import type { VideoConversionSettings } from "./video-converter";
import { planVideo, scaledSize, videoBitrate } from "./video-plan";

/**
 * Video engine on WebCodecs (VideoDecoder/VideoEncoder/AudioEncoder), with
 * Mediabunny for demuxing (MP4, MOV, WebM, MKV) and muxing (MP4, MOV, WebM).
 *
 * - Encoding uses the browser's own codecs, hardware accelerated where the
 *   device has them: typically 5-20× faster than ffmpeg.wasm.
 * - The File is read in slices (BlobSource) and frames stream one by one from
 *   decoder to encoder, so memory use stays flat whatever the input size; only
 *   the (compressed) output is held in memory.
 *
 * Returns null whenever this path can't do the job faithfully (no WebCodecs,
 * a container/codec the browser can't decode or encode, a track that would be
 * dropped, an encoder error…). The caller then falls back to ffmpeg.wasm.
 */

/** Output codecs per container, best first (checked with isConfigSupported). */
export const VIDEO_CODECS: Record<string, VideoCodec[]> = {
  // VP9 compresses ~30-40 % better than VP8 and is hardware encoded on many
  // devices; AV1 is last because software AV1 encoders are slow.
  webm: ["vp9", "vp8", "av1"],
  // H.264 only: HEVC/AV1 in MP4/MOV don't play everywhere.
  mp4: ["avc"],
  mov: ["avc"],
};

export const AUDIO_CODECS: Record<string, AudioCodec[]> = {
  webm: ["opus", "vorbis"],
  mp4: ["aac"],
  mov: ["aac"],
};

const MIME: Record<string, string> = {
  webm: "video/webm",
  mp4: "video/mp4",
  mov: "video/quicktime",
};

const AUDIO_BITRATE = 160_000;

export function hasWebCodecs(): boolean {
  return (
    typeof VideoDecoder !== "undefined" &&
    typeof VideoEncoder !== "undefined" &&
    typeof AudioDecoder !== "undefined"
  );
}

/** Loads the Mediabunny chunk ahead of the first conversion. */
export function preloadWebCodecs(): void {
  import("mediabunny").catch(() => {});
}

/**
 * The audio codec to write: the source's own when the container accepts it
 * (Mediabunny then copies the packets, no re-encoding), else the first one the
 * browser can encode. `undefined` = no usable codec.
 */
async function pickAudioCodec(
  track: InputAudioTrack,
  format: string,
  getFirstEncodableAudioCodec: typeof import("mediabunny").getFirstEncodableAudioCodec
): Promise<{ codec: AudioCodec; transcode: boolean } | undefined> {
  const allowed = AUDIO_CODECS[format];
  const source = await track.getCodec();
  if (source && allowed.includes(source)) return { codec: source, transcode: false };
  if (!(await track.canDecode())) return undefined;
  const codec = await getFirstEncodableAudioCodec(allowed, {
    numberOfChannels: Math.min(await track.getNumberOfChannels(), 2),
    sampleRate: await track.getSampleRate(),
  });
  return codec ? { codec, transcode: true } : undefined;
}

export async function convertWithWebCodecs(
  file: File,
  options: VideoConversionSettings,
  onProgress: (progress: number) => void
): Promise<Blob | null> {
  const format = options.format.toLowerCase();
  if (!VIDEO_CODECS[format] || !hasWebCodecs()) return null;

  let mb: typeof import("mediabunny");
  try {
    mb = await import("mediabunny");
  } catch (error) {
    console.warn("Could not load the WebCodecs engine:", error);
    return null;
  }

  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  try {
    if (!(await input.canRead())) return null;

    const video = await input.getPrimaryVideoTrack();
    if (!video || !(await video.canDecode())) return null;

    const width = await video.getDisplayWidth();
    const height = await video.getDisplayHeight();
    const stats = await video.computePacketStats(120);
    const sourceFps = stats.averagePacketRate > 0 ? stats.averagePacketRate : undefined;

    const plan = planVideo({ width, height, fps: sourceFps }, options, 0);
    const size = scaledSize(width, height, plan.shortSide);
    // A constant output rate: encoders size their per-frame budget from it
    // (without it, H.264 at 60 fps came out at twice the bitrate asked for).
    const fps = plan.fps ?? (sourceFps ? Math.min(Math.round(sourceFps), 120) : 30);
    const bitrate = videoBitrate(size.width, size.height, fps, options.quality);
    const quality = new mb.Quality({ bitrate });

    const videoCodec = await mb.getFirstEncodableVideoCodec(VIDEO_CODECS[format], {
      ...size,
      quality,
      frameRate: fps,
    });
    if (!videoCodec) return null;

    const audioTrack =
      options.preserveAudio !== false ? await input.getPrimaryAudioTrack() : null;
    const audio = audioTrack
      ? await pickAudioCodec(audioTrack, format, mb.getFirstEncodableAudioCodec)
      : undefined;
    // Never silently drop the sound: let ffmpeg.wasm handle it instead.
    if (audioTrack && !audio) return null;

    const target = new mb.BufferTarget();
    const outputFormat =
      format === "webm"
        ? new mb.WebMOutputFormat()
        : format === "mov"
        ? new mb.MovOutputFormat({ fastStart: "in-memory" })
        : new mb.Mp4OutputFormat({ fastStart: "in-memory" });
    const output = new mb.Output({ format: outputFormat, target });

    const conversion = await mb.Conversion.init({
      input,
      output,
      tracks: "primary",
      showWarnings: false,
      video: {
        codec: videoCodec,
        width: size.width,
        height: size.height,
        fit: "contain",
        frameRate: fps,
        quality,
        // Re-encode even when the codec matches, so the quality setting applies.
        forceTranscode: true,
        // Bake rotation into the frames (WebM can't store it), like ffmpeg does.
        allowTransformationMetadata: false,
      },
      audio: audio
        ? {
            codec: audio.codec,
            numberOfChannels: audio.transcode ? 2 : undefined,
            quality: audio.transcode ? new mb.Quality({ bitrate: AUDIO_BITRATE }) : undefined,
          }
        : { discard: true },
    });

    const lost = conversion.discardedTracks.filter(
      (d) =>
        d.reason !== "discarded_by_user" &&
        (d.track === video || (audioTrack && d.track === audioTrack))
    );
    if (!conversion.isValid || lost.length) {
      console.info(
        "WebCodecs can't convert this file, using ffmpeg.wasm:",
        lost.map((d) => `${d.track.type}: ${d.reason}`).join(", ") || "invalid conversion"
      );
      return null;
    }

    let current = 0;
    conversion.onProgress = (ratio) => {
      const value = Math.round(2 + Math.min(Math.max(ratio, 0), 1) * 96);
      if (value > current) {
        current = value;
        onProgress(value);
      }
    };
    onProgress(2);
    await conversion.execute();

    if (!target.buffer || target.buffer.byteLength === 0) return null;
    onProgress(100);
    return new Blob([target.buffer], { type: MIME[format] });
  } catch (error) {
    // Encoder/decoder errors (unsupported profile, GPU process reset…): the
    // ffmpeg.wasm engine can still do it.
    console.warn("WebCodecs conversion failed, falling back to ffmpeg.wasm:", error);
    return null;
  } finally {
    input.dispose();
  }
}
