// Shared by scripts/copy-ffmpeg-assets.mjs and next.config.ts: the folder
// under public/ffmpeg the assets are copied to, e.g. "0.12.15-0.12.10".
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const version = (pkg) =>
  JSON.parse(
    readFileSync(join(root, "node_modules", "@ffmpeg", pkg, "package.json"), "utf8")
  ).version;

export const FFMPEG_ASSET_VERSION = `${version("ffmpeg")}-${version("core")}`;
export const FFMPEG_BASE_PATH = `/ffmpeg/${FFMPEG_ASSET_VERSION}`;
