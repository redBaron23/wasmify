"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AUTO,
  DEFAULT_QUALITY,
  MEDIA_KINDS,
  MediaKind,
  ORIGINAL,
  findInputFormat,
  getDefaultOutputFormat,
  getOutputFormat,
  getOutputFormats,
} from "@/config/formats";
import {
  DEFAULT_IMAGE_TOOLS,
  SIZE_TARGET_QUALITY,
  supportsTargetSize,
  toEngineOptions,
  type ImageToolSettings,
} from "@/config/image-tools";
import type { ConversionReport, ConversionSettings } from "@/lib/convert";
import type { ConversionErrorCode } from "@/lib/conversion-errors";

const ALL_KINDS = Object.keys(MEDIA_KINDS) as MediaKind[];

export type ItemStatus = "queued" | "converting" | "done" | "error";

export interface KindSettings {
  format: string;
  quality: number;
  /** Video only */
  resolution: string;
  fps: string;
  preserveAudio: boolean;
  /** Audio outputs only (audio files, or audio extracted from videos). */
  bitrate: string;
  sampleRate: string;
  channels: string;
  /** Trim range as typed by the user ("1:30", "90", "" = none). */
  trimStart: string;
  trimEnd: string;
  normalize: boolean;
  /** Image only: compress / resize / crop / rotate / metadata tools. */
  tools: ImageToolSettings;
}

/**
 * A failed conversion. `code` is translated by the UI; `message` is the
 * engine's own (English) text, shown only for code "failed".
 */
export interface QueueError {
  code: ConversionErrorCode;
  message?: string;
  /** The converter already retried with lighter settings. */
  retriedLight?: boolean;
}

export interface QueueItem {
  id: string;
  file: File;
  kind: MediaKind;
  /** Detected input format id and label, e.g. "heic" / "HEIC". */
  formatId: string;
  formatLabel: string;
  previewUrl?: string;
  previewState: "loading" | "ready" | "none";
  /** Seconds, when the browser could read it from the file's metadata. */
  duration?: number;
  status: ItemStatus;
  progress: number;
  error?: QueueError;
  /** Engine used and light-mode adjustments of the last conversion. */
  report?: ConversionReport;
  result?: {
    url: string;
    blob: Blob;
    name: string;
    /** Settings signature the result was produced with. */
    signature: string;
  };
}

const defaultsFor = (kind: MediaKind): KindSettings => ({
  format: getDefaultOutputFormat(kind).id,
  quality: DEFAULT_QUALITY[kind],
  resolution: ORIGINAL,
  fps: ORIGINAL,
  preserveAudio: true,
  bitrate: AUTO,
  sampleRate: ORIGINAL,
  channels: ORIGINAL,
  trimStart: "",
  trimEnd: "",
  normalize: false,
  tools: DEFAULT_IMAGE_TOOLS,
});

export const DEFAULT_SETTINGS = Object.fromEntries(
  ALL_KINDS.map((kind) => [kind, defaultsFor(kind)])
) as Record<MediaKind, KindSettings>;

/**
 * Parses "90", "1:30", "01:02:03.5" into seconds. Returns undefined for an
 * empty string and NaN for anything unparseable.
 */
export function parseTime(value: string): number | undefined {
  const v = value.trim();
  if (!v) return undefined;
  if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(v)) return NaN;
  return v.split(":").reduce((acc, part) => acc * 60 + Number(part), 0);
}

/** Map UI settings onto the shape the converters expect. */
function toConverterSettings(
  kind: MediaKind,
  s: KindSettings
): ConversionSettings {
  if (getOutputFormat(s.format, kind)?.engine === "audio") {
    const num = (v: string) => (v === ORIGINAL || v === AUTO ? undefined : Number(v));
    const start = parseTime(s.trimStart);
    const end = parseTime(s.trimEnd);
    return {
      format: s.format,
      quality: s.quality,
      audio: {
        bitrate: getOutputFormat(s.format, kind)?.supportsBitrate ? num(s.bitrate) : undefined,
        sampleRate: num(s.sampleRate),
        channels: num(s.channels),
        start: start && Number.isFinite(start) ? start : undefined,
        end: end !== undefined && Number.isFinite(end) ? end : undefined,
        normalize: s.normalize || undefined,
      },
    };
  }
  if (kind === "image") {
    const image = toEngineOptions(s.tools, supportsTargetSize(s.format));
    return {
      format: s.format,
      // With a target size the engine searches downwards from this cap.
      quality: image.targetSize ? SIZE_TARGET_QUALITY : s.quality,
      image,
    };
  }
  return {
    format: s.format,
    quality: s.quality,
    preserveAudio: s.preserveAudio,
    resolution: s.resolution === ORIGINAL ? undefined : s.resolution,
    fps: s.fps === ORIGINAL ? undefined : Number(s.fps),
  };
}

