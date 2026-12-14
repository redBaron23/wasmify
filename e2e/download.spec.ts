import { expect, test } from "@playwright/test";
import { unzipSync } from "fflate";
import { MAGIC, addFiles, chooseFormat, convertAll, download, openConverter } from "./helpers";

test("downloads a single file", async ({ page }) => {
  await openConverter(page);
  await addFiles(page, "sample.png");
  await chooseFormat(page, "image", "jpg");
  await convertAll(page);

  // Both the per-file button and the main action download the file itself.
  const single = await download(page, page.getByTestId("download-file"));
  expect(single.download.suggestedFilename()).toBe("sample.jpg");
  expect(MAGIC.jpg(single.bytes)).toBe(true);

  const main = await download(page, page.getByTestId("download-all"));
  expect(main.download.suggestedFilename()).toBe("sample.jpg");
  expect(main.bytes.equals(single.bytes)).toBe(true);
});

test("downloads several files as a .zip with unique names", async ({ page }) => {
  await openConverter(page);
  await addFiles(page, "sample.png", "sample.jpg", "sample.svg");
  await chooseFormat(page, "image", "png");
  await convertAll(page);

  const { download: zip, bytes } = await download(page, page.getByTestId("download-all"));
  expect(zip.suggestedFilename()).toMatch(/\.zip$/);
  expect(MAGIC.zip(bytes)).toBe(true);

  const entries = unzipSync(new Uint8Array(bytes));
  expect(Object.keys(entries).sort()).toEqual([
    "sample (2).png",
    "sample (3).png",
    "sample.png",
  ]);
  for (const data of Object.values(entries)) {
    expect(MAGIC.png(Buffer.from(data))).toBe(true);
  }
});

test("changing the format after converting asks to convert again", async ({ page }) => {
  await openConverter(page);
  await addFiles(page, "sample.png");
  await chooseFormat(page, "image", "jpg");
  await convertAll(page);
  await chooseFormat(page, "image", "png");
  await expect(page.getByTestId("file-item")).toHaveAttribute("data-status", "stale");
  await convertAll(page);
  const { bytes } = await download(page, page.getByTestId("download-file"));
  expect(MAGIC.png(bytes)).toBe(true);
});

test("removing files and starting over", async ({ page }) => {
  await openConverter(page);
  await addFiles(page, "sample.png", "sample.jpg");
  await page.getByTestId("remove-file").first().click();
  await expect(page.getByTestId("file-item")).toHaveCount(1);
  await page.getByTestId("start-over").click();
  await expect(page.getByTestId("file-item")).toHaveCount(0);
  await expect(page.getByTestId("dropzone")).toBeVisible();
});
