import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, type Download, type Locator, type Page } from "@playwright/test";

/**
 * Selectors use data-testid attributes and ARIA roles rather than copy or
 * routes, so the tests survive translations (/es, /en) and UI changes.
 */

export const FIXTURES = path.join(__dirname, "fixtures");
export const fixture = (name: string) => path.join(FIXTURES, name);

export async function openConverter(page: Page) {
  await page.goto("/");
  const converter = page.getByTestId("converter");
  await expect(converter).toBeVisible();
  return converter;
}

/** Adds files through the dropzone's hidden <input type="file">. */
export async function addFiles(page: Page, ...names: string[]) {
  await page
    .getByTestId("converter")
    .locator('input[type="file"]')
    .setInputFiles(names.map(fixture));
  await expect(page.getByTestId("file-item")).toHaveCount(names.length);
}

/** Picks the output format for a group ("image" or "video"). */
export async function chooseFormat(page: Page, kind: "image" | "video" | "audio", id: string) {
  const option = page
    .getByTestId(`format-settings-${kind}`)
    .locator(`[role="radio"][value="${id}"]`);
  await option.click();
  await expect(option).toHaveAttribute("aria-checked", "true");
}

/** Converts everything and waits until every file is done. */
export async function convertAll(page: Page, timeout = 30_000) {
  const button = page.getByTestId("convert-button");
  await expect(button).toBeEnabled();
  await button.click();
  const items = page.getByTestId("file-item");
  const count = await items.count();
  for (let i = 0; i < count; i++) {
    await expect(items.nth(i)).toHaveAttribute("data-status", "done", { timeout });
  }
}

export async function download(page: Page, trigger: Locator): Promise<{
  download: Download;
  bytes: Buffer;
}> {
  const [download] = await Promise.all([page.waitForEvent("download"), trigger.click()]);
  const file = await download.path();
  return { download, bytes: await readFile(file) };
}

/** Magic numbers of the formats produced by the app. */
export const MAGIC = {
  png: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpg: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b: Buffer) =>
    b.subarray(0, 4).toString("latin1") === "RIFF" &&
    b.subarray(8, 12).toString("latin1") === "WEBP",
  webm: (b: Buffer) => b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])),
  mp3: (b: Buffer) =>
    b.subarray(0, 3).toString("latin1") === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0),
  /** ISO BMFF (MP4/M4A/MOV): "ftyp" box at offset 4. */
  mp4: (b: Buffer) => b.subarray(4, 8).toString("latin1") === "ftyp",
  zip: (b: Buffer) => b.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])),
};

/** Converts one fixture and returns the downloaded result. */
export async function convertOne(
  page: Page,
  input: string,
  kind: "image" | "video" | "audio",
  format: string,
  timeout?: number
) {
  await openConverter(page);
  await addFiles(page, input);
  await chooseFormat(page, kind, format);
  await convertAll(page, timeout);
  return download(page, page.getByTestId("download-file"));
}
