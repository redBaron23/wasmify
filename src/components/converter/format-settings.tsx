"use client";

import { useId, useState } from "react";
import { Check, ChevronDown, Film, ImageIcon } from "lucide-react";
import {
  MEDIA_KINDS,
  MediaKind,
  VIDEO_FRAME_RATES,
  VIDEO_RESOLUTIONS,
  getOutputFormats,
} from "@/config/formats";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
import { supportsTargetSize, type ImageToolSettings } from "@/config/image-tools";
import { CompressControl, ImageTools } from "./image-tools";
import type { KindSettings } from "./use-conversion-queue";

interface FormatSettingsProps {
  kind: MediaKind;
  count: number;
  /** Input format ids in this group; some outputs depend on them. */
  inputIds: string[];
  settings: KindSettings;
  disabled: boolean;
  onChange: (update: Partial<KindSettings>) => void;
}

function qualityHint(q: number) {
  if (q >= 90) return "Best quality · larger files";
  if (q >= 70) return "Balanced quality and size";
  if (q >= 50) return "Smaller files · some quality loss";
  return "Smallest files · visible quality loss";
}

export function FormatSettings({
  kind,
  count,
  inputIds,
  settings,
  disabled,
  onChange,
}: FormatSettingsProps) {
  const id = useId();
  const formats = getOutputFormats(kind, inputIds);
  const selected = formats.find((f) => f.id === settings.format);
  const isVideoEngine = selected?.engine === "video";
  const isImageEngine = kind === "image" && !isVideoEngine;
  const updateTools = (update: Partial<ImageToolSettings>) =>
    onChange({ tools: { ...settings.tools, ...update } });
  const KindIcon = kind === "video" ? Film : ImageIcon;
  const [quality, setQuality] = useState(settings.quality);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const qualityControl = (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label htmlFor={`${id}-quality`} className="text-sm">
          Quality
        </Label>
        <span className="text-sm font-medium tabular-nums">{quality}%</span>
      </div>
      <Slider
        id={`${id}-quality`}
        value={[quality]}
        min={10}
        max={100}
        step={5}
        disabled={disabled}
        onValueChange={([v]) => setQuality(v)}
        onValueCommit={([v]) => onChange({ quality: v })}
        aria-label="Quality"
      />
      <p className="text-xs text-muted-foreground">{qualityHint(quality)}</p>
    </div>
  );

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-4">
      <h3
        id={`${id}-title`}
        className="flex items-center gap-2 text-sm font-medium"
      >
        <KindIcon className="h-4 w-4 text-muted-foreground" />
        Convert {count} {count === 1 ? MEDIA_KINDS[kind].label.toLowerCase() : MEDIA_KINDS[kind].plural.toLowerCase()} to
      </h3>

      <RadioGroup
        value={settings.format}
        onValueChange={(format) => onChange({ format })}
        disabled={disabled}
        aria-labelledby={`${id}-title`}
        className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-2"
      >
        {formats.map((format) => {
          const checked = format.id === settings.format;
          return (
            <RadioGroupItem
              key={format.id}
              value={format.id}
              aria-label={`${format.label} — ${format.description}`}
              className={cn(
                "relative flex flex-col items-start rounded-xl border bg-background p-3 text-left outline-none transition-all",
                "hover:border-primary/50 hover:bg-primary/[0.03]",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "disabled:cursor-not-allowed disabled:opacity-60",
                checked &&
                  "border-primary bg-primary/[0.06] shadow-sm shadow-primary/10 ring-1 ring-primary"
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold tracking-tight">
                  {format.label}
                </span>
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
                    checked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40"
                  )}
                  aria-hidden
                >
                  {checked && <Check className="h-2.5 w-2.5" strokeWidth={4} />}
                </span>
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                {format.description}
              </span>
              {format.recommended && (
                <span className="mt-2 rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-primary">
                  Recommended
                </span>
              )}
            </RadioGroupItem>
          );
        })}
      </RadioGroup>

      {isImageEngine && supportsTargetSize(settings.format) ? (
        <CompressControl
          tools={settings.tools}
          disabled={disabled}
          onChange={updateTools}
          qualityControl={qualityControl}
        />
      ) : (
        selected?.supportsQuality && (
          <div className="rounded-xl border bg-background/60 p-3">
            {qualityControl}
          </div>
        )
      )}

      {isImageEngine && (
        <ImageTools
          tools={settings.tools}
          disabled={disabled}
          onChange={updateTools}
          lossy={supportsTargetSize(settings.format)}
        />
      )}

      {isVideoEngine && (
        <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Advanced video options
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                advancedOpen && "rotate-180"
              )}
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
            <div className="space-y-4 pt-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-res`} className="text-xs">
                    Resolution
                  </Label>
                  <Select
                    value={settings.resolution}
                    onValueChange={(resolution) => onChange({ resolution })}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`${id}-res`} className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VIDEO_RESOLUTIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-fps`} className="text-xs">
                    Frame rate
                  </Label>
                  <Select
                    value={settings.fps}
                    onValueChange={(fps) => onChange({ fps })}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`${id}-fps`} className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VIDEO_FRAME_RATES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor={`${id}-audio`} className="text-sm">
                    Keep audio
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Turn off to remove the sound track
                  </p>
                </div>
                <Switch
                  id={`${id}-audio`}
                  checked={settings.preserveAudio}
                  onCheckedChange={(preserveAudio) => onChange({ preserveAudio })}
                  disabled={disabled}
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </section>
  );
}
