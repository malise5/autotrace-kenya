import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeSiteUrl, productionSiteUrlError, siteUrl } from "./site";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("siteUrl", () => {
  it.each([
    [undefined, "http://localhost:3000"],
    ["", "http://localhost:3000"],
    ["   ", "http://localhost:3000"],
    ["https://autotrace.example", "https://autotrace.example"],
    [" https://autotrace.example/ ", "https://autotrace.example"],
    ["https://autotrace.example///", "https://autotrace.example"],
    ["https://autotrace.example/ke/", "https://autotrace.example/ke"],
  ])("normalizes %j to %s", (raw, expected) => {
    expect(normalizeSiteUrl(raw)).toBe(expected);
  });

  it("reads NEXT_PUBLIC_SITE_URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://autotrace.example/");
    expect(siteUrl()).toBe("https://autotrace.example");
  });
});

describe("productionSiteUrlError", () => {
  it("allows any site URL in a demo build", () => {
    expect(productionSiteUrlError(undefined, "true")).toBeNull();
    expect(productionSiteUrlError("http://localhost:3000", "true")).toBeNull();
  });

  it("accepts a public URL outside demo mode", () => {
    expect(productionSiteUrlError(" https://autotrace.example/ ", undefined)).toBeNull();
    expect(productionSiteUrlError("https://autotrace.example", "false")).toBeNull();
  });

  it.each([
    [undefined, /not set/],
    ["  ", /not set/],
    ["autotrace.example", /not a valid URL/],
    ["ftp://autotrace.example", /http or https/],
    ["http://localhost:3000", /local address/],
    ["http://127.0.0.1:3000", /local address/],
    ["http://0.0.0.0", /local address/],
    ["http://[::1]:3000", /local address/],
    ["http://app.localhost", /local address/],
  ])("rejects %j outside demo mode", (raw, message) => {
    expect(productionSiteUrlError(raw, undefined)).toMatch(message);
    expect(productionSiteUrlError(raw, "TRUE")).toMatch(message);
  });
});
