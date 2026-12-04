import { expect, test, type BrowserContext, type Locator } from "@playwright/test";
import { horizontalOverflow } from "./helpers";

const UNLOCKED = ["ATK-7Q4M-2X9D", "ATK-9VHN-4T6R", "ATK-3LWD-8K2P"];
const MARKETING = [
  "/",
  "/how-it-works",
  "/pricing",
  "/faq",
  "/about",
  "/contact",
  "/login",
  "/register",
];
const REPORTS = ["ATK-7Q4M-2X9D", "ATK-9VHN-4T6R", "ATK-3LWD-8K2P", "ATK-2BCX-7M5J"];

/** Demo unlock cookie, so the sellable reports render in full without clicking through. */
async function unlockAll(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([
    {
      name: "atk_demo_unlocked",
      value: UNLOCKED.join("."),
      url: baseURL ?? "http://localhost:3000",
    },
  ]);
}

/** The element's box lies inside the viewport horizontally: nothing is clipped off-screen. */
async function expectWithinWidth(locator: Locator, width: number) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(width);
}

for (const width of [320, 390]) {
  test(`marketing pages have no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    for (const path of MARKETING) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await horizontalOverflow(page), path).toBeLessThanOrEqual(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBeLessThanOrEqual(width);
    }
  });

  test(`full reports, print and verify pages have no horizontal overflow at ${width}px`, async ({
    page,
    context,
    baseURL,
  }) => {
    await unlockAll(context, baseURL);
    await page.setViewportSize({ width, height: 640 });
    for (const id of REPORTS) {
      const path = `/reports/${id}`;
      await page.goto(path);
      await expect(page.locator("section#sources")).toBeVisible();
      expect(await horizontalOverflow(page), path).toBeLessThanOrEqual(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBeLessThanOrEqual(width);
    }
    for (const path of ["/reports/ATK-7Q4M-2X9D/print", "/verify/ATK-7Q4M-2X9D"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await horizontalOverflow(page), path).toBeLessThanOrEqual(0);
    }
  });
}

test("at 320px the VIN and a source reference stay on screen and copy correctly", async ({
  page,
  context,
  baseURL,
}) => {
  await unlockAll(context, baseURL);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/reports/ATK-9VHN-4T6R");

  // The overview card comes first in the page.
  const vin = page.getByText("ZZZDEM12345678901", { exact: true }).first();
  await expect(vin).toBeVisible();
  await expectWithinWidth(vin, 320);
  const copyVin = page.getByRole("button", { name: "Copy VIN" });
  await expectWithinWidth(copyVin, 320);
  await copyVin.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("ZZZDEM12345678901");

  await page
    .locator("section#mileage")
    .getByRole("button", { name: /^View source for/ })
    .first()
    .click();
  const drawer = page.getByRole("dialog", { name: "Source record" });
  await expect(drawer).toBeVisible();
  const copyReference = drawer.getByRole("button", { name: "Copy source reference" });
  const reference = copyReference.locator("xpath=preceding-sibling::span[1]");
  const value = (await reference.textContent()) ?? "";
  expect(value.length).toBeGreaterThan(0);
  await expectWithinWidth(reference, 320);
  await expectWithinWidth(copyReference, 320);
  await copyReference.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(value);
});
