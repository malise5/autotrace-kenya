import { expect, test } from "@playwright/test";

const SAMPLE = "/reports/ATK-SMPL-0001";

test("sample report shows the verdict first, links findings and copies the chassis number", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(SAMPLE);

  await expect(page).toHaveTitle("Vehicle report ATK-SMPL-0001 · AutoTrace");
  await expect(page.getByRole("note").filter({ hasText: "DEMO DATA" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Toyota Fielder 2017" })).toBeVisible();
  await expect(page.getByText("High risk", { exact: true })).toBeVisible();

  const findings = page.getByRole("list", { name: "Key findings" }).getByRole("link");
  await expect(findings).toHaveCount(2);
  await expect(findings.first()).toHaveAttribute("href", "#mileage");
  await expect(findings.nth(1)).toHaveAttribute("href", "#accidents");

  await expect(page.getByRole("heading", { name: "Before you pay a deposit" })).toBeVisible();
  const firstCheck = page.getByRole("checkbox").first();
  await firstCheck.click();
  await expect(firstCheck).toBeChecked();

  await page.getByRole("button", { name: "Copy chassis number" }).click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("NZE161-7012345");

  // The navigation link for the risk section moves focus to its heading.
  const nav = page.getByRole("navigation", { name: "Report sections" }).filter({ visible: true });
  await nav.getByRole("link", { name: /Risk assessment/ }).click();
  await expect(page.getByRole("heading", { name: "Risk assessment" })).toBeFocused();
});

test("unknown report shows the designed not-found card", async ({ page }) => {
  await page.goto("/reports/ATK-NOPE-0000");
  await expect(page.getByRole("heading", { name: "We couldn't find this report" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start a new search" })).toHaveAttribute(
    "href",
    "/#search",
  );
});

test("mobile section pills stay pinned under the header down to the last section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SAMPLE);
  const pills = page.getByRole("navigation", { name: "Report sections" }).filter({ visible: true });
  await expect(pills).toBeVisible();

  // Scroll the last block of the report column to the top of the viewport, well past the pills'
  // own position: they must stay pinned just below the 64px sticky site header.
  await page.evaluate(() => {
    const last = [...document.querySelectorAll("#main section[aria-labelledby]")].at(-1);
    if (!last) throw new Error("no report section found");
    window.scrollTo({
      top: last.getBoundingClientRect().top + window.scrollY,
      behavior: "instant",
    });
  });
  await expect(async () => {
    const box = await pills.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.round(box!.y)).toBe(64);
  }).toPass();
});
