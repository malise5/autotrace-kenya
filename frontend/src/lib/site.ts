export const SITE_NAME = "AutoTrace";
export const TAGLINE = "Know the real history before you buy.";

const DEFAULT_SITE_URL = "http://localhost:3000";

/** Trims whitespace and trailing slashes so paths can be appended; empty falls back to local dev. */
export function normalizeSiteUrl(raw: string | undefined): string {
  const value = (raw ?? "").trim().replace(/\/+$/, "");
  return value === "" ? DEFAULT_SITE_URL : value;
}

/** Public origin of the site, used for metadata and report verification links (QR codes). */
export function siteUrl(): string {
  // Read the variable literally so Next inlines it into the client bundle.
  return normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
}

const LOCAL_HOSTNAMES = new Set(["localhost", "0.0.0.0", "[::1]"]);

function isLocalHostname(hostname: string): boolean {
  return (
    LOCAL_HOSTNAMES.has(hostname) || hostname.endsWith(".localhost") || hostname.startsWith("127.")
  );
}

/**
 * Why a production build must not ship with this site URL, or `null` when it may. QR codes and
 * printed verification links bake the URL in, so a non-demo build needs a real public address.
 * Demo builds (`DEMO_MODE=true`) may use localhost.
 */
export function productionSiteUrlError(
  siteUrlValue: string | undefined,
  demoMode: string | undefined,
): string | null {
  if (demoMode === "true") return null;
  const value = (siteUrlValue ?? "").trim();
  if (value === "") return "NEXT_PUBLIC_SITE_URL is not set.";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return `NEXT_PUBLIC_SITE_URL is not a valid URL (${value}).`;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return `NEXT_PUBLIC_SITE_URL must use http or https (${value}).`;
  }
  if (isLocalHostname(url.hostname))
    return `NEXT_PUBLIC_SITE_URL points at a local address (${value}).`;
  return null;
}
