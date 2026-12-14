# Wasmify - WebAssembly Image & Video Processing

A modern web application that leverages WebAssembly for high-performance image and video processing, built with Next.js 16, Rust, and ffmpeg.wasm.

## Features

- Browser-based image conversion using Rust/WebAssembly
  - Input: JPG/JPEG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO, SVG (rasterized), HEIC/HEIF
  - Output: JPG, PNG, WebP, AVIF, GIF, BMP, TIFF, ICO
  - Image tools: compress (quality or target file size), resize (presets,
    custom size, keep aspect ratio), crop to an aspect ratio, rotate/flip,
    and remove EXIF metadata. EXIF orientation is always respected.
- Browser-based video conversion via ffmpeg.wasm (single-threaded core, no
  special COOP/COEP headers needed), with control over resolution, frame
  rate, quality, and audio
  - Input: MP4, WebM, MOV, AVI, MKV, animated GIF
  - Output: MP4 (H.264/AAC), WebM (VP8/Opus), MOV, animated GIF, MP3 (audio only)
- Batch conversion: drop, browse or paste multiple files, per-file progress,
  and "Download all" as a .zip
- Clear 3-step flow (add files → choose format → download), responsive and
  mobile-first, with dark/light themes and keyboard/screen-reader support
- Nothing is uploaded — everything runs on your device

## Adding a format

Every format lives in [`src/config/formats.ts`](src/config/formats.ts).
Add an entry to `INPUT_FORMATS` (accepted files) and/or `OUTPUT_FORMATS`
(conversion targets, with the `engine` that produces it) and the dropzone,
format picker, validation, "Supported formats" section and the engines
(through the `src/lib/formats.ts` adapter) pick it up automatically. Set
`supportsQuality: true` when the converter honours the quality setting.

## SEO, i18n & AI discoverability

- Every page lives under a locale: `/en/...` and `/es/...` (`src/app/[lang]`).
  `src/proxy.ts` redirects unprefixed URLs using the `NEXT_LOCALE` cookie
  (set by the language switcher) or `Accept-Language`. Site copy is in
  `src/i18n/dictionaries.ts`; converter UI strings in
  `src/i18n/converter-messages.ts`.
- Conversion landing pages (`/en/png-to-jpg`, `/es/png-a-jpg`, …) are generated
  statically from `src/config/formats.ts`: adding a format there creates its
  pages, sitemap entries and `llms.txt` lines automatically. Add an entry to
  `src/content/format-facts.ts` (EN + ES) so the pages get format-specific copy.
- `sitemap.xml`, `robots.txt` (AI crawlers allowed), `llms.txt`,
  `llms-full.txt`, per-page Open Graph images and JSON-LD are generated too.
- Set `NEXT_PUBLIC_SITE_URL` to the production origin (falls back to
  `VERCEL_PROJECT_PRODUCTION_URL`, then `https://wasmify.vercel.app`).

## Tech Stack

- Next.js 16 (App Router, webpack build) and React 19
- Rust (WebAssembly) for every image step, run in a Web Worker — see
  [`rust/README.md`](rust/README.md): `image` crate, libwebp, rav1e (AVIF),
  `heic-decoder` (pure-Rust HEIC) and resvg (SVG, lazily loaded)
- ffmpeg.wasm for video conversion — the worker and core are copied to
  `public/ffmpeg/<version>` by `scripts/copy-ffmpeg-assets.mjs` (runs on `postinstall`,
  `dev` and `build`)
- shadcn/ui components
- Tailwind CSS 4 (CSS-first config in `src/app/globals.css`, no `tailwind.config`)
- TypeScript
- Motion (`motion/react`) for animations

## Prerequisites

Make sure you have the following installed:

- Node.js 26 LTS (see `.nvmrc`)
- pnpm 12 (pinned in `packageManager`; `corepack enable` picks it up)
- Rust (with the `wasm32-unknown-unknown` target), wasm-pack and an LLVM
  `clang` with the WebAssembly target (libwebp is C; see
  [`rust/wasm-libc`](rust/wasm-libc/README.md)). Only needed to rebuild the
  committed `.wasm` files in `src/wasm/`.

## Getting Started

1. Clone the repository:

```bash
git clone <repository-url>
cd wasmify
```

2. Install dependencies

```bash
pnpm install
```

3. Build the WebAssembly module and start the development server:

```bash
pnpm dev
```

This will:

- Build the Rust code to WebAssembly
- Start the Next.js development server

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## Development Scripts

- `pnpm dev` - Build WebAssembly and start development server
- `pnpm wasm-build` - Build the WebAssembly modules only (`src/wasm/`,
  optimized with `wasm-opt` from the `binaryen` npm package)
- `pnpm vercel-build` - Build for production deployment
- `pnpm lint` / `pnpm typecheck` - ESLint and `tsc --noEmit`
- `pnpm test` - Unit tests (Vitest, `src/**/*.test.ts(x)`)
- `pnpm test:rust` - Rust unit tests (`cargo test` in `rust/`)
- `pnpm test:e2e` - Playwright E2E tests (`e2e/`) against a production
  build: run `pnpm build` first (and `pnpm exec playwright install chromium`
  once). Set `E2E_BASE_URL` to test a running deployment instead.

## Testing & CI

- **Unit**: Vitest covers the format registry, file detection, engine
  routing (`src/lib/convert.ts`), downloads/.zip naming and the service
  worker registration. `cargo test --workspace` covers the Rust pipeline
  (`rust/src/tests.rs` end to end, plus module tests).
- **E2E**: Playwright converts the small fixtures in `e2e/fixtures` (JPG→PNG,
  PNG→WebP, HEIC→JPG, SVG→PNG, MP4→WebM, MP4→MP3/M4A, WAV→MP3), the
  resize/crop tools, landing pages and locale redirects, sitemap/robots/
  llms.txt, checks single and .zip
  downloads, themes, a phone viewport, lazy loading of the engines and
  offline use. Tests select elements by `data-testid` and ARIA roles, never
  by copy or route, so translations and layout changes don't break them.
- **CI** (`.github/workflows/ci.yml`): lint, typecheck, Vitest; `cargo fmt`,
  `clippy` (native and wasm32) and `cargo test`; `pnpm wasm-build` with
  clang for libwebp (fails if the committed `src/wasm` bindings are out of
  date); `next build` + Playwright using the
  freshly built wasm. Dependabot groups npm, cargo and Actions updates.

## Offline & installable (PWA)

`src/sw.ts` is compiled by [Serwist](https://serwist.pages.dev) into
`public/sw.js` on `next build` (not in `next dev`). It precaches the app
shell, both Rust/wasm modules (engine + SVG renderer), the SVG fonts,
icons and `public/offline.html`, and caches
ffmpeg.wasm the first time it's fetched — the app prefetches it as soon as a
video is added (and warms it in the background when running as an installed
app). When a new version is deployed, users get a "Reload" prompt instead of
being switched mid-conversion. Registration, the update prompt and the
offline indicator live in `src/components/pwa/service-worker-registration.tsx`.

ffmpeg assets are copied to a versioned folder (`public/ffmpeg/<version>/`)
and served with `Cache-Control: immutable`; the wasm encoder is emitted under
`/_next/static`, which Next.js already serves as immutable. Neither engine
is downloaded on page load.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Deployment

The application is configured for deployment on Vercel. You can deploy your own instance with one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/redBaron23/wasmify)
