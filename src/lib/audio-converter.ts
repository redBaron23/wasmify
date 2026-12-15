import { getOutputMimeType } from "./formats";
import { runFFmpegJob, type ProbeInfo } from "./ffmpeg";
import { ConversionError } from "./conversion-errors";

/**
 * Audio engine: converts audio files, and extracts the audio track of videos,
 * with ffmpeg.wasm (the same lazily loaded instance the video engine uses).
 *
 * Encoders in @ffmpeg/core 0.12.10: libmp3lame (MP3), aac (M4A), libvorbis
 * (OGG), libopus (Opus), flac, pcm_s16le (WAV).
 */
export interface AudioOptions {
  /** kbps for lossy codecs; undefined = encoder's high-quality default. */
  bitrate?: number;
  /** Hz; undefined = keep the source rate (when the codec allows it). */
  sampleRate?: number;
  /** 1 = mono, 2 = stereo; undefined = keep. */
  channels?: number;
  /** Trim, in seconds from the start of the file. */
  start?: number;
  end?: number;
  /** EBU R128 loudness normalization (-16 LUFS). */
  normalize?: boolean;
}

export type AudioConversionSettings = { format: string; audio?: AudioOptions };

/** Sample rates each encoder accepts (undefined = anything). */
const SUPPORTED_RATES: Record<string, number[] | undefined> = {
  mp3: [48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000],
  opus: [48000, 24000, 16000, 12000, 8000],
  m4a: [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000],
};

/** The nearest rate the encoder supports at or above `wanted` (or its maximum). */
function pickRate(format: string, wanted: number): number {
  const rates = SUPPORTED_RATES[format];
  if (!rates || rates.includes(wanted)) return wanted;
  const above = rates.filter((r) => r >= wanted);
  return above.length ? Math.min(...above) : Math.max(...rates);
}

function codecArgs(format: string, bitrate?: number): string[] {
  switch (format) {
    case "mp3":
      // VBR V2 (~190 kbps) by default, CBR when a bitrate is chosen.
      return bitrate
        ? ["-c:a", "libmp3lame", "-b:a", `${bitrate}k`]
        : ["-c:a", "libmp3lame", "-q:a", "2"];
    case "m4a":
      return ["-c:a", "aac", "-b:a", `${bitrate ?? 192}k`, "-movflags", "+faststart"];
    case "ogg":
      return bitrate
        ? ["-c:a", "libvorbis", "-b:a", `${bitrate}k`]
        : ["-c:a", "libvorbis", "-q:a", "6"];
    case "opus":
      // compression_level 4: libopus in @ffmpeg/core 0.12.10 aborts with
      // "memory access out of bounds" on stereo input at the default (10).
      return [
        "-c:a",
        "libopus",
        "-b:a",
        `${bitrate ?? 128}k`,
        "-vbr",
        "on",
        "-compression_level",
        "4",
      ];
    case "flac":
      return ["-c:a", "flac", "-compression_level", "5"];
    case "wav":
      return ["-c:a", "pcm_s16le"];
    default:
      throw new Error(`Unsupported audio format: ${format}`);
  }
}

/** Clamps the trim range to the file; returns undefined when nothing is cut. */
export function resolveTrim(
  options: AudioOptions,
  duration?: number
): { start: number; length?: number } | undefined {
  const start = Math.max(0, options.start ?? 0);
  let end = options.end;
  if (end !== undefined && duration !== undefined) end = Math.min(end, duration);
  if (duration !== undefined && start >= duration)
    throw new Error("The trim start is past the end of the file.");
  if (end !== undefined && end <= start)
    throw new Error("The trim end must be after the start.");
  if (start === 0 && end === undefined) return undefined;
  return { start, length: end !== undefined ? end - start : undefined };
}

export function buildAudioArgs(
  input: string,
  output: string,
  format: string,
  options: AudioOptions,
  info: ProbeInfo
): string[] {
  if (!info.hasAudio) {
    throw new ConversionError("no-audio", "This file has no audio track to convert.");
  }

  const trim = resolveTrim(options, info.duration);
  const args = ["-hide_banner"];
  // Input seeking is fast and sample-accurate for audio (ffmpeg decodes from
  // the previous keyframe and discards up to the exact point).
  if (trim) args.push("-ss", trim.start.toFixed(3));
  args.push("-i", input);
  if (trim?.length !== undefined) args.push("-t", trim.length.toFixed(3));

  // First audio stream only: drops video, cover art, subtitles and data.
  args.push("-map", "0:a:0", "-vn", "-sn", "-dn", "-map_metadata", "0");

  if (options.normalize) {
    // Single-pass loudnorm; it upsamples internally, so -ar is always set below.
    args.push("-af", "loudnorm=I=-16:TP=-1.5:LRA=11");
  }

  const wantedRate =
    options.sampleRate ?? (options.normalize ? info.sampleRate ?? 48000 : undefined);
  if (wantedRate) args.push("-ar", String(pickRate(format, wantedRate)));
  if (options.channels) args.push("-ac", String(options.channels));
  // Opus and MP3 only carry up to stereo in practice; downmix surround.
  else if ((format === "mp3" || format === "opus") && (info.channels ?? 2) > 2)
    args.push("-ac", "2");

  args.push(...codecArgs(format, options.bitrate), output);
  return args;
}

export async function convertAudio(
  file: File,
  settings: AudioConversionSettings,
  onProgress: (progress: number) => void
): Promise<Blob> {
  const format = settings.format.toLowerCase();
  const options = settings.audio ?? {};
  return runFFmpegJob({
    file,
    format,
    onProgress,
    mimeType: getOutputMimeType(format),
    buildArgs: (input, output, info) => buildAudioArgs(input, output, format, options, info),
    outputDuration: (info) => {
      try {
        const trim = resolveTrim(options, info.duration);
        if (!trim) return info.duration;
        return trim.length ?? (info.duration ? info.duration - trim.start : undefined);
      } catch {
        return info.duration;
      }
    },
  });
}
