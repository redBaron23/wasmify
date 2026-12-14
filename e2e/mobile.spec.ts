import { expect, test } from "@playwright/test";
import { MAGIC, addFiles, chooseFormat, convertAll, download, openConverter } from "./helpers";

// Runs in the "mobile" project (Pixel 7 viewport, touch).

test("has no horizontal scroll", async ({ page }) => {
  await openConverter(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("converts and downloads on a phone", async ({ page }) => {
  await openConverter(page);
  await addFiles(page, "sample.jpg");
  await chooseFormat(page, "image", "webp");

  const convert = page.getByTestId("convert-button");
  await expect(convert).toBeInViewport();
  await convertAll(page);

  const { bytes } = await download(page, page.getByTestId("download-all"));
  expect(MAGIC.webp(bytes)).toBe(true);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("theme toggle is reachable", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("theme-toggle").tap();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});
