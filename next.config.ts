import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import withBundleAnalyzer from "@next/bundle-analyzer";
import { FFMPEG_BASE_PATH } from "./scripts/ffmpeg-version.mjs";
import { LOCALES } from "./src/i18n/config";

const IMMUTABLE = "public, max-age=31536000, immutable";

// PWA: src/sw.ts is compiled to public/sw.js at build time (webpack only).
// The precache manifest holds the app shell (every /_next/static chunk,
// including both Rust/wasm modules) plus icons, fonts and the offline page; the
// ~31 MB ffmpeg core is cached at runtime instead (see src/sw.ts).
const revisionOf = (file: string) =>
  createHash("md5").update(readFileSync(file)).digest("hex");

// Public files to precache: icons, the SVG fonts and the offline fallback
// page (never the ffmpeg folder). Listed by hand because `additionalPrecacheEntries`
// replaces Serwist's `globPublicPatterns`.
const publicDir = join(process.cwd(), "public");
const publicPrecache = [
  ...readdirSync(publicDir).filter(
    (f) => /\.(png|ico|svg)$/.test(f) || f === "offline.html"
  ),
  // Fonts for SVG <text>, fetched by the image worker (src/workers).
  ...readdirSync(join(publicDir, "fonts"))
    .filter((f) => f.endsWith(".ttf"))
    .map((f) => `fonts/${f}`),
].map((f) => ({ url: `/${f}`, revision: revisionOf(join(publicDir, f)) }));

const withSerwist = withSerwistInit({
  swSrc: "src/sw.ts",
  swDest: "public/sw.js",
  // Registered by src/components/pwa/service-worker-registration.tsx, which
  // also drives the "update available" prompt.
  register: false,
  reloadOnOnline: false,
  disable: process.env.NODE_ENV === "development",
  additionalPrecacheEntries: [
    ...publicPrecache,
    // The prerendered home page of each locale ("/" itself is a redirect,
    // handled offline in src/sw.ts); revisioned per deploy.
    ...LOCALES.map((locale) => ({
      url: `/${locale}`,
      revision: process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36),
    })),
  ],
  // The Rust/wasm engine (~3.4 MB) and the SVG renderer (~2.4 MB) are
  // precached; keep room for them to grow.
  maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
});

// Next.js 16 uses Turbopack by default, but this app stays on webpack
// (`next dev --webpack` / `next build --webpack`): Turbopack cannot bundle
// @ffmpeg/ffmpeg 0.12.x, whose worker is created with a dynamic
// `new URL(classWorkerURL, import.meta.url)` that Turbopack fails to resolve.
const nextConfig: NextConfig = {
  experimental: {
    // The root layout lives under app/[lang], so unmatched URLs need a
    // standalone 404 document (app/global-not-found.tsx).
    globalNotFound: true,
  },

  env: {
    // Versioned folder under public/ffmpeg (scripts/copy-ffmpeg-assets.mjs).
    NEXT_PUBLIC_FFMPEG_BASE_PATH: FFMPEG_BASE_PATH,
  },

  async headers() {
    return [
      {
        // Versioned path: safe to cache forever.
        source: "/ffmpeg/:path*",
        headers: [{ key: "Cache-Control", value: IMMUTABLE }],
      },
      {
        // The service worker must always be revalidated so updates are seen.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },

  webpack: (config, { isServer }) => {
    config.experiments = {
      asyncWebAssembly: true,
      layers: true,
    };

    // Emitted under /_next/static (content-hashed), which Next.js already
    // serves with `Cache-Control: public, max-age=31536000, immutable`.
    config.module.rules.push({
      test: /\.wasm$/,
      type: "asset/resource",
      generator: {
        filename: "static/wasm/[hash][ext]",
      },
    });

    // Necesario para manejar las URLs en desarrollo
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        url: false,
      };
    }

    return config;
  },
};

// `ANALYZE=true pnpm build` writes bundle reports to .next/analyze/.
export default withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
  openAnalyzer: false,
})(withSerwist(nextConfig));
