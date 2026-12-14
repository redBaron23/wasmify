# Wasmify image engine (Rust → WebAssembly)

Two crates, built by `pnpm wasm-build` (`scripts/build-wasm.mjs`) into
`src/wasm/` and run inside `src/workers/image-converter.worker.ts`:

| Crate | Output | Loaded |
| --- | --- | --- |
| `media-converter` (this dir) | `src/wasm/media_converter*` | first image conversion |
| `svg-renderer` (`svg/`) | `src/wasm/svg/svg_renderer*` | only for SVG input |

The SVG/text stack (resvg, usvg, harfrust, skrifa, tiny-skia) is ~2.2 MB of
wasm, so it lives in its own module instead of weighing down every image
conversion.

## Pipeline

```
decode ─► EXIF orientation ─► rotate ─► flip ─► crop ─► resize ─► encode
```

- `src/decode.rs` — `image` crate (JPEG, PNG, WebP, GIF, BMP, TIFF, ICO) and
  `heic-decoder` (HEIC/HEIF). ICC profiles are kept; EXIF orientation is
  applied to the pixels.
- `src/edit.rs` — rotate/flip, centred aspect-ratio or fractional crops,
  resize (fit / fill / stretch, by size or percent, no upscaling unless asked).
- `src/encode.rs` — JPEG (`jpeg-encoder`: progressive, optimized Huffman,
  4:4:4 at q ≥ 90), PNG (`image`, adaptive filters), WebP (libwebp, lossy or
  lossless at q = 100), AVIF (rav1e via `image`, speed 9), GIF, BMP, TIFF, ICO.
  `targetSize` binary-searches the quality for JPEG/WebP/AVIF.
- `src/options.rs` — the options object accepted from JS (camelCase).
- `src/exif.rs` — resets the orientation tag when metadata is kept.

Options and results are documented in `src/options.rs` and `src/lib.rs`.

## Codec choices

- **HEIC**: [`heic-decoder`](https://crates.io/crates/heic-decoder) — pure
  Rust, MIT/Apache, no `unsafe`, handles iPhone grid images, alpha and
  `irot`/`imir`. Replaces the heic2any JS library (libheif via emscripten).
  `libheif-rs` was not used: libheif + libde265 are C/C++ that need a full
  libc/libc++ for wasm32. The `heic` crate is AGPL.
- **WebP**: libwebp via `libwebp-sys`. The pure-Rust `image-webp` lossy
  encoder was measured at ~4 dB lower PSNR for the same file size. libwebp is
  compiled for `wasm32-unknown-unknown` with a minimal libc shim
  (`wasm-libc/`, `src/libc_shim.rs`).
- **AVIF input**: decoded by the browser (`createImageBitmap` in the worker),
  then handed to Rust as RGBA. dav1d is C with hand-written assembly and the
  pure-Rust AV1 decoders (`rav1d-safe`, `zenavif`) are AGPL.
- **SVG**: resvg. `<text>` uses the Liberation fonts in `public/fonts`
  (metric-compatible with Arial, Times and Courier), fetched only when an SVG
  contains text.

## Building

Requirements: Rust ≥ 1.90 with `wasm32-unknown-unknown`, `wasm-pack`, and an
LLVM `clang` with the WebAssembly target (see `wasm-libc/README.md`).

```sh
pnpm wasm-build                    # both modules + wasm-opt
cd rust && cargo test              # unit tests (native)
cargo run --release --example convert -- in.heic out.webp '{"format":"webp","quality":80}'
```

`wasm-pack`'s own wasm-opt download is disabled in `Cargo.toml`; the build
script runs `wasm-opt` from the `binaryen` npm package instead.
