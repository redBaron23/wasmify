import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { getExtension } from "./formats";
import { ConversionError, classifyError, toConversionError } from "./conversion-errors";

/**
 * One shared, lazily loaded ffmpeg.wasm instance for the video and audio
 * engines. Nothing here runs (and nothing is downloaded) until the first
 * video/audio conversion calls `initFFmpeg()`.
 *
 * ffmpeg.wasm assets are served from /public/ffmpeg/<version> (copied from
 * node_modules by scripts/copy-ffmpeg-assets.mjs; the versioned folder lets
 * them be cached as immutable — see next.config.ts).
 *
 * We pass our own `classWorkerURL` instead of letting the bundler pick up the
 * worker inside @ffmpeg/ffmpeg: once webpack bundles that worker it rewrites
 * its `import(coreURL)` into webpack's module loader, which fails at runtime
 * with `Cannot find module 'blob:...'`. The single-threaded core is used, so
 * no SharedArrayBuffer and no COOP/COEP headers are needed.
 */
const FFMPEG_BASE_PATH = process.env.NEXT_PUBLIC_FFMPEG_BASE_PATH ?? "/ffmpeg";

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

/** Rolling buffer of ffmpeg log lines, used for probing and error messages. */
let logLines: string[] = [];
const MAX_LOG_LINES = 400;

/** Serialises jobs: the single ffmpeg instance can only run one at a time. */
let queue: Promise<unknown> = Promise.resolve();

function assetURL(file: string): string {
  return new URL(`${FFMPEG_BASE_PATH}/${file}`, window.location.href).href;
}

export async function initFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const ffmpeg = new FFmpeg();

    ffmpeg.on("log", ({ message }) => {
      logLines.push(message);
      if (logLines.length > MAX_LOG_LINES)
        logLines.splice(0, logLines.length - MAX_LOG_LINES);
    });

    await ffmpeg.load({
      classWorkerURL: assetURL("worker.js"),
      coreURL: assetURL("ffmpeg-core.js"),
      wasmURL: assetURL("ffmpeg-core.wasm"),
    });

    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await loadPromise;
  } catch (error) {
    loadPromise = null;
    console.error("Failed to load ffmpeg.wasm:", error);
    throw new ConversionError(
      "load-failed",
      "Could not load the media engine (ffmpeg.wasm). Check your connection and try again.",
      { cause: error }
    );
  }
}

/**
 * Starts downloading and compiling ffmpeg.wasm in the background (as soon as
 * a video or audio file is added) so the first conversion starts right away.
 * Errors are ignored here; the conversion retries and reports them.
 */
export function preloadFFmpeg(): void {
  initFFmpeg().catch(() => {});
}

/**
 * Downloads ffmpeg.wasm into the HTTP/service-worker cache without starting
 * it. Used when videos will normally go through WebCodecs: ffmpeg is then
 * only a fallback (GIF, audio extraction, unsupported codecs), and a running
 * instance would hold ~100+ MB of memory for nothing.
 */
export function prefetchFFmpeg(): void {
  if (ffmpegInstance || loadPromise) return;
  // Everything ffmpeg.load() requests, including the worker's own imports.
  for (const file of ["worker.js", "const.js", "errors.js", "ffmpeg-core.js", "ffmpeg-core.wasm"]) {
    fetch(assetURL(file), { priority: "low" } as RequestInit)
      .then((res) => res.arrayBuffer())
      .catch(() => {});
  }
}

/** Drops the instance so the next conversion starts from a fresh worker. */
export function resetFFmpeg() {
  try {
    ffmpegInstance?.terminate();
  } catch {
    // ignore
  }
  ffmpegInstance = null;
  loadPromise = null;
}

export function clearLog() {
  logLines = [];
}

export function lastErrorLine(): string {
  return logLines
    .filter((l) => /error|invalid|not found|unsupported|failed/i.test(l))
    .slice(-2)
    .join(" ")
    .trim();
}

export interface ProbeInfo {
  duration?: number; // seconds
  fps?: number;
  width?: number;
  height?: number;
  sampleRate?: number;
  channels?: number;
  hasVideo: boolean;
  hasAudio: boolean;
}

