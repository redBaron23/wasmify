import type { toast as sonnerToast } from "sonner";

// Thin wrapper that imports sonner on first use, keeping it out of the
// first-load bundle. Toasts created before <Toaster> mounts are replayed by
// sonner when it subscribes, so nothing is lost.
type Toast = typeof sonnerToast;
const load = () => import("sonner").then((mod) => mod.toast);

export const toast = Object.assign(
  (...args: Parameters<Toast>) => void load().then((t) => t(...args)),
  {
    success: (...args: Parameters<Toast["success"]>) =>
      void load().then((t) => t.success(...args)),
    error: (...args: Parameters<Toast["error"]>) =>
      void load().then((t) => t.error(...args)),
    warning: (...args: Parameters<Toast["warning"]>) =>
      void load().then((t) => t.warning(...args)),
  }
);