function signatureOf(kind: MediaKind, s: KindSettings) {
  return JSON.stringify(toConverterSettings(kind, s));
}

function outputName(file: File, format: string) {
  const base = file.name.replace(/\.[^.]+$/, "") || "converted";
  return `${base}.${format}`;
}

function toQueueError(error: unknown): QueueError {
  const raw = (
    error instanceof Error ? error.message : typeof error === "string" ? error : ""
  ).trim();
  const code: ConversionErrorCode =
    error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? (error.code as ConversionErrorCode)
      : /failed to fetch|networkerror/i.test(raw)
      ? "load-failed"
      : "failed";
  const retriedLight =
    !!error && typeof error === "object" && "retriedLight" in error && !!error.retriedLight;
  // The engines throw readable messages (e.g. "The trim end must be after
  // the start"); show them when they're short enough to be useful.
  const message = raw && raw.length <= 160 ? raw : undefined;
  return { code, message, retriedLight };
}

/** Pre-selected output, used by the conversion landing pages. */
export interface ConverterPreset {
  kind: MediaKind;
  /** Output format id to select, e.g. "jpg". */
  format: string;
  /** Label of the input the page is about, e.g. "PNG" (copy only). */
  fromLabel?: string;
}

function initialSettings(preset?: ConverterPreset): Record<MediaKind, KindSettings> {
  if (!preset || !DEFAULT_SETTINGS[preset.kind]) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    [preset.kind]: { ...DEFAULT_SETTINGS[preset.kind], format: preset.format },
  };
}

/** Inputs browsers can't show in an <img>; previewed via the Rust engine. */
const DECODED_PREVIEW_FORMATS = ["heic", "tiff"];

let idCounter = 0;
const nextId = () => `f${Date.now().toString(36)}${(idCounter++).toString(36)}`;

