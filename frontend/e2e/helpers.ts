import { expect, type Locator, type Page } from "@playwright/test";
import { SEARCH_TIMEOUT_MS } from "./timing";

export const ANOMALY =
  "Potential odometer inconsistency detected. A historical reading is higher than a later reading.";
export const LOW_RISK_CAVEAT =
  "Low risk means no concerning records were found in connected sources. It is not a guarantee of condition — have the vehicle physically inspected.";
export const UNLOCK_TOAST = "Demo unlock — no payment was taken.";

/** Types an identifier into the home search form and submits it. */
export async function searchFromHome(page: Page, identifier: string): Promise<void> {
  await page.goto("/");
  await page.getByLabel("Chassis number or VIN").fill(identifier);
  await page.getByRole("button", { name: "Check Vehicle History" }).click();
}

/** Waits for a search to finish and land on its report. */
export async function expectReport(page: Page, reportId: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`/reports/${reportId}$`), { timeout: SEARCH_TIMEOUT_MS });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

/** Unlocks the previewed report and waits for the demo toast. */
export async function unlockReport(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Unlock full report" }).click();
  await expect(page.getByText(UNLOCK_TOAST)).toBeVisible();
}

/**
 * Keyboard only: presses Tab until `target` has focus, or Shift+Tab when the target comes before
 * the focused element in document order.
 */
export async function tabTo(page: Page, target: Locator, max = 80): Promise<void> {
  const backwards = await target.evaluate((el) => {
    const active = document.activeElement;
    return (
      active !== null &&
      Boolean(el.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_FOLLOWING)
    );
  });
  for (let i = 0; i < max; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
  }
  await expect(target).toBeFocused();
}

/** Horizontal overflow of the document in CSS pixels (0 or less means nothing spills sideways). */
export function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}
