"use client";

import { useId, useState } from "react";
import { Check, ChevronDown, Film, ImageIcon, Music } from "lucide-react";
import {
  AUDIO_BITRATES,
  AUDIO_CHANNELS,
  AUDIO_SAMPLE_RATES,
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
import { useConverterMessages } from "@/i18n/client";
import { CompressControl, ImageTools } from "./image-tools";
import { parseTime, type KindSettings } from "./use-conversion-queue";

const KIND_ICONS = { image: ImageIcon, video: Film, audio: Music } as const;

interface FormatSettingsProps {
  kind: MediaKind;
  count: number;
  /** Input format ids in this group; some outputs depend on them. */
  inputIds: string[];
  settings: KindSettings;
  disabled: boolean;
  onChange: (update: Partial<KindSettings>) => void;
}

export function FormatSettings({
  kind,
  count,
  inputIds,
  settings,
  disabled,
  onChange,
}: FormatSettingsProps) {
  const t = useConverterMessages();
  const kindName = t.kinds[kind] ?? {
    singular: MEDIA_KINDS[kind].label.toLowerCase(),
    plural: MEDIA_KINDS[kind].plural.toLowerCase(),
  };
  const id = useId();
  const formats = getOutputFormats(kind, inputIds);
  const selected = formats.find((f) => f.id === settings.format);
  const isVideoEngine = selected?.engine === "video";
  const isAudioEngine = selected?.engine === "audio";
  const isImageEngine = kind === "image" && !isVideoEngine && !isAudioEngine;
  const updateTools = (update: Partial<ImageToolSettings>) =>
    onChange({ tools: { ...settings.tools, ...update } });
  const KindIcon = KIND_ICONS[kind];
  const [quality, setQuality] = useState(settings.quality);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const qualityControl = (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label htmlFor={`${id}-quality`} className="text-sm">
          {t.quality}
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
        aria-label={t.quality}
      />
      <p className="text-xs text-muted-foreground">{t.qualityHint(quality)}</p>
    </div>
  );

  return (
    <section
      aria-labelledby={`${id}-title`}
      data-testid={`format-settings-${kind}`}
      className="space-y-4"
    >
      <h3
        id={`${id}-title`}
        className="flex items-center gap-2 text-sm font-medium"
      >
        <KindIcon className="h-4 w-4 text-muted-foreground" />
        {t.convertTo(count, kindName.singular, kindName.plural)}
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
          const description =
            t.formatDescriptions[`${kind}:${format.id}`] ?? format.description;
          return (
            <RadioGroupItem
              key={format.id}
              value={format.id}
              aria-label={`${format.label} — ${description}`}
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
                {description}
              </span>
              {format.recommended && (
                <span className="mt-2 rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-primary">
                  {t.recommended}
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
            {t.advancedVideo}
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
                    {t.resolution}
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
                          {t.optionLabels[r.label] ?? r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-fps`} className="text-xs">
                    {t.frameRate}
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
                          {t.optionLabels[r.label] ?? r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor={`${id}-audio`} className="text-sm">
                    {t.keepAudio}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {t.keepAudioHint}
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
      {isAudioEngine && (
        <AudioOptions
          id={id}
          supportsBitrate={!!selected?.supportsBitrate}
          settings={settings}
          disabled={disabled}
          onChange={onChange}
        />
      )}
    </section>
  );
}

interface AudioOptionsProps {
  id: string;
  supportsBitrate: boolean;
  settings: KindSettings;
  disabled: boolean;
  onChange: (update: Partial<KindSettings>) => void;
}

function OptionSelect({
  id,
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const t = useConverterMessages();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="bg-background" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {t.optionLabels[o.label] ?? o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const timeInputClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm tabular-nums shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

function AudioOptions({
  id,
  supportsBitrate,
  settings,
  disabled,
  onChange,
}: AudioOptionsProps) {
  const t = useConverterMessages();
  const [open, setOpen] = useState(false);
  // Trim fields are committed on blur/Enter so typing doesn't mark results stale.
  const [start, setStart] = useState(settings.trimStart);
  const [end, setEnd] = useState(settings.trimEnd);
  const startValue = parseTime(start);
  const endValue = parseTime(end);
  const trimError =
    Number.isNaN(startValue) || Number.isNaN(endValue)
      ? t.trimFormatError
      : startValue !== undefined && endValue !== undefined && endValue <= startValue
      ? t.trimOrderError
      : null;

  return (
    <div className="space-y-3">
      {supportsBitrate && (
        <div className="rounded-xl border bg-background/60 p-3">
          <OptionSelect
            id={`${id}-bitrate`}
            label={t.bitrate}
            value={settings.bitrate}
            options={AUDIO_BITRATES}
            disabled={disabled}
            onChange={(bitrate) => onChange({ bitrate })}
          />
        </div>
      )}
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {t.audioOptions}
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
          <div className="space-y-4 pt-3">
            <div className="grid grid-cols-2 gap-3">
              <OptionSelect
                id={`${id}-rate`}
                label={t.sampleRate}
                value={settings.sampleRate}
                options={AUDIO_SAMPLE_RATES}
                disabled={disabled}
                onChange={(sampleRate) => onChange({ sampleRate })}
              />
              <OptionSelect
                id={`${id}-channels`}
                label={t.channels}
                value={settings.channels}
                options={AUDIO_CHANNELS}
                disabled={disabled}
                onChange={(channels) => onChange({ channels })}
              />
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-medium">{t.trim}</legend>
              <div className="grid grid-cols-2 gap-3">
                <input
                  id={`${id}-start`}
                  aria-label={t.trimStart}
                  inputMode="decimal"
                  placeholder={t.trimStartPlaceholder}
                  value={start}
                  disabled={disabled}
                  aria-invalid={!!trimError}
                  onChange={(e) => setStart(e.target.value)}
                  onBlur={() => onChange({ trimStart: start.trim() })}
                  onKeyDown={(e) => e.key === "Enter" && onChange({ trimStart: start.trim() })}
                  className={timeInputClass}
                />
                <input
                  id={`${id}-end`}
                  aria-label={t.trimEnd}
                  inputMode="decimal"
                  placeholder={t.trimEndPlaceholder}
                  value={end}
                  disabled={disabled}
                  aria-invalid={!!trimError}
                  onChange={(e) => setEnd(e.target.value)}
                  onBlur={() => onChange({ trimEnd: end.trim() })}
                  onKeyDown={(e) => e.key === "Enter" && onChange({ trimEnd: end.trim() })}
                  className={timeInputClass}
                />
              </div>
              <p
                className={cn(
                  "text-xs",
                  trimError ? "text-destructive" : "text-muted-foreground"
                )}
              >
                {trimError ?? t.trimHint}
              </p>
            </fieldset>
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor={`${id}-normalize`} className="text-sm">
                  {t.normalize}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t.normalizeHint}
                </p>
              </div>
              <Switch
                id={`${id}-normalize`}
                checked={settings.normalize}
                onCheckedChange={(normalize) => onChange({ normalize })}
                disabled={disabled}
              />
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
