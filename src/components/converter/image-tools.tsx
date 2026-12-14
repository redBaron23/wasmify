"use client";

import { useId, useState, type ReactNode } from "react";
// lucide 1.x names these by axis: the old FlipHorizontal2 (mirror across a
// vertical axis) is now CaretsToAxisDashedVertical, and vice versa.
import {
  CaretsToAxisDashedHorizontal,
  CaretsToAxisDashedVertical,
  ChevronDown,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import {
  CROP_PRESETS,
  CUSTOM,
  RESIZE_PRESETS,
  TARGET_SIZE_PRESETS_KB,
  activeToolCount,
  type ImageToolSettings,
} from "@/config/image-tools";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { useConverterMessages } from "@/i18n/client";

interface ToolProps {
  tools: ImageToolSettings;
  disabled: boolean;
  onChange: (update: Partial<ImageToolSettings>) => void;
}

const inputClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

function formatKb(kb: number) {
  return kb >= 1000 ? `${kb / 1000} MB` : `${kb} KB`;
}

/**
 * Quality slider or "compress to a file size" for formats that support it.
 * `qualityControl` is the existing slider, shown in quality mode.
 */
export function CompressControl({
  tools,
  disabled,
  onChange,
  qualityControl,
}: ToolProps & { qualityControl: ReactNode }) {
  const id = useId();
  const t = useConverterMessages().imageTools;
  const bySize = tools.compressMode === "size";
  return (
    <div className="space-y-3 rounded-xl border bg-background/60 p-3">
      <Tabs
        value={tools.compressMode}
        onValueChange={(v) => onChange({ compressMode: v as ImageToolSettings["compressMode"] })}
      >
        <TabsList className="grid h-8 w-full grid-cols-2" aria-label={t.compression}>
          <TabsTrigger value="quality" disabled={disabled} className="text-xs">
            {t.byQuality}
          </TabsTrigger>
          <TabsTrigger value="size" disabled={disabled} className="text-xs">
            {t.bySize}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {bySize ? (
        <div className="space-y-2">
          <Label htmlFor={`${id}-size`} className="text-sm">
            {t.maxFileSize}
          </Label>
          <div className="flex items-center gap-2">
            <input
              id={`${id}-size`}
              type="number"
              inputMode="numeric"
              min={5}
              step={10}
              value={tools.targetSizeKb || ""}
              disabled={disabled}
              onChange={(e) => onChange({ targetSizeKb: Number(e.target.value) || 0 })}
              className={inputClass}
            />
            <span className="text-sm text-muted-foreground">KB</span>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.sizePresets}>
            {TARGET_SIZE_PRESETS_KB.map((kb) => (
              <button
                key={kb}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ targetSizeKb: kb })}
                aria-pressed={tools.targetSizeKb === kb}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                  "hover:border-primary/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                  tools.targetSizeKb === kb && "border-primary bg-primary/10 text-primary"
                )}
              >
                {formatKb(kb)}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t.sizeHint}</p>
        </div>
      ) : (
        qualityControl
      )}
    </div>
  );
}

function ToolSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function IconToggle({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-9 flex-1 items-center justify-center rounded-md border bg-background transition-colors",
        "hover:border-primary/50 hover:bg-primary/3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        pressed && "border-primary bg-primary/10 text-primary"
      )}
    >
      {children}
    </button>
  );
}

