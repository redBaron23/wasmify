"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { toast } from "@/lib/toast";
import { useLocale } from "@/i18n/client";
import type { Locale } from "@/i18n/config";

const SW_URL = "/sw.js";
const UPDATE_TOAST_ID = "sw-update";

const MESSAGES: Record<
  Locale,
  { update: string; updateHint: string; reload: string; offline: string }
> = {
  en: {
    update: "A new version of Wasmify is available",
    updateHint: "Reload to get the latest improvements.",
    reload: "Reload",
    offline: "Offline · conversions still run on your device",
  },
  es: {
    update: "Hay una nueva versión de Wasmify",
    updateHint: "Recargá para obtener las últimas mejoras.",
    reload: "Recargar",
    offline: "Sin conexión · las conversiones siguen funcionando en tu dispositivo",
  },
};

/**
 * Registers the service worker (src/sw.ts → public/sw.js, production builds
 * only), offers "Reload to update" when a new version is waiting, shows an
 * offline indicator, and — when running as an installed app — warms the
 * ffmpeg.wasm cache so video conversion works offline too.
 *
 * Self-contained on purpose: the layout only has to render
 * <ServiceWorkerRegistration />.
 */
export function ServiceWorkerRegistration() {
  const offline = useOffline();
  const t = MESSAGES[useLocale()] ?? MESSAGES.en;

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    const sw = navigator.serviceWorker;
    const hadController = !!sw.controller;
    let reloading = false;
    let registration: ServiceWorkerRegistration | undefined;

    const promptUpdate = (worker: ServiceWorker) => {
      toast(t.update, {
        id: UPDATE_TOAST_ID,
        testId: "sw-update-toast",
        description: t.updateHint,
        duration: Infinity,
        action: {
          label: t.reload,
          onClick: () => worker.postMessage({ type: "SKIP_WAITING" }),
        },
      });
    };

    // The waiting worker took over after SKIP_WAITING: load the new version.
    // (Skipped on the very first install, where clientsClaim() also fires it.)
    const onControllerChange = () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    };
    sw.addEventListener("controllerchange", onControllerChange);

    const checkForUpdate = () => {
      if (document.visibilityState === "visible") {
        registration?.update().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", checkForUpdate);

    // Register after `load` so the worker (and its precache of every chunk and
    // both wasm modules) doesn't compete with the page's own first load.
    const register = () =>
      sw.register(SW_URL, { scope: "/" })
        .then((reg) => {
          registration = reg;
          if (reg.waiting && sw.controller) promptUpdate(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const worker = reg.installing;
            worker?.addEventListener("statechange", () => {
              if (worker.state === "installed" && sw.controller) {
                promptUpdate(worker);
              }
            });
          });
          if (isStandalone()) warmFFmpegCache();
        })
        .catch((error) =>
          console.warn("Service worker registration failed", error)
        );
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => {
      window.removeEventListener("load", register);
      sw.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", checkForUpdate);
    };
    // Registers once; the toast copy is read when an update shows up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="fixed bottom-4 left-4 z-60 flex items-center gap-2 rounded-full border bg-background/95 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-lg backdrop-blur-sm"
    >
      <WifiOff className="h-3.5 w-3.5" aria-hidden />
      {t.offline}
    </div>
  );
}

function useOffline(): boolean {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return offline;
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Installed app: fetch the ffmpeg files once the page is idle so the service
 * worker caches them (CacheFirst) and video conversion works offline.
 */
function warmFFmpegCache() {
  const base = process.env.NEXT_PUBLIC_FFMPEG_BASE_PATH;
  if (!base) return;
  const files = ["worker.js", "const.js", "errors.js", "ffmpeg-core.js", "ffmpeg-core.wasm"];
  const run = () =>
    navigator.serviceWorker.ready.then(() =>
      Promise.all(files.map((f) => fetch(`${base}/${f}`).catch(() => {})))
    );
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => void run(), { timeout: 10_000 });
  } else {
    setTimeout(run, 5_000);
  }
}
