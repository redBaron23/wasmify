"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useDropzone, type FileRejection } from "react-dropzone";
import { toast } from "@/lib/toast";
import {
  ArrowRight,
  Download,
  Film,
  ImageIcon,
  Loader2,
  Lock,
  Music,
  Plus,
  RotateCcw,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatList,
  getDropzoneAccept,
  getInputFormats,
} from "@/config/formats";
import { cn } from "@/lib/utils";
import { useConverterMessages } from "@/i18n/client";
import { Stepper } from "./stepper";
import { downloadAll } from "./download";
import { useConversionQueue, type ConverterPreset } from "./use-conversion-queue";

const ACCEPT = getDropzoneAccept();

// Everything shown once files are added (file list, output settings and the
// animation library they use) lives in its own chunk, so the first load of
// every page only carries the empty dropzone. It is fetched on the first sign
// of intent (pointer, focus or drag over the converter), before the file
// picker even opens, and otherwise when files are added.
const loadFilesPanel = () =>
  import("./files-panel").then((mod) => mod.FilesPanel);
const FilesPanel = dynamic(loadFilesPanel, {
  loading: () => (
    <div className="p-4 sm:p-6" aria-hidden>
      <div className="h-48 animate-pulse rounded-xl bg-muted/40" />
    </div>
  ),
});
const prefetchFilesPanel = () => void loadFilesPanel();

export interface ConverterProps {
  /**
   * Pre-selects an output (e.g. landing pages such as /en/png-to-jpg). Any
   * supported file can still be added and the format can still be changed.
   */
  preset?: ConverterPreset;
}

