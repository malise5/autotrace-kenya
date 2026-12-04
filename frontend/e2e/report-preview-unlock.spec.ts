import { expect, test } from "@playwright/test";
import { UNLOCK_TOAST } from "./helpers";

const PREVIEW = "/reports/ATK-7Q4M-2X9D";

test("the preview offers the unlock with its price and terms, and the unlock moves focus to the verdict", async ({
  page,
}) => {
  await page.goto(PREVIEW);
  const panel = page.getByRole("region", { name: "Full report" });
  await expect(
    panel.getByText("Free preview. You are only charged when records are found."),
  ).toBeVisible();
  await expect(panel.getByText("Placeholder pricing")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sources checked" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Report sections" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Download PDF/ })).toHaveCount(0);

  await panel.getByRole("button", { name: "Unlock full report" }).click();
  await expect(page.getByText(UNLOCK_TOAST)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Risk assessment" })).toBeFocused();
});

test("a failed unlock is explained in place and can be retried", async ({ page }) => {
  let attempts = 0;
  await page.route(/\/api\/demo\/v1\/reports\/[^/]+\/unlock$/, (route) => {
    attempts += 1;
    return attempts === 1 ? route.abort("internetdisconnected") : route.fallback();
  });
  await page.goto(PREVIEW);

  const unlock = page.getByRole("button", { name: "Unlock full report" });
  await unlock.click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "We couldn't unlock this report. Please try again." }),
  ).toBeVisible();
  await expect(page.getByText("High risk", { exact: true })).toHaveCount(0);

  await unlock.click();
  await expect(page.getByText(UNLOCK_TOAST)).toBeVisible();
  await expect(page.getByText("High risk", { exact: true })).toBeVisible();
});
