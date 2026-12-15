"use client";

import dynamic from "next/dynamic";

// Toasts only appear after user actions (or a service worker update), so the
// toaster is rendered client-side, after hydration, from its own chunk.
export const Toaster = dynamic(
  () => import("./sonner").then((mod) => mod.Toaster),
  { ssr: false }
);
