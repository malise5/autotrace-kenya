import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots.txt", () => {
  it("allows marketing pages and keeps per-vehicle pages and the API out of search engines", () => {
    expect(robots().rules).toEqual({
      userAgent: "*",
      allow: "/",
      disallow: ["/search/", "/reports/", "/verify/", "/api/"],
    });
  });
});