export function parseTimestamp(value: string): number | undefined {
  const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(value);
  if (!m) return undefined;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/** Video streams that are really cover art (MP3/M4A/FLAC artwork). */
const COVER_ART = /\(attached pic\)/;

export async function probe(ffmpeg: FFmpeg, inputFile: string): Promise<ProbeInfo> {
  clearLog();
  // With no output file ffmpeg exits with an error, but still prints the
  // stream information we need.
  await ffmpeg.exec(["-hide_banner", "-i", inputFile]);
  const lines = logLines.slice();

  const videoLine = lines.find((l) => /Stream #.*Video:/.test(l) && !COVER_ART.test(l));
  const audioLine = lines.find((l) => /Stream #.*Audio:/.test(l));
  const info: ProbeInfo = { hasVideo: !!videoLine, hasAudio: !!audioLine };

  const durationMatch = /Duration:\s*([\d:.]+)/.exec(lines.join("\n"));
  if (durationMatch) info.duration = parseTimestamp(durationMatch[1]);

  if (videoLine) {
    const size = /,\s*(\d{2,5})x(\d{2,5})/.exec(videoLine);
    if (size) {
      info.width = Number(size[1]);
      info.height = Number(size[2]);
    }
    const fps = /([\d.]+)\s*fps/.exec(videoLine) || /([\d.]+)\s*tbr/.exec(videoLine);
    if (fps) info.fps = Number(fps[1]);
  }
  if (audioLine) {
    const rate = /(\d{4,6}) Hz/.exec(audioLine);
    if (rate) info.sampleRate = Number(rate[1]);
    if (/\bmono\b/.test(audioLine)) info.channels = 1;
    else if (/\bstereo\b/.test(audioLine)) info.channels = 2;
    else {
      const ch = /(\d+) channels/.exec(audioLine);
      if (ch) info.channels = Number(ch[1]);
    }
  }
  return info;
}

export interface FFmpegJob {
  file: File;
  format: string;
  onProgress: (progress: number) => void;
  /** Builds the ffmpeg arguments once the input has been probed. */
  buildArgs: (input: string, output: string, info: ProbeInfo) => string[];
  /** Seconds of media the output will contain, for progress (defaults to the input's). */
  outputDuration?: (info: ProbeInfo) => number | undefined;
  mimeType: string;
}

/**
 * Loads ffmpeg (once), writes the input, probes it, runs the job and returns
 * the output. Progress: 0-10% loading/probing, 10-98% encoding (from the
 * encoder's `time=` vs. the expected duration), 100% done.
 */
export function runFFmpegJob(job: FFmpegJob): Promise<Blob> {
  const run = queue.then(() => runJob(job));
  queue = run.catch(() => {});
  return run;
}

/** Mount point of the read-only WORKERFS that exposes the input File. */
const INPUT_DIR = "/input";

/**
 * Makes `file` readable by ffmpeg. WORKERFS reads the File lazily, in slices,
 * so the input is never copied into the 2 GB wasm heap; MEMFS (a full copy)
 * is only the fallback when mounting fails.
 */
async function provideInput(
  ffmpeg: FFmpeg,
  file: File,
  name: string
): Promise<{ path: string; cleanup: () => Promise<void> }> {
  try {
    const { FFFSType } = await import("@ffmpeg/ffmpeg");
    await ffmpeg.createDir(INPUT_DIR).catch(() => {});
    await ffmpeg.mount(FFFSType.WORKERFS, { blobs: [{ name, data: file }] }, INPUT_DIR);
    return {
      path: `${INPUT_DIR}/${name}`,
      cleanup: async () => {
        await ffmpeg.unmount(INPUT_DIR).catch(() => {});
        await ffmpeg.deleteDir(INPUT_DIR).catch(() => {});
      },
    };
  } catch (error) {
    console.warn("WORKERFS unavailable, copying the input into memory:", error);
    const { fetchFile } = await import("@ffmpeg/util");
    await ffmpeg.writeFile(name, await fetchFile(file));
    return { path: name, cleanup: () => ffmpeg.deleteFile(name).then(() => {}).catch(() => {}) };
  }
}

/** Turns a non-zero ffmpeg exit into a typed error, using its log. */
function exitError(code: number): ConversionError {
  const detail = lastErrorLine();
  const message = `ffmpeg failed (exit code ${code})${detail ? `: ${detail}` : ""}`;
  const recent = logLines.slice(-30).join("\n");
  const kind = classifyError(recent);
  return new ConversionError(kind === "failed" ? "failed" : kind, message);
}

async function runJob({
  file,
  format,
  onProgress,
  buildArgs,
  outputDuration,
  mimeType,
}: FFmpegJob): Promise<Blob> {
  onProgress(1);
  const ffmpeg = await initFFmpeg();
  onProgress(5);

  const inputExt = getExtension(file.name).replace(/[^a-z0-9]/g, "") || "bin";
  const outputFile = `output.${format}`;

  let input: Awaited<ReturnType<typeof provideInput>> | undefined;
  let succeeded = false;
  try {
    input = await provideInput(ffmpeg, file, `input.${inputExt}`);
    onProgress(8);

    const info = await probe(ffmpeg, input.path);
    onProgress(10);

    const args = buildArgs(input.path, outputFile, info);
    const duration = outputDuration?.(info) ?? info.duration;

    let current = 10;
    const report = (ratio: number) => {
      if (!Number.isFinite(ratio) || ratio <= 0) return;
      const value = 10 + Math.min(ratio, 1) * 88;
      if (value > current) {
        current = value;
        onProgress(Math.round(value));
      }
    };
    const onLog = ({ message }: { message: string }) => {
      if (!duration) return;
      const m = /time=\s*([\d:.]+)/.exec(message);
      const t = m && parseTimestamp(m[1]);
      if (t) report(t / duration);
    };
    // ffmpeg.wasm's own ratio is relative to the input, so it is only a
    // fallback when we have no duration of our own.
    const onFFProgress = ({ progress }: { progress: number }) => {
      if (!duration) report(progress);
    };
    ffmpeg.on("log", onLog);
    ffmpeg.on("progress", onFFProgress);

    clearLog();
    let code: number;
    try {
      code = await ffmpeg.exec(args);
    } finally {
      ffmpeg.off("log", onLog);
      ffmpeg.off("progress", onFFProgress);
    }

    if (code !== 0) throw exitError(code);

    const data = await ffmpeg.readFile(outputFile);
    const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(data);
    if (bytes.byteLength === 0) throw new ConversionError("failed", "ffmpeg produced an empty file");

    succeeded = true;
    onProgress(100);
    return new Blob([bytes as BlobPart], { type: mimeType });
  } catch (error) {
    // e.g. `RuntimeError: memory access out of bounds` when the core aborts.
    throw toConversionError(error);
  } finally {
    if (succeeded) {
      await input?.cleanup();
      await ffmpeg.deleteFile(outputFile).catch(() => {});
    } else {
      // A failed (and above all a crashed) run leaves the wasm instance
      // unusable; the next job starts from a fresh worker.
      resetFFmpeg();
    }
  }
}
