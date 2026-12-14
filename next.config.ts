import type { NextConfig } from "next";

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
  webpack: (config, { isServer }) => {
    config.experiments = {
      asyncWebAssembly: true,
      layers: true,
    };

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

export default nextConfig;
