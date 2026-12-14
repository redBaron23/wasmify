# Wasmify - WebAssembly Image & Video Processing

A modern web application that leverages WebAssembly for high-performance image and video processing, built with Next.js 15, Rust, and ffmpeg.wasm.

## Features

- Browser-based image processing using WebAssembly (PNG, JPEG, WebP, GIF)
- HEIC/HEIF input support — convert iPhone photos straight in the browser
- Browser-based video conversion (MP4, WebM, MOV) via ffmpeg.wasm, with
  control over resolution, frame rate, quality, and audio
- Batch conversion: drop, browse or paste multiple files, per-file progress,
  and "Download all" as a .zip
- Clear 3-step flow (add files → choose format → download), responsive and
  mobile-first, with dark/light themes and keyboard/screen-reader support
- Nothing is uploaded — everything runs on your device

## Adding a format

Every format the UI knows about lives in [`src/config/formats.ts`](src/config/formats.ts).
Add an entry to `INPUT_FORMATS` (accepted files) and/or `OUTPUT_FORMATS`
(conversion targets) and the dropzone, format picker, validation and
"Supported formats" section pick it up automatically. Set
`supportsQuality: true` on an output format once the converter honours the
quality setting for it.

## Tech Stack

- Next.js 15
- Rust (WebAssembly) for image conversion
- ffmpeg.wasm for video conversion
- heic2any for HEIC/HEIF decoding
- shadcn/ui components
- TailwindCSS
- TypeScript
- Framer Motion for animations

## Prerequisites

Make sure you have the following installed:

- Node.js (Latest LTS version recommended)
- pnpm
- Rust and wasm-pack (for WebAssembly compilation)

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
- `pnpm wasm-build` - Build WebAssembly module only
- `pnpm vercel-build` - Build for production deployment

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Deployment

The application is configured for deployment on Vercel. You can deploy your own instance with one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/redBaron23/wasmify)
