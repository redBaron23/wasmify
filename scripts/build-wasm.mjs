// Builds the Rust image engine (rust/) and the lazily-loaded SVG renderer
// (rust/svg/) to WebAssembly, then optimizes both with wasm-opt from the
// `binaryen` npm package (wasm-pack's own download of binaryen is disabled
// in Cargo.toml so builds work offline / behind proxies).
//
// Requires: Rust + wasm32-unknown-unknown target, wasm-pack, and an LLVM
// clang with the WebAssembly target (libwebp is C; see rust/wasm-libc).
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const wasmOpt = path.join(root, "node_modules", ".bin", "wasm-opt");

const modules = [
  // Hot codec paths: optimize for speed.
  { crate: "rust", out: "src/wasm", file: "media_converter_bg.wasm", opt: "-O3" },
  // Only loaded for SVG input; rendering is cheap, so optimize for size.
  { crate: "rust/svg", out: "src/wasm/svg", file: "svg_renderer_bg.wasm", opt: "-Oz" },
];

const run = (cmd, args, cwd = root) =>
  execFileSync(cmd, args, { cwd, stdio: "inherit" });

for (const { crate, out, file, opt } of modules) {
  const outDir = path.join(root, out);
  run("wasm-pack", ["build", "--target", "web", "--release", "--no-pack", "--out-dir", outDir], path.join(root, crate));
  const wasm = path.join(outDir, file);
  const before = statSync(wasm).size;
  run(wasmOpt, [
    opt,
    // Features rustc enables by default for wasm32-unknown-unknown.
    "--enable-bulk-memory",
    "--enable-nontrapping-float-to-int",
    "--enable-sign-ext",
    "--enable-mutable-globals",
    "--enable-reference-types",
    "--enable-multivalue",
    wasm,
    "-o",
    wasm,
  ]);
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(`${path.relative(root, wasm)}: ${kb(before)} → ${kb(statSync(wasm).size)}`);
}
