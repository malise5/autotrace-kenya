import { expect, test } from "@playwright/test";

test("home responds 200 with hardened security headers", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const headers = response.headers();
  const csp = headers["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  for (const directive of [
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
  ]) {
    expect(csp).toContain(directive);
  }
  expect(csp).not.toContain("unsafe-eval");
  expect(headers["x-powered-by"]).toBeUndefined();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
});

test("home renders the hero headline", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Before You Buy That Car, Know Its History." }),
  ).toBeVisible();
});

test("page titles follow the site template", async ({ page }) => {
  const titles: [string, string][] = [
    ["/", "Vehicle history checks for Kenya · AutoTrace"],
    ["/how-it-works", "How it works · AutoTrace"],
    ["/pricing", "Pricing · AutoTrace"],
    ["/faq", "FAQ · AutoTrace"],
    ["/about", "About · AutoTrace"],
    ["/contact", "Contact · AutoTrace"],
    ["/login", "Log in · AutoTrace"],
    ["/register", "Create an account · AutoTrace"],
    ["/verify/ATK-7Q4M-2X9D", "Verify report ATK-7Q4M-2X9D · AutoTrace"],
    ["/no-such-page", "AutoTrace"],
  ];
  for (const [path, title] of titles) {
    await page.goto(path);
    await expect(page, path).toHaveTitle(title);
  }
});

test("search progress pages are not indexed", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Chassis number or VIN").fill("NZE161-7012345");
  await page.getByRole("button", { name: "Check Vehicle History" }).click();
  await expect(page).toHaveURL(/\/search\/[^/]+$/);
  await expect(page).toHaveTitle("Checking vehicle · AutoTrace");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test("robots.txt allows marketing pages and disallows per-vehicle pages and the API", async ({
  request,
}) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain("Allow: /");
  for (const path of ["/search/", "/reports/", "/verify/", "/api/"])
    expect(body).toContain(`Disallow: ${path}`);
});
