import { expect, test } from "@playwright/test";
import { ANOMALY } from "./helpers";

const SAMPLE = "/reports/ATK-SMPL-0001";

test("the mileage finding leads to the Mileage section and its anomaly", async ({ page }) => {
  await page.goto(SAMPLE);

  const findings = page.getByRole("list", { name: "Key findings" });
  await findings.getByRole("link", { name: /View evidence in Mileage/ }).click();

  await expect(page.getByRole("heading", { level: 2, name: "Mileage" })).toBeFocused();
  await expect(page).toHaveURL(/#mileage$/);
  const mileage = page.locator("section#mileage");
  await expect(mileage.getByText(ANOMALY, { exact: true })).toBeInViewport();

  // The lazily loaded chart arrives with a text alternative; the table carries every value.
  await expect(
    mileage.getByRole("img", { name: /Mileage readings from 2019 to 2024; one decrease detected/ }),
  ).toBeVisible();
  await expect(mileage.locator("svg.recharts-surface")).toBeVisible();
  const table = mileage.getByRole("table", { name: "Mileage readings" });
  await expect(table.getByRole("row").filter({ hasText: "Part of inconsistency" })).toHaveCount(2);
});

test("the country journey links Japan to Kenya only through evidenced events", async ({ page }) => {
  await page.goto(`${SAMPLE}#countries`);
  const route = page.getByRole("list", { name: "Evidenced route" });
  await expect(route).toContainText("Japan");
  await expect(route).toContainText("Export · 14 Mar 2023");
  await expect(route).toContainText("Import · 27 Apr 2023");
  await expect(route).toContainText("Kenya");

  await route.getByRole("button", { name: "View source for the export on 14 Mar 2023" }).click();
  await expect(page.getByRole("dialog")).toContainText("DEMO Japan Export Certification");
});