/** Resize, crop, rotate/flip and metadata, applied to every image. */
export function ImageTools({ tools, disabled, onChange, lossy }: ToolProps & { lossy: boolean }) {
  const id = useId();
  const t = useConverterMessages().imageTools;
  const [open, setOpen] = useState(false);
  const active = activeToolCount({ ...tools, compressMode: "quality" }, lossy);
  const rotate = (delta: number) => onChange({ rotate: (((tools.rotate + delta) % 360) + 360) % 360 });

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        data-testid="image-tools-toggle"
        className="flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
        <span className="flex items-center gap-2">
          {t.more}
          {active > 0 && (
            <span className="rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold text-primary">
              {t.active(active)}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        <div className="space-y-4 pt-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-resize`} className="text-xs">
                {t.resize}
              </Label>
              <Select
                value={tools.resize}
                onValueChange={(resize) => onChange({ resize })}
                disabled={disabled}
              >
                <SelectTrigger
                  id={`${id}-resize`}
                  data-testid="resize-select"
                  className="bg-background"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RESIZE_PRESETS.map((p) => (
                    <SelectItem key={p.value} value={p.value} data-value={p.value}>
                      {t.resizePresets[p.value] ?? p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-crop`} className="text-xs">
                {t.crop}
              </Label>
              <Select
                value={tools.crop}
                onValueChange={(crop) => onChange({ crop })}
                disabled={disabled}
              >
                <SelectTrigger
                  id={`${id}-crop`}
                  data-testid="crop-select"
                  className="bg-background"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CROP_PRESETS.map((p) => (
                    <SelectItem key={p.value} value={p.value} data-value={p.value}>
                      {t.cropPresets[p.value] ?? p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {tools.resize === CUSTOM && (
            <div className="space-y-2 rounded-lg border bg-background/60 p-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor={`${id}-w`} className="text-xs">
                    {t.width}
                  </Label>
                  <input
                    id={`${id}-w`}
                    data-testid="resize-width"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    placeholder={t.auto}
                    value={tools.width}
                    disabled={disabled}
                    onChange={(e) => onChange({ width: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${id}-h`} className="text-xs">
                    {t.height}
                  </Label>
                  <input
                    id={`${id}-h`}
                    data-testid="resize-height"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    placeholder={t.auto}
                    value={tools.height}
                    disabled={disabled}
                    onChange={(e) => onChange({ height: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor={`${id}-aspect`} className="text-xs font-normal text-muted-foreground">
                  {t.keepAspect}
                </Label>
                <Switch
                  id={`${id}-aspect`}
                  checked={tools.keepAspect}
                  onCheckedChange={(keepAspect) => onChange({ keepAspect })}
                  disabled={disabled}
                />
              </div>
            </div>
          )}

          <ToolSection label={t.rotateFlip}>
            <div className="flex gap-2" role="group" aria-label={t.rotateFlip}>
              <IconToggle label={t.rotateLeft} disabled={disabled} onClick={() => rotate(-90)}>
                <RotateCcw className="h-4 w-4" />
              </IconToggle>
              <IconToggle label={t.rotateRight} disabled={disabled} onClick={() => rotate(90)}>
                <RotateCw className="h-4 w-4" />
              </IconToggle>
              <IconToggle
                label={t.flipH}
                pressed={tools.flipHorizontal}
                disabled={disabled}
                onClick={() => onChange({ flipHorizontal: !tools.flipHorizontal })}
              >
                <CaretsToAxisDashedVertical className="h-4 w-4" />
              </IconToggle>
              <IconToggle
                label={t.flipV}
                pressed={tools.flipVertical}
                disabled={disabled}
                onClick={() => onChange({ flipVertical: !tools.flipVertical })}
              >
                <CaretsToAxisDashedHorizontal className="h-4 w-4" />
              </IconToggle>
            </div>
            {tools.rotate !== 0 && (
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {t.rotated(tools.rotate)} ·{" "}
                <button
                  type="button"
                  className="underline underline-offset-2 hover:text-foreground"
                  onClick={() => onChange({ rotate: 0 })}
                  disabled={disabled}
                >
                  {t.reset}
                </button>
              </p>
            )}
          </ToolSection>

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor={`${id}-meta`} className="text-sm">
                {t.removeMetadata}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t.removeMetadataHint}
              </p>
            </div>
            <Switch
              id={`${id}-meta`}
              checked={tools.stripMetadata}
              onCheckedChange={(stripMetadata) => onChange({ stripMetadata })}
              disabled={disabled}
            />
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
