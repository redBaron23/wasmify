# Wasmify - WebAssembly Image & Video Processing

A modern web application that leverages WebAssembly for high-performance image and video processing, built with Next.js 15, Rust, and ffmpeg.wasm.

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

## Tech Stack

- Next.js 15
- Rust (WebAssembly) for every image step, run in a Web Worker — see
  [`rust/README.md`](rust/README.md): `image` crate, libwebp, rav1e (AVIF),
  `heic-decoder` (pure-Rust HEIC) and resvg (SVG, lazily loaded)
- ffmpeg.wasm for video conversion — the worker and core are copied to
  `public/ffmpeg` by `scripts/copy-ffmpeg-assets.mjs` (runs on `postinstall`,
  `dev` and `build`)
- shadcn/ui components
- TailwindCSS
- TypeScript
- Framer Motion for animations

## Prerequisites

Make sure you have the following installed:

- Node.js (Latest LTS version recommended)
- pnpm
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

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Deployment

The application is configured for deployment on Vercel. You can deploy your own instance with one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/redBaron23/wasmify)
