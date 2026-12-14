import { expect, test } from "@playwright/test";
import { MAGIC, convertOne } from "./helpers";

const CASES = [
  { input: "sample.jpg", format: "png", check: MAGIC.png },
  { input: "sample.png", format: "webp", check: MAGIC.webp },
  { input: "sample.heic", format: "jpg", check: MAGIC.jpg },
  { input: "sample.svg", format: "png", check: MAGIC.png },
] as const;

for (const { input, format, check } of CASES) {
  test(`converts ${input} to ${format.toUpperCase()}`, async ({ page }) => {
    const { download, bytes } = await convertOne(page, input, "image", format);
    expect(download.suggestedFilename()).toBe(`sample.${format}`);
    expect(bytes.length).toBeGreaterThan(0);
    expect(check(bytes), `${format} signature`).toBe(true);
  });
}

test("rejects unsupported files", async ({ page }) => {
  await page.goto("/");
  await page
    .getByTestId("converter")
    .locator('input[type="file"]')
    .setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
  await expect(page.getByTestId("file-item")).toHaveCount(0);
});

test.describe("Spanish UI", () => {
  test.use({ locale: "es-AR" });

  test("converts on the localized page", async ({ page }) => {
    // "/" redirects to /es for Spanish browsers; selectors don't depend on copy.
    const { download, bytes } = await convertOne(page, "sample.jpg", "image", "webp");
    await expect(page).toHaveURL(/\/es$/);
    expect(download.suggestedFilename()).toBe("sample.webp");
    expect(MAGIC.webp(bytes)).toBe(true);
  });
});
