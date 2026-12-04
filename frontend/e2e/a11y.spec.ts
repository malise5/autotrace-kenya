import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { tabTo } from "./helpers";
import { SEARCH_TIMEOUT_MS } from "./timing";

const SAMPLE = "ATK-SMPL-0001";
const PREVIEW = "ATK-7Q4M-2X9D";

async function expectNoSeriousViolations(page: Page, label: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(
    serious.map((v) => `${label}: ${v.id} at ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

const STATIC_PAGES = [
  "/",
  "/how-it-works",
  "/pricing",
  "/faq",
  "/about",
  "/contact",
  "/login",
  "/register",
  `/reports/${PREVIEW}`,
  `/reports/${SAMPLE}/print`,
  `/verify/${SAMPLE}`,
  `/verify/${PREVIEW}`,
  "/verify/ATK-NOPE-0000",
  "/reports/ATK-NOPE-0000",
];

for (const path of STATIC_PAGES) {
  test(`${path} has no serious or critical axe violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSeriousViolations(page, path);
  });
}

test("the full high-risk report, and its open evidence drawer, have no serious or critical axe violations", async ({
  page,
}) => {
  await page.goto(`/reports/${SAMPLE}`);
  const mileage = page.locator("section#mileage");
  await expect(mileage.locator("svg.recharts-surface")).toBeVisible();
  await expect(page.locator("section#sources")).toBeVisible();
  await expectNoSeriousViolations(page, "full report");

  await mileage
    .getByRole("button", { name: /^View source for/ })
    .first()
    .click();
  await expect(page.getByRole("dialog", { name: "Source record" })).toBeVisible();
  await expectNoSeriousViolations(page, "evidence drawer");
});

test("a search in progress, and the vehicle picker, have no serious or critical axe violations", async ({
  page,
  request,
}) => {
  const start = async (identifier: string) => {
    const created = await request.post("/api/demo/v1/searches", { data: { identifier } });
    expect(created.ok()).toBe(true);
    return ((await created.json()) as { search_id: string }).search_id;
  };

  await page.goto(`/search/${await start("NZE161-7012345")}`);
  await expect(page.locator('li[aria-current="step"]')).toBeVisible();
  await expectNoSeriousViolations(page, "progress");

  await page.goto(`/search/${await start("GRX130-6000001")}`);
  await expect(page.getByRole("heading", { name: "Which vehicle is this?" })).toBeVisible({
    timeout: SEARCH_TIMEOUT_MS,
  });
  await expectNoSeriousViolations(page, "vehicle picker");
});

test("keyboard only: search, unlock, section navigation and the evidence drawer", async ({
  page,
}) => {
  await page.goto("/");
  const input = page.getByLabel("Chassis number or VIN");
  await tabTo(page, input);
  await page.keyboard.type("NZE161-7012345");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(new RegExp(`/reports/${PREVIEW}$`), { timeout: SEARCH_TIMEOUT_MS });
  const unlock = page.getByRole("button", { name: "Unlock full report" });
  await tabTo(page, unlock);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Risk assessment" })).toBeFocused();

  // The rail (desktop) or pills (phone): whichever is shown.
  const nav = page.getByRole("navigation", { name: "Report sections" }).filter({ visible: true });
  const mileageLink = nav.getByRole("link", { name: /^Mileage/ });
  await tabTo(page, mileageLink);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: "Mileage" })).toBeFocused();

  const source = page
    .locator("section#mileage")
    .getByRole("button", { name: /^View source for/ })
    .first();
  await tabTo(page, source);
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Source record" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("DEMO");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(source).toBeFocused();
});
