import { expect, test, type Page } from "@playwright/test";
import { MAGIC, addFiles, chooseFormat, convertAll, download, openConverter } from "./helpers";

test.use({ serviceWorkers: "allow" });
test.describe.configure({ timeout: 120_000 });

/** Loads the app and waits until the service worker controls the page. */
async function installApp(page: Page) {
  await openConverter(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true })
      );
    }
  });
}

test("is installable: manifest and service worker", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBeTruthy();
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({
    name: expect.any(String),
    short_name: expect.any(String),
    start_url: "/",
    display: "standalone",
  });
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
    expect.arrayContaining(["192x192", "512x512"])
  );

  const sw = await request.get("/sw.js");
  expect(sw.ok()).toBe(true);
  expect(sw.headers()["cache-control"]).toContain("no-cache");

  await installApp(page);
});

test("works offline: reload and convert an image", async ({ page, context }) => {
  await installApp(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("converter")).toBeVisible();
  await expect(page.getByTestId("offline-indicator")).toBeVisible();

  await addFiles(page, "sample.png");
  await chooseFormat(page, "image", "jpg");
  await convertAll(page);
  const { bytes } = await download(page, page.getByTestId("download-file"));
  expect(MAGIC.jpg(bytes)).toBe(true);

  await context.setOffline(false);
  await expect(page.getByTestId("offline-indicator")).toBeHidden();
});

test("works offline: SVG with text (lazy SVG renderer + fonts are precached)", async ({
  page,
  context,
}) => {
  await installApp(page);
  await context.setOffline(true);
  await page.reload();
  await page
    .getByTestId("converter")
    .locator('input[type="file"]')
    .setInputFiles({
      name: "label.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><text x="4" y="28" font-family="Arial" font-size="24">Hola</text></svg>'
      ),
    });
  await chooseFormat(page, "image", "png");
  await convertAll(page);
  const { bytes } = await download(page, page.getByTestId("download-file"));
  expect(MAGIC.png(bytes)).toBe(true);

  // The worker fetches these for <text>; they must be in the precache.
  const fontCached = await page.evaluate(async () =>
    Boolean(await caches.match("/fonts/LiberationSans-Regular.ttf", { ignoreSearch: true }))
  );
  expect(fontCached).toBe(true);
});

test("works offline: video once ffmpeg was cached", async ({ page, context }) => {
  await installApp(page);
  // Adding a video prefetches ffmpeg.wasm through the service worker.
  const cached = page.waitForResponse(
    (r) => r.url().endsWith("ffmpeg-core.wasm") && r.fromServiceWorker()
  );
  await addFiles(page, "sample.mp4");
  await cached;
  await page.evaluate(async () => {
    // Wait for the CacheFirst handler to finish writing the 31 MB body.
    for (let i = 0; i < 100; i++) {
      const cache = await caches.open("ffmpeg-wasm");
      const keys = await cache.keys();
      if (keys.some((k) => k.url.endsWith("ffmpeg-core.wasm"))) return;
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error("ffmpeg-core.wasm was not cached");
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("converter")).toBeVisible();
  await addFiles(page, "sample.mp4");
  await chooseFormat(page, "video", "mp3");
  await convertAll(page, 90_000);
  const { bytes } = await download(page, page.getByTestId("download-file"));
  expect(MAGIC.mp3(bytes)).toBe(true);
});

test("opens / offline in the browser's language", async ({ page, context }) => {
  await installApp(page);
  await context.setOffline(true);
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByTestId("converter")).toBeVisible();
});

test("shows the offline page for pages never visited", async ({ page, context }) => {
  await installApp(page);
  await context.setOffline(true);
  await page.goto("/never-visited-page");
  await expect(page.getByTestId("offline-page")).toBeVisible();
});

// The "new version available" prompt is covered by
// src/components/pwa/service-worker-registration.test.tsx: Playwright can't
// intercept the service worker script to fake an update.
