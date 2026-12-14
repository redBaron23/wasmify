"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useConverterMessages } from "@/i18n/client";

export function Stepper({ current }: { current: number }) {
  const t = useConverterMessages();
  const STEPS = t.steps;
  return (
    <ol
      className="flex items-center gap-2 sm:gap-3 text-sm"
      aria-label={t.progress}
    >
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={label}
            className="flex items-center gap-2 sm:gap-3 min-w-0"
            aria-current={active ? "step" : undefined}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-300",
                done && "bg-primary text-primary-foreground",
                active &&
                  "bg-primary text-primary-foreground ring-4 ring-primary/15",
                !done && !active && "bg-muted text-muted-foreground"
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
              <span className="sr-only">{done ? t.completed : ""}</span>
            </span>
            <span
              className={cn(
                "truncate transition-colors",
                active ? "font-medium text-foreground" : "text-muted-foreground",
                !active && "hidden sm:inline"
              )}
            >
              {label}
            </span>
            {index < STEPS.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "h-px w-4 sm:w-8 shrink-0 transition-colors duration-300",
                  done ? "bg-primary" : "bg-border"
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
