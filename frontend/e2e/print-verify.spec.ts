import { expect, test } from "@playwright/test";
import { unlockReport } from "./helpers";

const SAMPLE = "ATK-SMPL-0001";
const PREVIEW = "ATK-7Q4M-2X9D";
const SECTION_HEADINGS = [
  "Overview",
  "Risk assessment",
  "Countries",
  "Mileage",
  "Accidents",
  "Ownership",
  "Service history",
  "Import & export",
  "Data sources",
];

test("the full report links to its printable PDF view", async ({ page }) => {
  await page.goto(`/reports/${SAMPLE}`);
  const download = page.getByRole("link", { name: /Download PDF/ });
  await expect(download).toHaveCount(1);
  await expect(download).toBeVisible();
  await expect(download).toHaveAttribute("href", `/reports/${SAMPLE}/print?autoprint=1`);
  await expect(download).toHaveAttribute("target", "_blank");
});

test("the print view shows the whole report outside the site chrome", async ({ page }) => {
  await page.goto(`/reports/${SAMPLE}/print`);
  await expect(page).toHaveTitle(`Vehicle report ${SAMPLE} · AutoTrace (print)`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Vehicle History Report" }),
  ).toBeVisible();
  await expect(page.getByText(SAMPLE, { exact: true }).first()).toBeVisible();
  for (const name of SECTION_HEADINGS) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "AutoTrace home" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Print / Save as PDF" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("a preview cannot be printed until it is unlocked, and the unlock carries over", async ({
  browser,
}) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`/reports/${PREVIEW}/print`);
  await expect(page.getByText("Unlock the full report to download the PDF.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Mileage" })).toHaveCount(0);
  await page.getByRole("link", { name: "Back to the report" }).click();
  await expect(page).toHaveURL(new RegExp(`/reports/${PREVIEW}$`));

  await page.getByRole("button", { name: "Unlock full report" }).click();
  await expect(page.getByText("High risk", { exact: true })).toBeVisible();

  await page.goto(`/reports/${PREVIEW}/print`);
  await expect(page.getByRole("heading", { level: 2, name: "Mileage" })).toBeVisible();
  await expect(page.getByText("High risk", { exact: true })).toBeVisible();
  await context.close();
});

test("an unknown report shows the not-found message in the print view", async ({ page }) => {
  await page.goto("/reports/ATK-NOPE-0000/print");
  await expect(page.getByRole("heading", { name: "We couldn't find this report" })).toBeVisible();
});

test("the verification page confirms a demo report", async ({ page }) => {
  await page.goto(`/verify/${SAMPLE}`);
  await expect(page.getByRole("heading", { level: 1, name: `Report ${SAMPLE}` })).toBeVisible();
  await expect(page.getByText("This report was issued by AutoTrace.")).toBeVisible();
  await expect(
    page.getByText("This is a demo report. Demo reports are not issued for real vehicles."),
  ).toBeVisible();
  await expect(page.getByText("Toyota Fielder 2017")).toBeVisible();
  await expect(page.getByRole("note").getByText(/DEMO DATA/)).toBeVisible();
});

test("the verification page explains an unknown ID", async ({ page }) => {
  await page.goto("/verify/ATK-NOPE-0000");
  await expect(
    page.getByText("No AutoTrace report has this ID. Check the code and try again."),
  ).toBeVisible();
});

test("after the unlock, Download PDF opens the print page with the report ID and QR code, and it renders to PDF", async ({
  page,
  context,
}) => {
  await page.goto(`/reports/${PREVIEW}`);
  await unlockReport(page);

  const [print] = await Promise.all([
    context.waitForEvent("page"),
    page
      .getByRole("link", { name: /Download PDF/ })
      .filter({ visible: true })
      .click(),
  ]);
  await expect(print).toHaveURL(new RegExp(`/reports/${PREVIEW}/print\\?autoprint=1$`));
  await expect(
    print.getByRole("heading", { level: 1, name: "Vehicle History Report" }),
  ).toBeVisible();
  await expect(print.getByText(PREVIEW, { exact: true }).first()).toBeVisible();
  await expect(
    print.getByRole("img", { name: new RegExp(`^QR code linking to .*/verify/${PREVIEW}$`) }),
  ).toBeVisible();

  // Both projects run Chromium, the only engine with page.pdf().
  const pdf = await print.pdf({ format: "A4", printBackground: true });
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.byteLength).toBeGreaterThan(10_000);
});

test("the verification page shows the masked chassis number of a sold report", async ({ page }) => {
  await page.goto(`/verify/${PREVIEW}`);
  await expect(page.getByText("This report was issued by AutoTrace.")).toBeVisible();
  await expect(page.getByText("NZE•••-••••345", { exact: true })).toBeVisible();
  await expect(page.getByText("NZE161-7012345")).toHaveCount(0);
});
