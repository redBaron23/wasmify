import { expect, test } from "@playwright/test";
import { MAGIC, addFiles, convertAll, download } from "./helpers";

// Localized routes and crawler files (sitemap, robots, llms.txt).

test("converts from a landing page with a preset output (/en/png-to-jpg)", async ({ page }) => {
  await page.goto("/en/png-to-jpg");
  await expect(page.getByTestId("converter")).toBeVisible();
  await addFiles(page, "sample.png");
  await expect(
    page.getByTestId("format-settings-image").locator('[role="radio"][value="jpg"]')
  ).toHaveAttribute("aria-checked", "true");
  await convertAll(page);
  const { download: file, bytes } = await download(page, page.getByTestId("download-file"));
  expect(file.suggestedFilename()).toBe("sample.jpg");
  expect(MAGIC.jpg(bytes)).toBe(true);
});

test.describe("Spanish browser", () => {
  test.use({ locale: "es-ES" });

  test("unprefixed landing slugs redirect to the translated page", async ({ page }) => {
    await page.goto("/png-to-jpg");
    await expect(page).toHaveURL(/\/es\/png-a-jpg$/);
    await expect(page.getByTestId("converter")).toBeVisible();
  });
});

test("the locale proxy leaves PWA and engine assets alone", async ({ page, request }) => {
  await page.goto("/en");
  const core = page.waitForRequest((r) => r.url().endsWith("/ffmpeg-core.js"));
  await addFiles(page, "sample.mp4");
  const ffmpegCore = new URL((await core).url()).pathname;

  for (const path of ["/sw.js", "/manifest.webmanifest", "/offline.html", ffmpegCore]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(200);
  }
});

test("serves sitemap.xml with both locales", async ({ request }) => {
  const res = await request.get("/sitemap.xml", { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("xml");
  const xml = await res.text();
  expect(xml).toContain("<urlset");
  expect(xml).toMatch(/<loc>[^<]*\/en<\/loc>/);
  expect(xml).toMatch(/<loc>[^<]*\/es<\/loc>/);
  expect(xml).toMatch(/<loc>[^<]*\/en\/png-to-jpg<\/loc>/);
  expect(xml).toMatch(/<loc>[^<]*\/es\/png-a-jpg<\/loc>/);
});

test("serves robots.txt pointing to the sitemap", async ({ request }) => {
  const res = await request.get("/robots.txt", { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toMatch(/User-Agent: \*/i);
  expect(body).toMatch(/Allow: \//);
  expect(body).toMatch(/Sitemap: \S+\/sitemap\.xml/);
  expect(body).not.toMatch(/Disallow: \/\s*$/m);
});

for (const path of ["/llms.txt", "/llms-full.txt"]) {
  test(`serves ${path}`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/plain");
    const body = await res.text();
    expect(body).toMatch(/^# /);
    expect(body).toContain("Wasmify");
  });
}
