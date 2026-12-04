import { expect, test } from "@playwright/test";
import { ANOMALY, expectReport, searchFromHome, unlockReport } from "./helpers";
import { SEARCH_TIMEOUT_MS } from "./timing";

const STEP_LABELS = [
  "Validating vehicle identifier",
  "Identifying vehicle",
  "Checking available country records",
  "Retrieving historical mileage",
  "Checking accident records",
  "Preparing vehicle report",
];

test("high-risk journey: search, progress, preview, unlock, mileage evidence, source drawer, reload", async ({
  page,
}) => {
  // Lower case and an en dash, as typed on a phone: the form normalizes both.
  await searchFromHome(page, "nze161–7012345");

  // Progress: the real steps in order, then the UK source reported as unavailable.
  await expect(page).toHaveURL(/\/search\/srch_[\w-]+$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Checking NZE161-7012345" }),
  ).toBeVisible();
  const steps = page.getByRole("listitem").filter({ hasText: new RegExp(STEP_LABELS.join("|")) });
  await expect(steps).toHaveCount(STEP_LABELS.length);
  for (const [i, label] of STEP_LABELS.entries()) await expect(steps.nth(i)).toContainText(label);
  await expect(page.getByText("Validating vehicle identifier")).toBeVisible();
  const uk = page.getByRole("listitem").filter({ hasText: "DEMO UK Roadworthiness Records" });
  await expect(uk.getByText("Unavailable")).toBeVisible({ timeout: SEARCH_TIMEOUT_MS });

  // Preview: the verdict stays hidden until the demo unlock.
  await expectReport(page, "ATK-7Q4M-2X9D");
  await expect(page.getByRole("heading", { level: 1, name: "Toyota Fielder 2017" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "In the full report" })).toBeVisible();
  await expect(page.getByText("High risk", { exact: true })).toHaveCount(0);

  await unlockReport(page);
  await expect(page.getByText("High risk", { exact: true })).toBeVisible();

  // The mileage reason leads to the Mileage section and its anomaly.
  await page
    .getByRole("list", { name: "Key findings" })
    .getByRole("link", { name: /View evidence in Mileage/ })
    .click();
  await expect(page).toHaveURL(/#mileage$/);
  const mileage = page.locator("section#mileage");
  await expect(mileage).toBeInViewport();
  await expect(mileage.getByText(ANOMALY, { exact: true })).toBeVisible();

  // A source opens the evidence drawer with the demo provider.
  await mileage
    .getByRole("table", { name: "Mileage readings" })
    .getByRole("button", { name: "View source for the 30 Jan 2023 mileage reading" })
    .click();
  const drawer = page.getByRole("dialog", { name: "Source record" });
  await expect(drawer).toContainText("DEMO Auction Records Japan");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  // The unlock is remembered.
  await page.reload();
  await expect(page.getByText("High risk", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Unlock full report" })).toHaveCount(0);
});