export function Converter({ preset }: ConverterProps = {}) {
  const t = useConverterMessages();
  const queue = useConversionQueue(preset);
  const { items, pending, completed, isRunning, addFiles } = queue;
  const [isZipping, setIsZipping] = useState(false);

  const handleFiles = useCallback(
    (files: File[], rejections: FileRejection[] = []) => {
      const rejected = [...addFiles(files), ...rejections.map((r) => r.file)];
      if (rejected.length) {
        toast.error(
          rejected.length === 1
            ? t.rejectedOne(rejected[0].name)
            : t.rejectedMany(rejected.length),
          {
            description: t.rejectedHint(
              formatList(getInputFormats("image")),
              formatList(getInputFormats("video")),
              formatList(getInputFormats("audio"))
            ),
          }
        );
      }
    },
    [addFiles, t]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: handleFiles,
    accept: ACCEPT,
    multiple: true,
    noClick: true,
    noKeyboard: true,
    disabled: isRunning,
  });

  // Paste images straight from the clipboard.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length && !isRunning) {
        event.preventDefault();
        handleFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFiles, isRunning]);

  const hasFiles = items.length > 0;
  const allDone = hasFiles && pending.length === 0;
  const step = !hasFiles ? 0 : allDone ? 2 : 1;
  const totalSize = useMemo(
    () => items.reduce((sum, i) => sum + i.file.size, 0),
    [items]
  );
  const currentIndex =
    items.filter((i) => i.status === "done" || i.status === "error").length;
  const convertingIndex = items.findIndex((i) => i.status === "converting");
  const failedCount = items.filter((i) => i.status === "error").length;

  const handleConvert = async () => {
    const { done, failed } = await queue.convertAll();
    if (failed && done) {
      toast.warning(t.partial(done, failed), {
        description: t.partialHint,
      });
    } else if (failed) {
      toast.error(t.failed(failed), { description: t.failedHint });
    } else if (done) {
      toast.success(t.ready(done), { description: t.readyHint(done) });
    }
  };

  const handleDownloadAll = async () => {
    setIsZipping(true);
    try {
      await downloadAll(completed);
    } catch (error) {
      console.error(error);
      toast.error(t.zipError, { description: t.zipErrorHint });
    } finally {
      setIsZipping(false);
    }
  };

  const statusMessage = isRunning
    ? t.statusConverting(Math.min(currentIndex + 1, items.length), items.length)
    : allDone
    ? t.statusReady(completed.length)
    : hasFiles
    ? t.statusAdded(items.length)
    : "";

  return (
    <div
      {...getRootProps({
        className: cn(
          "relative scroll-mt-20 rounded-3xl border bg-card/80 shadow-xl shadow-primary/4 backdrop-blur-xl outline-hidden transition-shadow",
          "dark:shadow-black/30",
          isDragActive && "ring-2 ring-primary ring-offset-4 ring-offset-background"
        ),
        "aria-label": t.region,
        role: "region",
        onPointerEnter: prefetchFilesPanel,
        onPointerDown: prefetchFilesPanel,
        onFocus: prefetchFilesPanel,
        onDragEnter: prefetchFilesPanel,
      })}
      id="converter"
      data-testid="converter"
    >
      <input {...getInputProps({ "aria-label": t.chooseFiles })} />
      <p className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </p>

      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b px-4 py-3.5 sm:px-6">
        <Stepper current={step} />
        {hasFiles && (
          <Button
            variant="ghost"
            size="sm"
            onClick={queue.clear}
            data-testid="start-over"
            disabled={isRunning}
            className="shrink-0 text-muted-foreground"
          >
            <RotateCcw />
            <span className="hidden sm:inline">{t.startOver}</span>
            <span className="sr-only sm:hidden">{t.startOver}</span>
          </Button>
        )}
      </div>

      {!hasFiles ? (
        <div className="p-3 animate-in fade-in duration-150 sm:p-4">
          <EmptyDropzone
            onBrowse={open}
            isDragActive={isDragActive}
            fromLabel={preset?.fromLabel}
          />
        </div>
      ) : (
        <FilesPanel queue={queue} totalSize={totalSize} onAddMore={open} />
      )}

      {/* Action bar */}
      {hasFiles && (
        <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 rounded-b-3xl border-t bg-card/95 p-3 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          <p className="hidden text-sm text-muted-foreground sm:block">
            <Lock className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px" />
            {t.neverLeave}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {completed.length > 0 && !allDone && (
              <Button
                variant="outline"
                size="lg"
                onClick={handleDownloadAll}
                data-testid="download-ready"
                disabled={isZipping || isRunning}
                className="h-11 px-5"
              >
                <Download />
                {t.downloadReady(completed.length)}
              </Button>
            )}
            {allDone ? (
              <Button
                size="lg"
                onClick={handleDownloadAll}
                data-testid="download-all"
                disabled={isZipping}
                className="h-11 px-6 text-[15px] shadow-lg shadow-primary/25"
              >
                {isZipping ? <Loader2 className="animate-spin" /> : <Download />}
                {completed.length === 1
                  ? t.downloadFile
                  : t.downloadAll(completed.length)}
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={handleConvert}
                data-testid="convert-button"
                disabled={
                  isRunning ||
                  items.some((i) => i.previewState === "loading")
                }
                className="h-11 px-6 text-[15px] shadow-lg shadow-primary/25"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="animate-spin" />
                    {convertingIndex === -1
                      ? t.convertingShort
                      : t.converting(Math.min(currentIndex + 1, items.length), items.length)}
                  </>
                ) : (
                  <>
                    {t.convert(
                      pending.length,
                      failedCount > 0 && pending.length === failedCount
                    )}
                    <ArrowRight />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Drag overlay */}
      {isDragActive && hasFiles && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-primary/10 backdrop-blur-xs animate-in fade-in">
          <div className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-lg">
            <Plus className="h-4 w-4" />
            {t.dropToAdd}
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyDropzone({
  onBrowse,
  isDragActive,
  fromLabel,
}: {
  onBrowse: () => void;
  isDragActive: boolean;
  /** Input format a landing page is about, e.g. "PNG". */
  fromLabel?: string;
}) {
  const t = useConverterMessages();
  return (
    <button
      type="button"
      onClick={onBrowse}
      data-testid="dropzone"
      className={cn(
        "group relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 sm:py-16",
        "border-muted-foreground/20 bg-linear-to-b from-primary/3 to-transparent",
        "hover:border-primary/60 hover:from-primary/6",
        "focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-primary/20",
        isDragActive && "scale-[0.99] border-primary from-primary/10"
      )}
    >
      <span
        className={cn(
          "flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          isDragActive ? "-translate-y-1.5 scale-108" : "group-hover:-translate-y-0.5"
        )}
      >
        <Upload className="h-7 w-7" />
      </span>
      <span className="mt-6 text-lg font-semibold tracking-tight sm:text-xl">
        {isDragActive
          ? t.dropHere
          : fromLabel
          ? t.dropFormat(fromLabel)
          : t.dropAny}
      </span>
      <span className="mt-1.5 text-sm text-muted-foreground">
        {t.orBrowse}{" "}
        <span className="font-medium text-primary underline-offset-4 group-hover:underline">
          {t.browse}
        </span>{" "}
        {t.addMany}
      </span>
      <span className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ImageIcon className="h-3.5 w-3.5" />
          {formatList(getInputFormats("image"))}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Film className="h-3.5 w-3.5" />
          {formatList(getInputFormats("video"))}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Music className="h-3.5 w-3.5" />
          {formatList(getInputFormats("audio"))}
        </span>
      </span>
    </button>
  );
}