export function useConversionQueue(preset?: ConverterPreset) {
  const presetKind = preset?.kind;
  const presetFormat = preset?.format;
  const defaults = useMemo(
    () =>
      initialSettings(
        presetKind && presetFormat ? { kind: presetKind, format: presetFormat } : undefined
      ),
    [presetKind, presetFormat]
  );
  const [items, setItems] = useState<QueueItem[]>([]);
  const [chosenSettings, setSettings] =
    useState<Record<MediaKind, KindSettings>>(defaults);
  const [isRunning, setIsRunning] = useState(false);

  const kinds = useMemo(
    () =>
      ALL_KINDS.filter((kind) =>
        items.some((item) => item.kind === kind)
      ),
    [items]
  );

  /** Input format ids per kind, e.g. { image: ["gif", "png"] }. */
  const inputIds = useMemo(() => {
    const ids = Object.fromEntries(ALL_KINDS.map((k) => [k, [] as string[]])) as Record<
      MediaKind,
      string[]
    >;
    for (const item of items)
      if (!ids[item.kind].includes(item.formatId)) ids[item.kind].push(item.formatId);
    return ids;
  }, [items]);

  // If the files in a group change so the chosen output no longer applies
  // (e.g. MP4 was picked for GIFs and then a PNG is added), use the default.
  const settings = useMemo(() => {
    const result = { ...chosenSettings };
    for (const kind of ALL_KINDS) {
      const available = getOutputFormats(kind, inputIds[kind]);
      if (!available.some((f) => f.id === result[kind].format))
        result[kind] = {
          ...result[kind],
          format: getDefaultOutputFormat(kind).id,
        };
    }
    return result;
  }, [chosenSettings, inputIds]);

  // Refs so the async conversion loop always sees the latest state.
  const itemsRef = useRef(items);
  const settingsRef = useRef(settings);
  useLayoutEffect(() => {
    itemsRef.current = items;
    settingsRef.current = settings;
  });

  const patch = useCallback((id: string, update: Partial<QueueItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...update } : item))
    );
  }, []);

  /** Adds files; returns the ones that were rejected as unsupported. */
  const addFiles = useCallback(
    (files: File[]): File[] => {
      const rejected: File[] = [];
      const added: QueueItem[] = [];

      for (const file of files) {
        const format = findInputFormat(file);
        if (!format) {
          rejected.push(file);
          continue;
        }
        const decodePreview = DECODED_PREVIEW_FORMATS.includes(format.id);
        added.push({
          id: nextId(),
          file,
          kind: format.kind,
          formatId: format.id,
          formatLabel: format.label,
          previewUrl: decodePreview ? undefined : URL.createObjectURL(file),
          previewState: decodePreview ? "loading" : "ready",
          status: "queued",
          progress: 0,
        });
      }

      if (added.length) {
        setItems((prev) => [...prev, ...added]);
        // Start fetching/compiling the engines these files will need.
        import("@/lib/preload-engines")
          .then(({ preloadEngines }) => preloadEngines(added.map((i) => i.kind)))
          .catch(() => {});
      }

      // Browsers can't render HEIC/TIFF: the Rust engine makes a thumbnail.
      for (const item of added.filter((i) => i.previewState === "loading")) {
        import("@/lib/media-converter")
          .then(({ renderPreview }) => renderPreview(item.file))
          .then((jpeg) =>
            patch(item.id, {
              previewUrl: URL.createObjectURL(jpeg),
              previewState: "ready",
            })
          )
          .catch(() => patch(item.id, { previewState: "none" }));
      }

      return rejected;
    },
    [patch]
  );

  const revoke = (item: QueueItem) => {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    if (item.result) URL.revokeObjectURL(item.result.url);
  };

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) revoke(item);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clear = useCallback(() => {
    setItems((prev) => {
      prev.forEach(revoke);
      return [];
    });
    setSettings(defaults);
  }, [defaults]);

  const setDuration = useCallback(
    (id: string, duration: number) => {
      if (Number.isFinite(duration) && duration > 0) patch(id, { duration });
    },
    [patch]
  );

  const markPreviewFailed = useCallback(
    (id: string) => patch(id, { previewState: "none" }),
    [patch]
  );

  const updateSettings = useCallback(
    (kind: MediaKind, update: Partial<KindSettings>) =>
      setSettings((prev) => ({ ...prev, [kind]: { ...prev[kind], ...update } })),
    []
  );

  /** An item needs (re)converting if it has no result for the current settings. */
  const needsConversion = useCallback(
    (item: QueueItem, s = settingsRef.current) =>
      item.status !== "converting" &&
      item.result?.signature !== signatureOf(item.kind, s[item.kind]),
    []
  );

  const pending = useMemo(
    () => items.filter((item) => needsConversion(item, settings)),
    [items, settings, needsConversion]
  );

  const completed = useMemo(
    () =>
      items.filter(
        (item) =>
          item.result &&
          item.result.signature === signatureOf(item.kind, settings[item.kind])
      ),
    [items, settings]
  );

  const convertAll = useCallback(async () => {
    if (isRunning) return { done: 0, failed: 0 };
    setIsRunning(true);
    let done = 0;
    let failed = 0;

    const queue = itemsRef.current.filter((item) => needsConversion(item));
    // Show every pending file as queued before we start.
    setItems((prev) =>
      prev.map((item) =>
        queue.some((q) => q.id === item.id)
          ? { ...item, status: "queued", progress: 0, error: undefined, report: undefined }
          : item
      )
    );

    for (const { id } of queue) {
      // The user may have removed the file while we were busy.
      const item = itemsRef.current.find((i) => i.id === id);
      if (!item) continue;

      const kindSettings = settingsRef.current[item.kind];
      const converterSettings = toConverterSettings(item.kind, kindSettings);
      const signature = signatureOf(item.kind, kindSettings);
      patch(id, { status: "converting", progress: 0 });

      try {
        const onProgress = (value: number) =>
          patch(id, { progress: Math.max(0, Math.min(100, Math.round(value))) });

        // lib/convert routes to the right engine (e.g. GIF → MP4 uses ffmpeg).
        const { convertFile } = await import("@/lib/convert");
        let report: ConversionReport | undefined;
        const typed = await convertFile(
          item.file,
          item.kind,
          converterSettings,
          onProgress,
          (r) => (report = r)
        );

        if (item.result) URL.revokeObjectURL(item.result.url);
        patch(id, {
          status: "done",
          progress: 100,
          report,
          result: {
            blob: typed,
            url: URL.createObjectURL(typed),
            name: outputName(item.file, kindSettings.format),
            signature,
          },
        });
        done++;
      } catch (error) {
        console.error(`Conversion failed for ${item.file.name}:`, error);
        patch(id, { status: "error", progress: 0, error: toQueueError(error) });
        failed++;
      }
    }

    setIsRunning(false);
    return { done, failed };
  }, [isRunning, needsConversion, patch]);

  // Revoke object URLs on unmount.
  useEffect(() => () => itemsRef.current.forEach(revoke), []);

  return {
    items,
    kinds,
    inputIds,
    settings,
    pending,
    completed,
    isRunning,
    addFiles,
    removeItem,
    clear,
    markPreviewFailed,
    setDuration,
    updateSettings,
    convertAll,
    isStale: (item: QueueItem) =>
      !!item.result &&
      item.result.signature !== signatureOf(item.kind, settings[item.kind]),
  };
}
