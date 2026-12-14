// Copies the ffmpeg.wasm worker and single-threaded core into
// public/ffmpeg/<version>/ so they are served same-origin as plain static files.
//
// Why: if the worker that ships inside @ffmpeg/ffmpeg is bundled by
// webpack/Turbopack, its `import(coreURL)` gets rewritten into the bundler's
// own module loader and fails at runtime with "Cannot find module 'blob:...'".
// Serving the unbundled worker (passed as `classWorkerURL`) and the core from
// our own origin avoids the bundler, the CDN and any CORS issues. The
// single-threaded core is used, so no SharedArrayBuffer / COOP+COEP headers
// are required.
//
// The directory is versioned (see scripts/ffmpeg-version.mjs) so the files can
// be served with `Cache-Control: immutable` (next.config.ts) and cached
// forever by the browser and the service worker: upgrading @ffmpeg/* changes
// the URL instead of serving stale bytes.
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { FFMPEG_ASSET_VERSION, root } from "./ffmpeg-version.mjs";

const publicDir = join(root, "public", "ffmpeg");
const outDir = join(publicDir, FFMPEG_ASSET_VERSION);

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

// Drop other versions (and the old unversioned layout).
mkdirSync(publicDir, { recursive: true });
for (const entry of readdirSync(publicDir)) {
  if (entry !== FFMPEG_ASSET_VERSION) {
    rmSync(join(publicDir, entry), { recursive: true, force: true });
  }
}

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
