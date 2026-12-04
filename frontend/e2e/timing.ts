/**
 * Demo clock for the e2e server. Imported by playwright.config.ts (which passes it to the
 * server) and by the specs (which derive their waits from it), so the two never drift apart.
 */
export const DEMO_STEP_MS = 1000;

/** A demo search runs six steps; allow for page load and polling on a slow machine on top. */
export const SEARCH_TIMEOUT_MS = 6 * DEMO_STEP_MS + 12_000;
