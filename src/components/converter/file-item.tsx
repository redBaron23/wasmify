"use client";

import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  Feather,
  Film,
  ImageIcon,
  Loader2,
  Music,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useConverterMessages } from "@/i18n/client";
import { formatBytes, triggerDownload } from "./download";
import type { QueueItem } from "./use-conversion-queue";

interface FileItemProps {
  item: QueueItem;
  targetLabel: string;
  stale: boolean;
  disabled: boolean;
  onRemove: () => void;
  onPreviewError: () => void;
  onDuration?: (seconds: number) => void;
}

const KIND_ICONS = { image: ImageIcon, video: Film, audio: Music } as const;

/** 75 → "1:15", 3725 → "1:02:05". */
export function formatDuration(seconds: number) {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function FileItem({
  item,
  targetLabel,
  stale,
  disabled,
  onRemove,
  onPreviewError,
  onDuration,
}: FileItemProps) {
  const t = useConverterMessages();
  const KindIcon = KIND_ICONS[item.kind];
  const done = item.status === "done" && !stale;
  const resultSize = item.result?.blob.size;
  const delta =
    done && resultSize !== undefined
      ? Math.round(((resultSize - item.file.size) / item.file.size) * 100)
      : null;
  const resultIsAudio = done && !!item.result?.blob.type.startsWith("audio/");
  const reportDuration = (e: React.SyntheticEvent<HTMLMediaElement>) =>
    onDuration?.(e.currentTarget.duration);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      data-testid="file-item"
      data-status={stale ? "stale" : item.status}
      data-kind={item.kind}
      data-engine={item.report?.engine}
      data-error-code={item.error?.code}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl border bg-background/60 p-2.5 pr-2 sm:gap-4 sm:p-3",
        item.status === "error" && "border-destructive/40 bg-destructive/5"
      )}
    >
      {/* Thumbnail */}
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted sm:h-16 sm:w-16">
        {item.previewState === "ready" && item.previewUrl ? (
          item.kind === "video" ? (
            <video
              src={`${item.previewUrl}#t=0.1`}
              muted
              playsInline
              preload="metadata"
              aria-hidden
              onError={onPreviewError}
              onLoadedMetadata={reportDuration}
              className="h-full w-full object-cover"
            />
          ) : item.kind === "audio" ? (
            <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-primary/15 to-primary/5 text-primary">
              <Music className="h-6 w-6" />
              {/* Reads the duration only; formats the browser can't decode
                  (WMA, some AIFF) simply show no duration. */}
              <audio
                src={item.previewUrl}
                preload="metadata"
                aria-hidden
                className="hidden"
                onLoadedMetadata={reportDuration}
              />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.previewUrl}
              alt=""
              onError={onPreviewError}
              className="h-full w-full object-cover"
            />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            {item.previewState === "loading" ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-label={t.loadingPreview} />
            ) : (
              <KindIcon className="h-6 w-6" />
            )}
          </div>
        )}
        {item.kind === "video" && item.previewState === "ready" && (
          <span className="absolute bottom-1 left-1 rounded bg-black/60 p-0.5 text-white">
            <Film className="h-3 w-3" />
          </span>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={item.file.name}>
          {item.file.name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          <span className="font-medium uppercase">{item.formatLabel}</span>
          <span>{formatBytes(item.file.size)}</span>
          {item.duration !== undefined && (
            <span className="tabular-nums" title={t.duration}>
              · {formatDuration(item.duration)}
            </span>
          )}
          <ArrowRight className="h-3 w-3" aria-label={t.to} />
          <span className="font-medium uppercase text-foreground">
            {targetLabel}
          </span>
          {done && resultSize !== undefined && (
            <>
              <span>{formatBytes(resultSize)}</span>
              {delta !== null && delta !== 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px font-medium",
                    delta < 0
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                  )}
                >
                  {delta > 0 ? "+" : ""}
                  {delta}%
                </span>
              )}
            </>
          )}
        </div>

        {item.status === "converting" && (
          <div className="mt-2 flex items-center gap-2">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/15"
              role="progressbar"
              aria-label={t.convertingFile(item.file.name)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={item.progress}
            >
              <div
                className={cn(
                  "h-full rounded-full bg-primary transition-[width] duration-300",
                  item.progress === 0 && "w-1/3 animate-indeterminate"
                )}
                style={item.progress ? { width: `${item.progress}%` } : undefined}
              />
            </div>
            <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">
              {item.progress}%
            </span>
          </div>
        )}
        {resultIsAudio && item.result && (
          <audio
            key={item.result.url}
            src={item.result.url}
            controls
            preload="metadata"
            aria-label={`Play ${item.result.name}`}
            className="mt-2 h-8 w-full max-w-xs"
          />
        )}
        {item.status === "error" && (
          <p
            className="mt-1 flex items-center gap-1 text-xs text-destructive"
            data-testid="file-error"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {item.error && t.errorText(item.error)}
          </p>
        )}
        {done && item.report?.light && (
          <p
            className="mt-1 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400"
            data-testid="file-light-mode"
          >
            <Feather className="h-3 w-3 shrink-0" />
            {t.lightMode(item.report.light)}
          </p>
        )}
        {stale && item.status !== "converting" && (
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <RefreshCw className="h-3 w-3 shrink-0" />
            {t.stale}
          </p>
        )}
      </div>

      {/* Status + actions */}
      <div className="flex shrink-0 items-center gap-1">
        {item.status === "queued" && !stale && (
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {t.queued}
          </span>
        )}
        {done && item.result && (
          <>
            <CheckCircle2
              className="hidden h-5 w-5 text-emerald-500 sm:block"
              aria-hidden
            />
            <Button
              size="icon"
              variant="ghost"
              className="h-9 w-9"
              onClick={() => triggerDownload(item.result!.url, item.result!.name)}
              data-testid="download-file"
              aria-label={t.downloadName(item.result.name)}
              title={t.download}
            >
              <Download />
            </Button>
          </>
        )}
        <Button
          size="icon"
          variant="ghost"
          className="h-9 w-9 text-muted-foreground hover:text-foreground"
          onClick={onRemove}
          data-testid="remove-file"
          disabled={disabled}
          aria-label={t.removeName(item.file.name)}
          title={t.remove}
        >
          <X />
        </Button>
      </div>
    </motion.li>
  );
}
