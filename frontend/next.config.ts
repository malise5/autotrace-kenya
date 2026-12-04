import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { productionSiteUrlError } from "./src/lib/site";

const isDev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default function config(phase: string): NextConfig {
  // Fail the build, not the deployment: a non-demo production build must know its public URL.
  if (phase === PHASE_PRODUCTION_BUILD && process.env.NODE_ENV === "production") {
    const error = productionSiteUrlError(process.env.NEXT_PUBLIC_SITE_URL, process.env.DEMO_MODE);
    if (error !== null) {
      throw new Error(
        `${error} Set NEXT_PUBLIC_SITE_URL to the site's public URL (for example https://autotrace.example), or build with DEMO_MODE=true for a demo preview.`,
      );
    }
  }
  return nextConfig;
}
