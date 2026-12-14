import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // New in eslint-plugin-react-hooks v7 (via eslint-config-next 16).
      // Existing components still define sub-components during render;
      // keep it visible as a warning until they are refactored.
      "react-hooks/static-components": "warn",
    },
  },
  {
    files: ["tailwind.config.ts"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/wasm/**",
    // ffmpeg.wasm assets copied from node_modules (scripts/copy-ffmpeg-assets.mjs)
    "public/ffmpeg/**",
    // service worker generated from src/sw.ts by @serwist/next
    "public/sw.js",
    "public/swe-worker-*.js",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
