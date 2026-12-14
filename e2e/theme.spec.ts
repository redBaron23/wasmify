import { expect, test } from "@playwright/test";

const html = (page: import("@playwright/test").Page) => page.locator("html");

test.describe("follows the system theme", () => {
  test.use({ colorScheme: "dark" });
  test("dark", async ({ page }) => {
    await page.goto("/");
    await expect(html(page)).toHaveClass(/\bdark\b/);
  });
});

test.describe("light system theme", () => {
  test.use({ colorScheme: "light" });

  test("toggles and remembers the theme", async ({ page }) => {
    await page.goto("/");
    await expect(html(page)).not.toHaveClass(/\bdark\b/);
    const bodyLight = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

    await page.getByTestId("theme-toggle").click();
    await expect(html(page)).toHaveClass(/\bdark\b/);
    const bodyDark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyDark).not.toBe(bodyLight);

    await page.reload();
    await expect(html(page)).toHaveClass(/\bdark\b/);

    await page.getByTestId("theme-toggle").click();
    await expect(html(page)).not.toHaveClass(/\bdark\b/);
  });
});
