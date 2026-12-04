import { expect, test } from "@playwright/test";

const SAMPLE = "/reports/ATK-SMPL-0001";

test("every risk reason's evidence link focuses an existing section heading", async ({ page }) => {
  await page.goto(SAMPLE);
  // Key findings and the "Also noted" list both link to evidence.
  const links = page.locator("section#risk").getByRole("link", { name: /View evidence in/ });
  await expect(links.first()).toBeVisible();
  const count = await links.count();
  expect(count).toBe(4);

  for (let i = 0; i < count; i += 1) {
    const link = links.nth(i);
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^#[a-z_]+$/);
    await link.click();
    const heading = page.locator(`${href}-heading`);
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  }
});

test("the accident card states structural damage and the zone filter works", async ({ page }) => {
  await page.goto(`${SAMPLE}#accidents`);
  const section = page.locator("section#accidents");
  const card = section.getByRole("article", { name: "Front collision" });
  await expect(card.getByText("Structural damage recorded")).toBeVisible();
  await expect(card.getByText("Recorded accident evidence")).toBeVisible();

  await section.getByRole("button", { name: "Rear: no recorded damage" }).click();
  await expect(section.getByRole("status")).toHaveText("No accident records mention the rear.");
  await expect(section.getByRole("article")).toHaveCount(0);
  await section.getByRole("button", { name: "Show all accidents" }).click();
  await expect(section.getByRole("article")).toHaveCount(1);

  await card
    .getByRole("button", { name: /^View documents, including Front damage illustration/ })
    .click();
  await expect(page.getByRole("dialog")).toContainText("DEMO Japan Accident Records");
});

test("the sources section explains the unavailable source", async ({ page }) => {
  await page.goto(`${SAMPLE}#sources`);
  const card = page
    .locator("section#sources")
    .getByRole("article", { name: "DEMO UK Roadworthiness Records" });
  await expect(card).toContainText("Unavailable");
  await expect(card).toContainText("Records this source may hold are not included in this report.");
  await expect(page.getByRole("list", { name: "Limitations of this report" })).toBeVisible();
});

test("ownership withheld by the provider is explained, not left blank", async ({ page }) => {
  await page.goto("/reports/ATK-2BCX-7M5J#ownership");
  const section = page.locator("section#ownership");
  await expect(section).toContainText(
    "Kenyan data protection law requires a lawful basis to disclose them.",
  );
  await expect(
    section.getByRole("heading", { name: "Ownership records were not shared" }),
  ).toBeVisible();
  await expect(section).not.toContainText("No historical records available from this source.");
});

test("at 390px a jumped-to section heading is not hidden under the sticky header and pills", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Instant jumps (the app honours reduced motion), so the final position can be measured.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(SAMPLE);
  const pills = page.getByRole("navigation", { name: "Report sections" }).filter({ visible: true });
  await expect(pills).toHaveCount(1);

  const check = async (key: string) => {
    const heading = page.locator(`#${key}-heading`);
    await expect(heading).toBeFocused();
    // Let smooth scrolling settle: measuring mid-scroll would pass while the heading is still below.
    await page.waitForFunction(
      () =>
        new Promise<boolean>((resolve) => {
          const y = window.scrollY;
          setTimeout(() => resolve(window.scrollY === y), 200);
        }),
    );
    const pillsBox = await pills.boundingBox();
    const headingBox = await heading.boundingBox();
    expect(pillsBox && headingBox, key).toBeTruthy();
    expect(headingBox!.y, key).toBeGreaterThanOrEqual(pillsBox!.y + pillsBox!.height);
    expect(headingBox!.y, key).toBeLessThan(pillsBox!.y + pillsBox!.height + 48);
  };

  const evidence = page
    .locator("section#risk")
    .getByRole("link", { name: /View evidence in Accidents/ });
  await evidence.click();
  await check("accidents");

  for (const key of ["service", "import_export", "sources"]) {
    await pills.locator(`a[href="#${key}"]`).click();
    await check(key);
  }
});
