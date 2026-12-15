/// <reference lib="webworker" />
// Service worker, compiled by @serwist/next to public/sw.js (production only).
//
// - Precache: the app shell (Next.js static chunks, CSS, fonts, the Rust/wasm
//   image engine, the lazy SVG renderer and their worker, the Mediabunny chunk
//   behind the WebCodecs video engine), icons, the SVG
//   fonts (public/fonts), each locale's home page (/en, /es)
//   and public/offline.html.
// - ffmpeg.wasm (public/ffmpeg/<version>/, ~31 MB) is cached on first use —
//   the app prefetches it as soon as a video or audio file is added (only
//   downloading it when WebCodecs will do the video work) — with CacheFirst: the
//   folder is versioned, so a cached copy never goes stale.
// - Navigations are NetworkFirst (defaultCache) and fall back to the cached
//   page, then to /offline.html. Offline, "/" (normally a language redirect
//   done by src/proxy.ts) redirects to the browser language's home page.
// - A new version waits until the page asks it to take over (SKIP_WAITING),
//   so the UI can offer "Reload to update" instead of swapping mid-conversion.
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, CacheableResponsePlugin, Serwist } from "serwist";
import { negotiateLocale } from "@/i18n/config";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const FFMPEG_CACHE = "ffmpeg-wasm";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: false,
  clientsClaim: true,
  disableDevLogs: true,
  runtimeCaching: [
    {
      matcher: ({ url, sameOrigin }) =>
        sameOrigin && url.pathname.startsWith("/ffmpeg/"),
      handler: new CacheFirst({
        cacheName: FFMPEG_CACHE,
        plugins: [new CacheableResponsePlugin({ statuses: [200] })],
      }),
    },
    ...defaultCache,
  ],
});

// Offline fallback for pages that were never cached. (Serwist's `fallbacks`
// option is not used: it only attaches to strategies created by the same
// copy of `serwist`, and @serwist/next/worker's defaultCache may resolve to
// another one under pnpm.)
serwist.setCatchHandler(async ({ request }) => {
  if (request.mode === "navigate" || request.destination === "document") {
    if (new URL(request.url).pathname === "/") {
      const locale = negotiateLocale(self.navigator.languages.join(","));
      return Response.redirect(`/${locale}`, 302);
    }
    const fallback = await serwist.matchPrecache("/offline.html");
    if (fallback) return fallback;
  }
  return Response.error();
});

// Old ffmpeg versions are never requested again; drop them on activation.
self.addEventListener("activate", (event) => {
  const current = process.env.NEXT_PUBLIC_FFMPEG_BASE_PATH;
  if (!current) return;
  event.waitUntil(
    caches.open(FFMPEG_CACHE).then(async (cache) => {
      for (const request of await cache.keys()) {
        if (!new URL(request.url).pathname.startsWith(`${current}/`)) {
          await cache.delete(request);
        }
      }
    })
  );
});

serwist.addEventListeners();
