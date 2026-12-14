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
  DEFAULT_QUALITY,
  MediaKind,
  ORIGINAL,
  findInputFormat,
  getDefaultOutputFormat,
  getOutputFormats,
} from "@/config/formats";
import type { ConversionSettings } from "@/lib/media-converter";

export type ItemStatus = "queued" | "converting" | "done" | "error";

export interface KindSettings {
  format: string;
  quality: number;
  /** Video only */
  resolution: string;
  fps: string;
  preserveAudio: boolean;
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
  status: ItemStatus;
  progress: number;
  error?: string;
  result?: {
    url: string;
    blob: Blob;
    name: string;
    /** Settings signature the result was produced with. */
    signature: string;
  };
}

export const DEFAULT_SETTINGS: Record<MediaKind, KindSettings> = {
  image: {
    format: getDefaultOutputFormat("image").id,
    quality: DEFAULT_QUALITY.image,
    resolution: ORIGINAL,
    fps: ORIGINAL,
    preserveAudio: true,
  },
  video: {
    format: getDefaultOutputFormat("video").id,
    quality: DEFAULT_QUALITY.video,
    resolution: ORIGINAL,
    fps: ORIGINAL,
    preserveAudio: true,
  },
};

/** Map UI settings onto the shape the converters expect. */
function toConverterSettings(
  kind: MediaKind,
  s: KindSettings
): ConversionSettings {
  if (kind === "image") return { format: s.format, quality: s.quality };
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

function errorMessage(error: unknown): string {
  const raw = (
    error instanceof Error
      ? error.message
      : typeof error === "string"
      ? error
      : ""
  ).trim();
  if (/out of memory|allocation failed|memory access/i.test(raw))
    return "Your browser ran out of memory. Try a smaller file or lower resolution.";
  if (/failed to fetch|networkerror/i.test(raw))
    return "Couldn't load the converter. Check your connection and retry.";
  // The engines throw readable messages (e.g. "This video has no audio
  // track"); show them when they're short enough to be useful.
  if (raw && raw.length <= 160) return raw;
  return "Something went wrong while converting this file.";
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
      (["image", "video"] as MediaKind[]).filter((kind) =>
        items.some((item) => item.kind === kind)
      ),
    [items]
  );

  /** Input format ids per kind, e.g. { image: ["gif", "png"] }. */
  const inputIds = useMemo(() => {
    const ids: Record<MediaKind, string[]> = { image: [], video: [] };
    for (const item of items)
      if (!ids[item.kind].includes(item.formatId)) ids[item.kind].push(item.formatId);
    return ids;
  }, [items]);

  // If the files in a group change so the chosen output no longer applies
  // (e.g. MP4 was picked for GIFs and then a PNG is added), use the default.
  const settings = useMemo(() => {
    const result = { ...chosenSettings };
    for (const kind of ["image", "video"] as MediaKind[]) {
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
        const isHeic = format.id === "heic";
        added.push({
          id: nextId(),
          file,
          kind: format.kind,
          formatId: format.id,
          formatLabel: format.label,
          previewUrl: isHeic ? undefined : URL.createObjectURL(file),
          previewState: isHeic ? "loading" : "ready",
          status: "queued",
          progress: 0,
        });
      }

      if (added.length) setItems((prev) => [...prev, ...added]);

      // Browsers can't render HEIC, so decode a JPEG just for the thumbnail.
      for (const item of added.filter((i) => i.previewState === "loading")) {
        import("@/lib/heic-converter")
          .then(({ decodeHeicToJpeg }) => decodeHeicToJpeg(item.file))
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
          ? { ...item, status: "queued", progress: 0, error: undefined }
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
        const typed = await convertFile(
          item.file,
          item.kind,
          converterSettings,
          onProgress
        );

        if (item.result) URL.revokeObjectURL(item.result.url);
        patch(id, {
          status: "done",
          progress: 100,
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
        patch(id, { status: "error", progress: 0, error: errorMessage(error) });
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
    updateSettings,
    convertAll,
    isStale: (item: QueueItem) =>
      !!item.result &&
      item.result.signature !== signatureOf(item.kind, settings[item.kind]),
  };
}
