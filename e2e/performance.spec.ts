import { expect, test, type Request } from "@playwright/test";
import { addFiles, openConverter } from "./helpers";

const isFFmpeg = (r: Request) => new URL(r.url()).pathname.startsWith("/ffmpeg/");
const isWasm = (r: Request) => new URL(r.url()).pathname.endsWith(".wasm");

test("loads no wasm on page load", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (isWasm(r) || isFFmpeg(r)) requests.push(r.url());
  });
  await openConverter(page);
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);
});

test("adding an image preloads only the Rust encoder", async ({ page }) => {
  const ffmpeg: string[] = [];
  page.on("request", (r) => isFFmpeg(r) && ffmpeg.push(r.url()));
  await openConverter(page);
  const wasm = page.waitForRequest((r) => isWasm(r) && !isFFmpeg(r));
  await addFiles(page, "sample.png");
  await wasm;
  await page.waitForLoadState("networkidle");
  expect(ffmpeg).toEqual([]);
});

test("adding a video prefetches ffmpeg.wasm", async ({ page }) => {
  await openConverter(page);
  const core = page.waitForResponse(
    (r) => isFFmpeg(r.request()) && r.url().endsWith("ffmpeg-core.wasm")
  );
  await addFiles(page, "sample.mp4");
  const response = await core;
  expect(response.ok()).toBe(true);
});

test("serves versioned ffmpeg assets as immutable", async ({ page, request }) => {
  await openConverter(page);
  const core = page.waitForRequest((r) => isFFmpeg(r) && r.url().endsWith("ffmpeg-core.js"));
  await addFiles(page, "sample.mp4");
  const url = (await core).url();
  expect(new URL(url).pathname).toMatch(/^\/ffmpeg\/[\d.]+-[\d.]+\/ffmpeg-core\.js$/);
  const res = await request.head(url);
  expect(res.headers()["cache-control"]).toContain("immutable");
});
