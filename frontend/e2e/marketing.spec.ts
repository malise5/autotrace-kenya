import { expect, test } from "@playwright/test";

test("home: hero headline, demo chip fills the form and submitting starts a search", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Before You Buy That Car, Know Its History." }),
  ).toBeVisible();
  await page.getByRole("button", { name: /NZE161-7012345/ }).click();
  const input = page.getByLabel("Chassis number or VIN");
  await expect(input).toHaveValue("NZE161-7012345");
  await expect(input).toBeFocused();
  await page.getByRole("button", { name: "Check Vehicle History" }).click();
  await expect(page).toHaveURL(/\/search\/[^/]+$/);
});

test("home: sample report preview links to the full sample report", async ({ page }) => {
  await page.goto("/");
  const sample = page.getByRole("region", { name: "See a sample report" });
  await expect(sample.getByText("Sample report — fictional demo vehicle")).toBeVisible();
  await sample.getByRole("link", { name: "Open the full sample report" }).click();
  await expect(page).toHaveURL(/\/reports\/ATK-SMPL-0001$/);
});

test("every main navigation link opens a page", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThanOrEqual(5);
  for (const href of [...hrefs, "/login", "/register"]) {
    const response = await request.get(href!);
    expect(response.status(), href!).toBe(200);
  }
});

test("contact form demo submit shows the demo message", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Name").fill("Jane Wanjiku");
  await page.getByLabel("Email").fill("jane@example.com");
  await page.getByLabel("Topic").selectOption("data_correction");
  await page
    .getByRole("textbox", { name: "Message" })
    .fill("The mileage on report ATK-SMPL-0001 looks wrong to me.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText("Demo — your message was not sent.");
});

test("register shows the demo message after a valid submit", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Name").fill("Jane Wanjiku");
  await page.getByLabel("Email").fill("jane@example.com");
  await page.getByLabel("Password", { exact: true }).fill("correct horse battery");
  await page.getByLabel("Confirm password").fill("correct horse battery");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Accounts are not available in the demo yet.",
  );
});
