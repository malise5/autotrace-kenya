import { notFound } from "./responses";

/**
 * The demo API exists only when `DEMO_MODE` is exactly "true".
 * Every demo route handler calls this first and returns its response when non-null.
 */
export function demoGuard(): Response | null {
  return process.env.DEMO_MODE === "true" ? null : notFound();
}
