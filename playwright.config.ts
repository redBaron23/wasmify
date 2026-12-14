import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests run against a production build (`pnpm build` first): the service
 * worker, lazy chunks and cache headers only exist there.
 *
 * Set E2E_BASE_URL to test an already running deployment (e.g. a Vercel
 * preview) instead of starting `next start`.
 */
const PORT = Number(process.env.E2E_PORT ?? 3123);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  // Video conversion loads ~31 MB of ffmpeg.wasm.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"]],
  use: {
    baseURL,
    trace: "off",
    screenshot: "only-on-failure",
    // A service worker would make tests depend on each other's caches; the
    // PWA spec opts back in.
    serviceWorkers: "block",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: /mobile\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm start --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
