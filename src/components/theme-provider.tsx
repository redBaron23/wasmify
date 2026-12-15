"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

// The OS "reduce motion" setting is honoured by globals.css (CSS animations)
// and by <MotionConfig> in the converter's files panel (the only place that
// uses the animation library; kept out of the first-load bundle).
export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
