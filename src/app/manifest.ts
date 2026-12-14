import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Wasmify — Image & Video Converter",
    short_name: "Wasmify",
    description:
      "Convert images and videos privately in your browser with WebAssembly. Works offline once installed.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    // Match the light theme (layout.tsx `viewport.themeColor`) so the splash
    // screen and title bar don't flash a different color.
    background_color: "#fcfcfd",
    theme_color: "#fcfcfd",
    categories: ["utilities", "productivity", "photo"],
    icons: [
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
