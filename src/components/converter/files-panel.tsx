"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig } from "motion/react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getOutputFormat } from "@/config/formats";
import { useConverterMessages } from "@/i18n/client";
import { FileItem } from "./file-item";
import { formatBytes } from "./download";
import type { useConversionQueue } from "./use-conversion-queue";

// The output settings (Radix select/slider/switch/radio) get their own chunk.
const FormatSettings = dynamic(
  () => import("./format-settings").then((mod) => mod.FormatSettings),
  {
    loading: () => (
      <div className="h-48 animate-pulse rounded-xl bg-muted/40" aria-hidden />
    ),
  }
);

export interface FilesPanelProps {
  queue: ReturnType<typeof useConversionQueue>;
  totalSize: number;
  onAddMore: () => void;
}

/**
 * The converter once files are added: file list + output settings. Loaded on
 * demand (see converter.tsx) so the animation library stays out of the
 * first-load bundle of every page.
 */
export function FilesPanel({ queue, totalSize, onAddMore }: FilesPanelProps) {
  const t = useConverterMessages();
  const { items, kinds, settings, isRunning } = queue;

  return (
    // Honour the OS "reduce motion" setting for every animation.
    <MotionConfig reducedMotion="user">
      <div className="grid animate-in fade-in duration-150 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* File list */}
        <div className="min-w-0 p-4 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {t.fileCount(items.length)}
              </span>{" "}
              · {formatBytes(totalSize)}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={onAddMore}
              data-testid="add-more"
              disabled={isRunning}
            >
              <Plus />
              {t.addMore}
            </Button>
          </div>
          <ul className="space-y-2" aria-label={t.filesToConvert}>
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <FileItem
                  key={item.id}
                  item={item}
                  targetLabel={
                    getOutputFormat(settings[item.kind].format, item.kind)
                      ?.label ?? settings[item.kind].format
                  }
                  stale={queue.isStale(item)}
                  disabled={isRunning}
                  onRemove={() => queue.removeItem(item.id)}
                  onPreviewError={() => queue.markPreviewFailed(item.id)}
                  onDuration={(d) => queue.setDuration(item.id, d)}
                />
              ))}
            </AnimatePresence>
          </ul>
          <p className="mt-4 hidden text-center text-xs text-muted-foreground sm:block">
            {t.tipDrop}{" "}
            <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">
              Ctrl
            </kbd>{" "}
            +{" "}
            <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">
              V
            </kbd>
          </p>
        </div>

        {/* Settings */}
        <aside
          className="space-y-6 border-t p-4 sm:p-6 lg:border-l lg:border-t-0 lg:bg-muted/30"
          aria-label={t.outputSettings}
        >
          {kinds.map((kind) => (
            <FormatSettings
              key={kind}
              kind={kind}
              count={items.filter((i) => i.kind === kind).length}
              inputIds={queue.inputIds[kind]}
              settings={settings[kind]}
              disabled={isRunning}
              onChange={(update) => queue.updateSettings(kind, update)}
            />
          ))}
        </aside>
      </div>
    </MotionConfig>
  );
}
