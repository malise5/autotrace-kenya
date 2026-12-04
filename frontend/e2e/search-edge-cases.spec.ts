import { expect, test } from "@playwright/test";
import { expectReport, searchFromHome } from "./helpers";
import { SEARCH_TIMEOUT_MS } from "./timing";

test("invalid input shows an inline error naming the accepted formats and stays on the page", async ({
  page,
}) => {
  await searchFromHome(page, "hello");
  const input = page.getByLabel("Chassis number or VIN");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByText("Enter a 17-character VIN or a chassis number such as NZE161-7012345."),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("a VIN with the letter O explains that VINs never contain I, O and Q", async ({ page }) => {
  await searchFromHome(page, "JTDBR32E7O0123456");
  await expect(page.getByText(/I, O and Q/)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("an unknown identifier ends in an honest no-match page with the form prefilled", async ({
  page,
}) => {
  await searchFromHome(page, "ABC12-123456");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "We couldn't identify this vehicle in connected sources",
    }),
  ).toBeVisible({ timeout: SEARCH_TIMEOUT_MS });
  await expect(page.getByLabel("Chassis number or VIN")).toHaveValue("ABC12-123456");
});

test("two matching vehicles: picking one continues to its report", async ({ page }) => {
  await searchFromHome(page, "GRX130-6000001");
  await expect(page.getByRole("heading", { name: "Which vehicle is this?" })).toBeVisible({
    timeout: SEARCH_TIMEOUT_MS,
  });
  await page.getByRole("button", { name: /^2012 Toyota Mark X/ }).click();
  await expectReport(page, "ATK-5FZQ-1N8S");
});

test("insufficient data is stated plainly and never offered for payment", async ({ page }) => {
  await searchFromHome(page, "KGC10-9999999");
  await expectReport(page, "ATK-2BCX-7M5J");
  await expect(
    page.locator("section#risk").getByText("Insufficient data", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Unlock full report" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Full report" })).toHaveCount(0);
});

test("unknown search, report and verification IDs show designed not-found pages", async ({
  page,
}) => {
  await page.goto("/search/srch_garbage");
  await expect(page.getByRole("heading", { name: "We couldn't find this search" })).toBeVisible();

  await page.goto("/reports/NOPE");
  await expect(page.getByRole("heading", { name: "We couldn't find this report" })).toBeVisible();

  await page.goto("/verify/NOPE");
  await expect(
    page.getByText("No AutoTrace report has this ID. Check the code and try again."),
  ).toBeVisible();
});

test("a dropped poll shows a retrying notice, then the search still reaches its report", async ({
  page,
}) => {
  let polls = 0;
  await page.route(/\/api\/demo\/v1\/searches\/srch_[^/]+$/, async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    polls += 1;
    return polls === 2 ? route.abort("internetdisconnected") : route.fallback();
  });

  await searchFromHome(page, "NZE161-7012345");
  await expect(
    page.getByRole("status").filter({ hasText: "Connection lost — retrying…" }),
  ).toBeVisible();
  await expectReport(page, "ATK-7Q4M-2X9D");
});
