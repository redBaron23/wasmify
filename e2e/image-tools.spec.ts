import { expect, test, type Page } from "@playwright/test";
import { MAGIC, addFiles, chooseFormat, convertAll, download, openConverter } from "./helpers";

/** Width × height from a PNG's IHDR chunk. */
function pngSize(bytes: Buffer) {
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function openTools(page: Page) {
  await openConverter(page);
  await addFiles(page, "sample.png"); // 64×48
  await chooseFormat(page, "image", "png");
  await page.getByTestId("image-tools-toggle").click();
}

/** Picks a Radix <Select> option by its value (labels are translated). */
async function pick(page: Page, trigger: string, value: string) {
  await page.getByTestId(trigger).click();
  await page.locator(`[role="option"][data-value="${value}"]`).click();
}

async function convertPng(page: Page) {
  await convertAll(page);
  const { bytes } = await download(page, page.getByTestId("download-file"));
  expect(MAGIC.png(bytes)).toBe(true);
  return pngSize(bytes);
}

test("resizes by percentage", async ({ page }) => {
  await openTools(page);
  await pick(page, "resize-select", "50%");
  expect(await convertPng(page)).toEqual({ width: 32, height: 24 });
});

test("resizes to a custom width keeping the aspect ratio", async ({ page }) => {
  await openTools(page);
  await pick(page, "resize-select", "custom");
  await page.getByTestId("resize-width").fill("20");
  expect(await convertPng(page)).toEqual({ width: 20, height: 15 });
});

test("crops to a square", async ({ page }) => {
  await openTools(page);
  await pick(page, "crop-select", "1:1");
  expect(await convertPng(page)).toEqual({ width: 48, height: 48 });
});
