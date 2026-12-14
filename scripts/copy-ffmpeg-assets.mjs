// Copies the ffmpeg.wasm worker and single-threaded core into public/ffmpeg
// so they are served same-origin as plain static files.
//
// Why: if the worker that ships inside @ffmpeg/ffmpeg is bundled by
// webpack/Turbopack, its `import(coreURL)` gets rewritten into the bundler's
// own module loader and fails at runtime with "Cannot find module 'blob:...'".
// Serving the unbundled worker (passed as `classWorkerURL`) and the core from
// our own origin avoids the bundler, the CDN and any CORS issues. The
// single-threaded core is used, so no SharedArrayBuffer / COOP+COEP headers
// are required.
import { copyFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "ffmpeg");

const modules = join(root, "node_modules", "@ffmpeg");
const ffmpegDir = join(modules, "ffmpeg", "dist", "esm");
const coreDir = join(modules, "core", "dist", "esm");

const files = [
  [ffmpegDir, "worker.js"],
  [ffmpegDir, "const.js"],
  [ffmpegDir, "errors.js"],
  [coreDir, "ffmpeg-core.js"],
  [coreDir, "ffmpeg-core.wasm"],
];

mkdirSync(outDir, { recursive: true });
for (const [dir, name] of files) {
  const src = join(dir, name);
  const dest = join(outDir, name);
  try {
    const a = statSync(src);
    const b = statSync(dest);
    if (a.size === b.size && a.mtimeMs <= b.mtimeMs) continue;
  } catch {
    // destination missing -> copy
  }
  copyFileSync(src, dest);
}
console.log(`ffmpeg assets ready in ${outDir}`);
