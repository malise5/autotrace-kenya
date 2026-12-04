import { expect, test } from "@playwright/test";
import { LOW_RISK_CAVEAT, expectReport, searchFromHome, unlockReport } from "./helpers";

test("low-risk journey: unlocking shows the verdict with its caveat", async ({ page }) => {
  await searchFromHome(page, "ZRE142-1234567");
  await expectReport(page, "ATK-3LWD-8K2P");
  await unlockReport(page);

  const risk = page.locator("section#risk");
  await expect(risk.getByText("Low risk", { exact: true })).toBeVisible();
  await expect(risk.getByText(LOW_RISK_CAVEAT)).toBeVisible();
});

test("medium-risk journey: UK VIN with a service gap and readings in miles", async ({ page }) => {
  await searchFromHome(page, "ZZZDEM12345678901");
  await expectReport(page, "ATK-9VHN-4T6R");
  await unlockReport(page);

  await expect(
    page.locator("section#risk").getByText("Medium risk", { exact: true }),
  ).toBeVisible();

  const gap = page.locator("section#service tr[data-gap]");
  await expect(gap).toHaveCount(1);
  await expect(gap).toContainText(/No service records found for 26 months/);
  await expect(gap).toContainText("This does not mean the vehicle was not serviced.");

  const readings = page.getByRole("table", { name: "Mileage readings" });
  await expect(readings.getByText(/^[\d,]+ mi$/).first()).toBeVisible();
});
